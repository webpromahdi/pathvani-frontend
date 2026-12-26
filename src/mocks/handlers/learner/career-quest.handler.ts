import type {
	AssistanceActionType,
	AssistanceEvent,
	CareerQuestLearnerState,
	CareerQuestOverviewResponse,
	CareerQuestRoadSummary,
	ChapterCheckpoint,
	ChapterDetailResponse,
	ChapterOverviewRow,
	DailyQuestSummary,
	MissionAttempt,
	MissionProgress,
	MissionResponse,
	MissionSessionResponse,
	MissionStage,
	MissionType,
	QuestMission,
	ReviewQueueItem,
	SkillDetailResponse,
	SkillOverviewRow,
	TodayPracticeItem,
	TodayPracticeItemStatus,
	TodayPracticeSummary,
} from "@/api/contracts/learner/career-quest";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	LearnerScenario,
	LearnerStage,
} from "@/api/contracts/learner/learner";
import type {
	DailyScoreSnapshot,
	ScoreLedgerEntry,
	ScoreLedgerEventType,
	XPEvent,
} from "@/api/contracts/learner/scoring";
import type {
	PlannedTaskType,
	PreparationActivityRecord,
	StoredSprintDay,
} from "@/api/contracts/learner/sprint";
import {
	computeSprintWeekNumber,
	getDhakaWeekBoundsForDate,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { hasActivePaidPass, isPassExpired } from "@/lib/learner-stage";
import {
	checkpointPolicyConfig,
	scoringConfig,
} from "@/mocks/config/policy-defaults";
import {
	findChapterById,
	findDailyQuestForBatchAndDate,
	findMissionById,
	findSkillById,
	findTrackPack,
	getTrackMissions,
	getTrackPack,
} from "@/mocks/data/career-quest";
import {
	calculateMissionXpAward,
	evaluateMissionResponses,
	evaluateSingleChallenge,
} from "@/mocks/engines/mission-evaluator";
import {
	refreshReviewQueueStatuses,
	updateReviewQueueForAttempt,
} from "@/mocks/engines/review-queue-engine";
import {
	buildScoringConfiguration,
	CAREER_ROAD_MILESTONES,
	computeEnrollmentStreak,
	computeFullScoringEvaluation,
	isFreshnessPauseDay,
	isSprintDayActive,
} from "@/mocks/engines/scoring-engine";
import { requireEnrollment } from "@/mocks/engines/shared";
import { apiFail, mockApi } from "@/mocks/runtime";
import { buildScenarioRecord } from "@/mocks/seeders/scenario-builder";
import {
	type LearnerRecord,
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

function assertActivePaidAccess(
	enrollment: Enrollment,
	asOfDate: Date,
	action: string,
) {
	if (enrollment.accessTier !== "paid_pass") {
		apiFail(
			"PAID_PASS_REQUIRED",
			`An active 3-Month Pass is required to ${action}.`,
		);
	}
	if (!hasActivePaidPass(enrollment, asOfDate)) {
		apiFail(
			"PASS_EXPIRED",
			`Your 3-Month Pass has expired. Renew your pass to ${action}.`,
		);
	}
}

function getPassedCheckpointChapterIds(
	record: LearnerRecord,
	trackMissions: readonly QuestMission[],
): Set<string> {
	const passed = new Set<string>();
	for (const attempt of record.missionAttempts) {
		if (
			attempt.status === "evaluated" &&
			attempt.passed &&
			attempt.isIndependent &&
			attempt.isScoringEligible
		) {
			const mission = trackMissions.find((m) => m.id === attempt.missionId);
			if (mission?.missionType === "chapter_checkpoint") {
				passed.add(mission.chapterId);
			}
		}
	}
	for (const entry of record.scoreLedger) {
		if (
			entry.eventType === "chapter_checkpoint" &&
			entry.evidence.isScoringEligible !== false &&
			entry.evidence.passed !== false
		) {
			const chapterId = entry.evidence.calculationInputs?.chapterId;
			if (typeof chapterId === "string") passed.add(chapterId);
		}
	}
	return passed;
}

function getChapterLockState(
	chapterId: string,
	prerequisiteChapterId: string | null | undefined,
	passedCheckpointChapters: ReadonlySet<string>,
	careerTrackSlug: string,
): { isLocked: boolean; lockReason: string | null } {
	if (!prerequisiteChapterId) return { isLocked: false, lockReason: null };
	if (passedCheckpointChapters.has(prerequisiteChapterId)) {
		return { isLocked: false, lockReason: null };
	}
	const prereq = findChapterById(prerequisiteChapterId, careerTrackSlug);
	return {
		isLocked: true,
		lockReason: prereq
			? `Pass the ${prereq.chapter.title} Chapter Checkpoint to unlock this chapter.`
			: "Pass the prerequisite Chapter Checkpoint to unlock this chapter.",
	};
}

function countWeeklyCheckpointAttempts(
	missionId: string,
	attempts: readonly MissionAttempt[],
	enrollment: Enrollment,
	todayDhaka: string,
): number {
	const weekBounds = getDhakaWeekBoundsForDate(enrollment, todayDhaka);
	return attempts.filter((a) => {
		if (a.missionId !== missionId || a.status !== "evaluated") return false;
		const attDate = toDhakaDateString(a.submittedAt ?? a.startedAt);
		return (
			attDate >= weekBounds.weekStartDate && attDate <= weekBounds.weekEndDate
		);
	}).length;
}

function computeMissionProgress(params: {
	mission: QuestMission;
	attempts: readonly MissionAttempt[];
	reviewQueue: readonly ReviewQueueItem[];
	isChapterLocked: boolean;
	chapterLockReason: string | null;
}): MissionProgress {
	const { mission, attempts, reviewQueue, isChapterLocked, chapterLockReason } =
		params;

	const missionAttempts = attempts
		.filter((a) => a.missionId === mission.id)
		.sort((a, b) => b.attemptNumber - a.attemptNumber);

	const latestAttempt = missionAttempts[0] ?? null;
	const evaluated = missionAttempts.filter((a) => a.status === "evaluated");
	const independentEvaluated = evaluated.filter(
		(a) => a.isIndependent && a.isScoringEligible,
	);
	const passedIndependent = independentEvaluated.some((a) => a.passed);
	const passedAny = evaluated.some((a) => a.passed);
	const hasDraft = missionAttempts.some((a) => a.status === "in_progress");

	const bestScore =
		evaluated.length > 0
			? Math.max(...evaluated.map((a) => a.score ?? 0))
			: null;
	const bestIndependentScore =
		independentEvaluated.length > 0
			? Math.max(...independentEvaluated.map((a) => a.score ?? 0))
			: null;

	const dueReview = reviewQueue.some(
		(r) =>
			(r.missionId === mission.id || r.conceptId === mission.conceptId) &&
			r.status === "due",
	);

	let status: MissionProgress["status"] = "available";
	if (isChapterLocked) {
		status = "locked";
	} else if (hasDraft) {
		status = "in_progress";
	} else if (
		mission.missionType === "chapter_checkpoint"
			? passedIndependent
			: passedIndependent
	) {
		status = dueReview ? "review_recommended" : "completed";
	} else if (dueReview || (evaluated.length > 0 && !passedIndependent)) {
		status = "review_recommended";
	} else {
		status = "available";
	}

	return {
		missionId: mission.id,
		status,
		lockReason: isChapterLocked ? chapterLockReason : null,
		bestScore,
		bestIndependentScore,
		attemptsCount: missionAttempts.length,
		hasDraft,
		latestAttemptId: latestAttempt?.id ?? null,
		lastAttemptedAt:
			latestAttempt?.submittedAt ?? latestAttempt?.lastSavedAt ?? null,
		passedIndependent,
		assistedOnlyCompleted: passedAny && !passedIndependent,
	};
}

function buildDailyQuestShareSummary(params: {
	trackName: string;
	dateDhaka: string;
	batchCode: string | null;
	attempt: MissionAttempt;
}): string {
	const { trackName, dateDhaka, batchCode, attempt } = params;
	const scoreStr = attempt.score !== null ? `${attempt.score}%` : "Completed";
	const modeStr = attempt.isIndependent ? "Independent" : "Assisted practice";
	const batchStr = batchCode ? ` · Batch ${batchCode}` : "";
	return `Pathvani Daily Quest · ${trackName}${batchStr} · ${dateDhaka} · ${scoreStr} (${modeStr}) · Answer-free progress summary`;
}

function buildDailyQuestSummary(
	record: LearnerRecord,
	enrollment: Enrollment,
	asOfDate: Date,
): DailyQuestSummary | null {
	const todayDhaka = toDhakaDateString(asOfDate);
	const batchCode = enrollment.batchId
		? enrollment.batchId.toUpperCase()
		: null;
	const batchName = enrollment.batchId ? `Batch ${batchCode}` : null;
	const pack = findTrackPack(enrollment.careerTrackSlug);
	const mission = findDailyQuestForBatchAndDate(
		enrollment.careerTrackSlug,
		enrollment.batchId,
		todayDhaka,
	);
	if (!pack || !mission) return null;

	const todayAttempts = record.missionAttempts
		.filter((a) => {
			if (a.missionId !== mission.id) return false;
			const attemptDate = toDhakaDateString(a.submittedAt ?? a.startedAt);
			return attemptDate === todayDhaka;
		})
		.sort((a, b) => b.attemptNumber - a.attemptNumber);

	const latestAttempt = todayAttempts[0] ?? null;
	const completedAttempt =
		todayAttempts.find((a) => a.status === "evaluated") ?? null;

	return {
		dateDhaka: todayDhaka,
		dateLabel: "Today",
		batchCode,
		batchName,
		mission,
		latestAttempt,
		completedToday: Boolean(completedAttempt),
		shareSummaryText: completedAttempt
			? buildDailyQuestShareSummary({
					trackName: pack.careerTrackName,
					dateDhaka: todayDhaka,
					batchCode,
					attempt: completedAttempt,
				})
			: null,
	};
}

function buildChapterCheckpoint(params: {
	chapterId: string;
	chapterTitle: string;
	skillId: string;
	isRequired: boolean;
	record: LearnerRecord;
	enrollment: Enrollment;
	trackMissions: readonly QuestMission[];
	isChapterLocked: boolean;
	chapterLockReason: string | null;
	todayDhaka: string;
}): ChapterCheckpoint | null {
	const {
		chapterId,
		chapterTitle,
		skillId,
		isRequired,
		record,
		enrollment,
		trackMissions,
		isChapterLocked,
		chapterLockReason,
		todayDhaka,
	} = params;

	const cpMission = trackMissions.find(
		(m) => m.chapterId === chapterId && m.missionType === "chapter_checkpoint",
	);
	if (!cpMission) return null;

	const progress = computeMissionProgress({
		mission: cpMission,
		attempts: record.missionAttempts,
		reviewQueue: record.reviewQueue,
		isChapterLocked,
		chapterLockReason,
	});

	const attemptsUsedThisWeek = countWeeklyCheckpointAttempts(
		cpMission.id,
		record.missionAttempts,
		enrollment,
		todayDhaka,
	);
	const maxAttemptsPerWeek = checkpointPolicyConfig.maxAttemptsPerWeek;
	const cpAttempts = record.missionAttempts
		.filter((a) => a.missionId === cpMission.id)
		.sort((a, b) => b.attemptNumber - a.attemptNumber);

	const recommendedReviewMissionIds = trackMissions
		.filter((m) => m.chapterId === chapterId && m.missionType === "standard")
		.map((m) => m.id);

	return {
		mission: cpMission,
		chapterId,
		chapterTitle,
		skillId,
		isRequired,
		passed: progress.passedIndependent,
		status: progress.status,
		attemptsUsedThisWeek,
		maxAttemptsPerWeek,
		canAttemptNow:
			!isChapterLocked &&
			(progress.hasDraft || attemptsUsedThisWeek < maxAttemptsPerWeek),
		latestAttempt: cpAttempts[0] ?? null,
		bestIndependentScore: progress.bestIndependentScore,
		recommendedReviewMissionIds,
	};
}

function resolveMissionForTrack(
	missionId: string,
	enrollment: Enrollment,
	todayDhaka: string,
): QuestMission | null {
	const direct = findMissionById(missionId);
	if (direct) {
		if (direct.missionType === "daily_quest") {
			return {
				...direct,
				batchId: enrollment.batchId ?? null,
				questDate: todayDhaka,
			};
		}
		return direct;
	}
	return null;
}

/**
 * Synchronizes a completed Quest Mission / Checkpoint / Daily Quest with:
 * - Today's Sprint day (task completion, focusedMinutes, active-day qualification)
 * - Idempotent `active_day` Score Ledger row
 * - Streak (`currentStreak`, `longestStreak`)
 * - Full scoring evaluation (Readiness, Skill Map, Achievements, Daily Snapshot)
 */
export function applyAttemptCompletionSync(params: {
	record: LearnerRecord;
	enrollment: Enrollment;
	mission: QuestMission;
	evaluatedAttempt: MissionAttempt;
	asOfDate: Date;
}): LearnerRecord {
	const { record, enrollment, mission, evaluatedAttempt, asOfDate } = params;
	const todayDhaka = toDhakaDateString(asOfDate);
	const nowIso = evaluatedAttempt.submittedAt ?? asOfDate.toISOString();
	const config = buildScoringConfiguration(record.scoringConfigMode);

	// 1. Append-only Score Ledger entry for the evaluated attempt (idempotent by attemptId)
	const nextScoreLedger = [...record.scoreLedger];
	const alreadyInLedger = nextScoreLedger.some(
		(e) => e.missionAttemptId === evaluatedAttempt.id,
	);

	// Check current skill freshness before adding new ledger entry (for freshness restoration)
	const preEval = computeFullScoringEvaluation({
		enrollment,
		sprintDays: record.sprintDays,
		missionAttempts: record.missionAttempts,
		scoreLedger: record.scoreLedger,
		reviewQueue: record.reviewQueue,
		xpEvents: record.xpEvents,
		persistedAchievements: record.persistedAchievements,
		dailyHistory: record.dailyScoreHistory,
		scoringConfigMode: record.scoringConfigMode,
		asOfDate,
	});
	const priorSkillState = preEval.readiness.mastery.skills.find(
		(s) => s.skillNodeId === mission.skillId,
	);

	if (!alreadyInLedger && evaluatedAttempt.score !== null) {
		const eventType: ScoreLedgerEventType =
			mission.missionType === "chapter_checkpoint"
				? "chapter_checkpoint"
				: mission.missionType === "daily_quest"
					? "daily_quest"
					: "quest_mission";

		const ledgerEntry: ScoreLedgerEntry = {
			id: `led_att_${evaluatedAttempt.id}`,
			enrollmentId: enrollment.id,
			userId: enrollment.learnerId,
			careerTrackSlug: enrollment.careerTrackSlug,
			configId: config.id,
			configVersion: config.version,
			configType: "scoring_weights",
			packId: mission.packId,
			packVersion: mission.packVersion,
			skillNodeId: mission.skillId,
			skillNodeName: mission.skillName,
			skillNodeType: "skill",
			eventType,
			missionAttemptId: evaluatedAttempt.id,
			scorecardId: null,
			sprintDayId: null,
			correctsEntryId: null,
			isSuperseded: false,
			normalizedScore: evaluatedAttempt.score,
			pointsDelta: 0,
			evidence: {
				summary: evaluatedAttempt.isScoringEligible
					? `${mission.title} evaluated independently (${evaluatedAttempt.score}%).`
					: `${mission.title} completed with assistance (${evaluatedAttempt.score}%) — excluded from Mastery.`,
				packVersion: mission.packVersion,
				activityTitle: mission.title,
				isIndependent: evaluatedAttempt.isIndependent,
				isScoringEligible: evaluatedAttempt.isScoringEligible,
				usedHint: evaluatedAttempt.usedHint,
				usedWorkedExample: evaluatedAttempt.usedWorkedExample,
				usedReview: evaluatedAttempt.usedReview,
				passed: evaluatedAttempt.passed,
				calculationInputs: {
					missionId: mission.id,
					chapterId: mission.chapterId,
					conceptId: mission.conceptId,
					attemptNumber: evaluatedAttempt.attemptNumber,
					isEquivalentRetry: evaluatedAttempt.isEquivalentRetry,
					passed: evaluatedAttempt.passed,
				},
			},
			createdAt: nowIso,
		};
		nextScoreLedger.push(ledgerEntry);

		// Append freshness_restore entry if skill had decayed and learner passed independently
		if (
			evaluatedAttempt.isIndependent &&
			evaluatedAttempt.isScoringEligible &&
			evaluatedAttempt.score >= config.freshnessRules.restoreOnPassScoreMin &&
			priorSkillState &&
			priorSkillState.freshnessFactor < 1
		) {
			nextScoreLedger.push({
				id: `led_restore_${evaluatedAttempt.id}`,
				enrollmentId: enrollment.id,
				userId: enrollment.learnerId,
				careerTrackSlug: enrollment.careerTrackSlug,
				configId: config.freshnessRules.configId,
				configVersion: config.freshnessRules.configVersion,
				configType: "freshness_rules",
				packId: mission.packId,
				packVersion: mission.packVersion,
				skillNodeId: mission.skillId,
				skillNodeName: mission.skillName,
				skillNodeType: "skill",
				eventType: "freshness_restore",
				missionAttemptId: null,
				scorecardId: null,
				sprintDayId: null,
				correctsEntryId: null,
				isSuperseded: false,
				normalizedScore: evaluatedAttempt.score,
				pointsDelta: 0,
				evidence: {
					summary: `Skill freshness restored for ${mission.skillName} after passing ${mission.title} (${evaluatedAttempt.score}%).`,
					packVersion: mission.packVersion,
					activityTitle: `Freshness restored · ${mission.skillName}`,
					isIndependent: true,
					isScoringEligible: true,
					passed: true,
				},
				createdAt: nowIso,
			});
		}
	}

	// 2. XP Event (idempotent by attemptId, respects daily cap & repeat cap)
	const nextXpEvents = [...record.xpEvents];
	const xpIdempotencyKey = `xp_${enrollment.id}_${evaluatedAttempt.id}`;
	if (
		evaluatedAttempt.xpAwarded > 0 &&
		!nextXpEvents.some((ev) => ev.idempotencyKey === xpIdempotencyKey)
	) {
		const xpSource: XPEvent["source"] =
			mission.missionType === "chapter_checkpoint"
				? "chapter_checkpoint"
				: mission.missionType === "daily_quest"
					? "daily_quest"
					: evaluatedAttempt.savedState.reviewQueueItemId
						? "review"
						: "quest_mission";
		nextXpEvents.push({
			id: `xpe_${evaluatedAttempt.id}`,
			idempotencyKey: xpIdempotencyKey,
			enrollmentId: enrollment.id,
			calendarDate: todayDhaka,
			source: xpSource,
			missionId: mission.id,
			attemptId: evaluatedAttempt.id,
			title: mission.title,
			baseXp: mission.maxXp,
			awardedXp: evaluatedAttempt.xpAwarded,
			capApplied: Boolean(evaluatedAttempt.xpCapNote),
			capReason: evaluatedAttempt.xpCapNote ?? null,
			createdAt: nowIso,
		});
	}

	// 3. Targeted Review Queue update (spaced repetition)
	const nextReviewQueue = updateReviewQueueForAttempt({
		currentQueue: record.reviewQueue,
		mission,
		attempt: evaluatedAttempt,
		todayDhaka,
	});

	// 4. Sprint & Active-Day Synchronization (idempotent per attemptId)
	const nextSprintDays: StoredSprintDay[] = record.sprintDays.map((day) => ({
		...day,
		plannedTasks: day.plannedTasks.map((t) => ({ ...t })),
	}));
	const nextActivityRecords: PreparationActivityRecord[] = [
		...record.activityRecords,
	];
	const activityIdempotencyKey = `quest_act_${enrollment.id}_${evaluatedAttempt.id}`;

	if (
		!nextActivityRecords.some(
			(a) => a.idempotencyKey === activityIdempotencyKey,
		)
	) {
		let dayIdx = nextSprintDays.findIndex((d) => d.calendarDate === todayDhaka);
		if (dayIdx === -1) {
			nextSprintDays.push({
				id: `sday_${enrollment.id}_${todayDhaka}`,
				enrollmentId: enrollment.id,
				userId: enrollment.learnerId,
				calendarDate: todayDhaka,
				sprintWeekNumber: computeSprintWeekNumber(enrollment, todayDhaka),
				dayType: "planned",
				pauseStatus: "none",
				pauseReviewRequestId: null,
				plannedTasks: [],
				focusedMinutes: 0,
				isActiveDay: false,
			});
			nextSprintDays.sort((a, b) =>
				a.calendarDate.localeCompare(b.calendarDate),
			);
			dayIdx = nextSprintDays.findIndex((d) => d.calendarDate === todayDhaka);
		}

		const targetDay = nextSprintDays[dayIdx]!;
		const taskType: PlannedTaskType =
			mission.missionType === "chapter_checkpoint"
				? "chapter_checkpoint"
				: mission.missionType === "daily_quest"
					? "daily_quest"
					: evaluatedAttempt.savedState.reviewQueueItemId
						? "targeted_review"
						: "quest_mission";

		// Match specific Sprint task first (by sprintTaskId on today or any day, then referenceId, then first incomplete of matching type)
		let matchedTask = evaluatedAttempt.savedState.sprintTaskId
			? targetDay.plannedTasks.find(
					(t) => t.id === evaluatedAttempt.savedState.sprintTaskId,
				)
			: undefined;
		if (!matchedTask && evaluatedAttempt.savedState.sprintTaskId) {
			for (const day of nextSprintDays) {
				const found = day.plannedTasks.find(
					(t) => t.id === evaluatedAttempt.savedState.sprintTaskId,
				);
				if (found) {
					matchedTask = found;
					break;
				}
			}
		}
		if (!matchedTask) {
			matchedTask = targetDay.plannedTasks.find(
				(t) => !t.completed && t.referenceId === mission.id,
			);
		}
		if (!matchedTask) {
			matchedTask = targetDay.plannedTasks.find(
				(t) =>
					!t.completed &&
					(t.taskType === taskType ||
						(taskType === "quest_mission" &&
							t.taskType === "independent_challenge")),
			);
		}
		// Only mark Sprint task completed when learner passed (or completed a Daily Quest)
		const qualifiesTaskComplete =
			evaluatedAttempt.passed || mission.missionType === "daily_quest";
		if (matchedTask && qualifiesTaskComplete) {
			matchedTask.completed = true;
			matchedTask.status = "completed";
			matchedTask.actionHint = "view_results";
			matchedTask.referenceId = mission.id;
		}

		const focusedDelta = Math.max(5, mission.estimatedMinutes);
		targetDay.focusedMinutes = Math.min(
			scoringConfig.maxFocusedMinutesPerDay,
			targetDay.focusedMinutes + focusedDelta,
		);
		targetDay.isActiveDay = isSprintDayActive(
			targetDay,
			config.activeDayMinMinutes,
		);

		nextActivityRecords.unshift({
			id: `act_q_${evaluatedAttempt.id}`,
			idempotencyKey: activityIdempotencyKey,
			enrollmentId: enrollment.id,
			calendarDate: todayDhaka,
			source: taskType,
			focusedMinutesDelta: focusedDelta,
			completedTaskId: matchedTask?.id ?? null,
			completedTaskType: taskType,
			summary: `Completed ${mission.title} (${evaluatedAttempt.score ?? 0}%).`,
			recordedAt: nowIso,
		});

		// Idempotent append-only `active_day` ledger row (at most one per Asia/Dhaka date)
		if (targetDay.isActiveDay) {
			const hasActiveDayLedgerToday = nextScoreLedger.some(
				(e) =>
					e.eventType === "active_day" &&
					toDhakaDateString(e.createdAt) === todayDhaka,
			);
			if (!hasActiveDayLedgerToday) {
				nextScoreLedger.push({
					id: `led_active_${enrollment.id}_${todayDhaka}`,
					enrollmentId: enrollment.id,
					userId: enrollment.learnerId,
					careerTrackSlug: enrollment.careerTrackSlug,
					configId: config.id,
					configVersion: config.version,
					configType: "scoring_weights",
					packId: null,
					packVersion: null,
					skillNodeId: null,
					skillNodeName: null,
					skillNodeType: null,
					eventType: "active_day",
					missionAttemptId: null,
					scorecardId: null,
					sprintDayId: targetDay.id,
					correctsEntryId: null,
					isSuperseded: false,
					normalizedScore: 100,
					pointsDelta: 0,
					evidence: {
						summary: `Qualified active preparation day on ${todayDhaka} (${targetDay.focusedMinutes} focused min).`,
						activityTitle: "Active Preparation Day",
						isIndependent: true,
						isScoringEligible: true,
					},
					createdAt: nowIso,
				});
			}
		}
	}

	// 5. Upsert updated attempt into missionAttempts
	const nextAttempts = record.missionAttempts.some(
		(a) => a.id === evaluatedAttempt.id,
	)
		? record.missionAttempts.map((a) =>
				a.id === evaluatedAttempt.id ? evaluatedAttempt : a,
			)
		: [...record.missionAttempts, evaluatedAttempt];

	const nextStreak = computeEnrollmentStreak({
		enrollment,
		sprintDaysList: nextSprintDays,
		activeDayMinMinutes: config.activeDayMinMinutes,
		asOfDate,
	});
	const nextXpTotal = Math.max(
		enrollment.xpTotal ?? 0,
		nextXpEvents.reduce((sum, ev) => sum + ev.awardedXp, 0),
	);

	const interimEnrollment: Enrollment = {
		...enrollment,
		xpTotal: nextXpTotal,
		currentStreak: nextStreak.currentStreak,
		longestStreak: nextStreak.longestStreak,
	};

	// 6. Full scoring evaluation + daily score snapshot + enrollment summary caches
	const postEval = computeFullScoringEvaluation({
		enrollment: interimEnrollment,
		sprintDays: nextSprintDays,
		missionAttempts: nextAttempts,
		scoreLedger: nextScoreLedger,
		reviewQueue: nextReviewQueue,
		xpEvents: nextXpEvents,
		persistedAchievements: record.persistedAchievements,
		dailyHistory: record.dailyScoreHistory,
		scoringConfigMode: record.scoringConfigMode,
		asOfDate,
	});

	// Update pointsDelta on the newly added attempt ledger entry (transparent delta!)
	const preMentorDelta = Number(
		(
			postEval.readiness.scores.preMentorScoreUnrounded -
			preEval.readiness.scores.preMentorScoreUnrounded
		).toFixed(3),
	);
	const addedLedgerRow = nextScoreLedger.find(
		(e) => e.id === `led_att_${evaluatedAttempt.id}`,
	);
	if (addedLedgerRow && evaluatedAttempt.isScoringEligible) {
		addedLedgerRow.pointsDelta = preMentorDelta;
	}

	const todaySnapshot: DailyScoreSnapshot = {
		calendarDate: todayDhaka,
		scoreConfigId: config.id,
		configMode: config.mode,
		mastery: postEval.readiness.mastery.overallMastery,
		consistency: postEval.readiness.consistency.consistencyScore,
		practicePoints: postEval.readiness.scores.practicePoints,
		peerPoints: postEval.readiness.scores.peerPoints,
		preMentorScore: postEval.readiness.scores.preMentorScore,
		mentorScore: postEval.readiness.scores.mentorScore,
		mentorPoints: postEval.readiness.scores.mentorPoints,
		readinessScore: postEval.readiness.scores.readinessScore,
	};

	const nextDailyHistory = [
		...record.dailyScoreHistory.filter((h) => h.calendarDate !== todayDhaka),
		todaySnapshot,
	].sort((a, b) => a.calendarDate.localeCompare(b.calendarDate));

	const syncedEnrollment: Enrollment = {
		...interimEnrollment,
		preMentorScore: postEval.readiness.scores.preMentorScore,
		mentorScore: postEval.readiness.scores.mentorScore,
		readinessScore: postEval.readiness.scores.readinessScore ?? 0,
		mockInterviewUnlocked: postEval.readiness.gates.mockInterviewUnlocked,
		verifiedJobsUnlocked: postEval.readiness.gates.verifiedJobsUnlocked,
		verifiedJobsEverUnlocked: postEval.readiness.gates.verifiedJobsEverUnlocked,
		achievementsCount: postEval.nextPersistedAchievements.length,
	};

	return {
		...record,
		enrollment: syncedEnrollment,
		sprintDays: nextSprintDays,
		activityRecords: nextActivityRecords,
		missionAttempts: nextAttempts,
		scoreLedger: nextScoreLedger,
		reviewQueue: nextReviewQueue,
		xpEvents: nextXpEvents,
		persistedAchievements: postEval.nextPersistedAchievements,
		dailyScoreHistory: nextDailyHistory,
	};
}

export interface OverviewSyncContext {
	enrollment?: Enrollment | null;
	stage?: LearnerStage | null;
	careerTrackTitle?: string | null;
}

function estimateRemainingMinutes(
	estimatedMinutes: number,
	activeStage: MissionStage | null,
): number {
	if (!activeStage) return estimatedMinutes;
	switch (activeStage) {
		case "brief":
			return estimatedMinutes;
		case "discover":
			return Math.max(2, Math.round(estimatedMinutes * 0.8));
		case "challenge":
			return Math.max(2, Math.round(estimatedMinutes * 0.6));
		case "feedback":
		case "summary":
			return 1;
	}
}

function formatTrackSlugLabel(slug: string): string {
	return slug
		.split("-")
		.filter(Boolean)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(" ");
}

function buildInitialCareerRoadSummary(xpTotal = 0): CareerQuestRoadSummary {
	let currentIdx = 0;
	for (let i = 0; i < CAREER_ROAD_MILESTONES.length; i += 1) {
		const milestone = CAREER_ROAD_MILESTONES[i];
		if (milestone && xpTotal >= milestone.xpRequired) currentIdx = i;
	}
	const current = CAREER_ROAD_MILESTONES[currentIdx] ?? {
		level: 1,
		title: "Starter Pace",
		xpRequired: 0,
		rewardLabel: "Quest Log",
	};
	const next = CAREER_ROAD_MILESTONES[currentIdx + 1] ?? null;
	const progressToNextPercent = next
		? Math.min(
				100,
				Math.round(
					((xpTotal - current.xpRequired) /
						Math.max(1, next.xpRequired - current.xpRequired)) *
						100,
				),
			)
		: 100;

	return {
		currentLevel: current.level,
		currentTitle: current.title,
		xpTotal,
		currentLevelMinXp: current.xpRequired,
		nextMilestone: next
			? {
					level: next.level,
					title: next.title,
					xpRequired: next.xpRequired,
					rewardLabel: next.rewardLabel,
					xpRemaining: Math.max(0, next.xpRequired - xpTotal),
				}
			: null,
		progressToNextPercent,
	};
}

function resolveInitialSeedScenario(
	enrollment: Enrollment,
	stage: LearnerStage | null | undefined,
	now: Date,
): LearnerScenario {
	if (enrollment.accessTier === "free") return "diagnosed_free";
	if (isPassExpired(enrollment, now)) return "paid_expired";
	if (stage === "paid_new") return "paid_new";
	return "paid";
}

export function hydrateMockRecordFromLiveEnrollment(
	userId: string,
	context: OverviewSyncContext | undefined,
	now: Date,
): LearnerRecord {
	const existing = learnerStore.read(userId);
	const liveEnrollment = context?.enrollment ?? null;
	if (!liveEnrollment) return existing;

	// Seed once when no local mock record exists yet for this logged-in learner
	if (!existing.enrollment) {
		const seedScenario = resolveInitialSeedScenario(
			liveEnrollment,
			context?.stage,
			now,
		);
		const seeded = buildScenarioRecord(
			seedScenario,
			userId,
			liveEnrollment.careerTrackSlug,
		);
		if (!seeded.enrollment) return seeded;
		const synced: LearnerRecord = {
			...seeded,
			enrollment: {
				...seeded.enrollment,
				id: liveEnrollment.id,
				accessTier: liveEnrollment.accessTier,
				status: liveEnrollment.status,
				passStartedAt: liveEnrollment.passStartedAt,
				passExpiresAt: liveEnrollment.passExpiresAt,
				batchId: liveEnrollment.batchId ?? seeded.enrollment.batchId,
			},
		};
		return learnerStore.write(userId, synced);
	}

	// Keep live access state synchronized only for records synced from the live enrollment
	// (never overwrite explicit /dev/scenarios overrides which use synthetic `enr_*` IDs).
	if (existing.enrollment.id === liveEnrollment.id) {
		if (
			existing.enrollment.careerTrackSlug !== liveEnrollment.careerTrackSlug
		) {
			const seedScenario = resolveInitialSeedScenario(
				liveEnrollment,
				context?.stage,
				now,
			);
			const reseeded = buildScenarioRecord(
				seedScenario,
				userId,
				liveEnrollment.careerTrackSlug,
			);
			if (!reseeded.enrollment) return reseeded;
			return learnerStore.write(userId, {
				...reseeded,
				enrollment: {
					...reseeded.enrollment,
					id: liveEnrollment.id,
					accessTier: liveEnrollment.accessTier,
					status: liveEnrollment.status,
					passStartedAt: liveEnrollment.passStartedAt,
					passExpiresAt: liveEnrollment.passExpiresAt,
					batchId: liveEnrollment.batchId ?? reseeded.enrollment.batchId,
				},
			});
		}

		const accessChanged =
			existing.enrollment.accessTier !== liveEnrollment.accessTier ||
			existing.enrollment.status !== liveEnrollment.status ||
			existing.enrollment.passStartedAt !== liveEnrollment.passStartedAt ||
			existing.enrollment.passExpiresAt !== liveEnrollment.passExpiresAt;
		if (accessChanged) {
			return learnerStore.write(userId, {
				...existing,
				enrollment: {
					...existing.enrollment,
					accessTier: liveEnrollment.accessTier,
					status: liveEnrollment.status,
					passStartedAt: liveEnrollment.passStartedAt,
					passExpiresAt: liveEnrollment.passExpiresAt,
					batchId: liveEnrollment.batchId ?? existing.enrollment.batchId,
				},
			});
		}
	}

	return existing;
}

function mapPlannedTaskTypeToMissionType(
	taskType: PlannedTaskType,
): MissionType {
	switch (taskType) {
		case "chapter_checkpoint":
			return "chapter_checkpoint";
		case "daily_quest":
			return "daily_quest";
		case "targeted_review":
			return "review";
		case "diagnostic_review":
			return "diagnostic";
		default:
			return "standard";
	}
}

function buildTodaysPracticeSummary(params: {
	record: LearnerRecord;
	enrollment: Enrollment;
	todayDhaka: string;
	standardMissions: readonly QuestMission[];
	recommendedMission: QuestMission | null;
	passedCheckpoints: ReadonlySet<string>;
	refreshedReviews: readonly ReviewQueueItem[];
}): TodayPracticeSummary {
	const {
		record,
		enrollment,
		todayDhaka,
		standardMissions,
		recommendedMission,
		passedCheckpoints,
		refreshedReviews,
	} = params;

	const todaySprintDay = record.sprintDays.find(
		(d) => d.calendarDate === todayDhaka,
	);

	if (todaySprintDay?.dayType === "rest") {
		return {
			dateDhaka: todayDhaka,
			dayStatus: "rest",
			dayStatusLabel: "Rest day",
			completedCount: 0,
			totalCount: 0,
			items: [],
		};
	}

	if (todaySprintDay && isFreshnessPauseDay(todaySprintDay)) {
		const label =
			todaySprintDay.dayType === "exam_pause"
				? "Exam pause"
				: todaySprintDay.dayType === "holiday_pause"
					? "Holiday pause"
					: "Paused";
		return {
			dateDhaka: todayDhaka,
			dayStatus: "paused",
			dayStatusLabel: label,
			completedCount: 0,
			totalCount: 0,
			items: [],
		};
	}

	// Scheduled Sprint practice activities only — Daily Quest lives in its dedicated card.
	const scheduledPracticeTaskTypes = new Set<PlannedTaskType>([
		"quest_mission",
		"independent_challenge",
		"chapter_checkpoint",
		"targeted_review",
	]);

	const resolveMissionStatus = (
		mission: QuestMission,
		sprintCompleted: boolean,
	): TodayPracticeItemStatus => {
		if (sprintCompleted) return "completed";
		const lock = getChapterLockState(
			mission.chapterId,
			mission.prerequisiteChapterId,
			passedCheckpoints,
			enrollment.careerTrackSlug,
		);
		const prog = computeMissionProgress({
			mission,
			attempts: record.missionAttempts,
			reviewQueue: refreshedReviews,
			isChapterLocked: lock.isLocked,
			chapterLockReason: lock.lockReason,
		});
		if (prog.hasDraft) return "in_progress";
		if (prog.passedIndependent) return "completed";
		return "not_started";
	};

	const items: TodayPracticeItem[] = [];

	if (todaySprintDay && todaySprintDay.plannedTasks.length > 0) {
		for (const task of todaySprintDay.plannedTasks) {
			if (!scheduledPracticeTaskTypes.has(task.taskType)) continue;
			const matchedMission = task.referenceId
				? resolveMissionForTrack(task.referenceId, enrollment, todayDhaka)
				: null;

			// Never surface missions belonging to a different Career Track or Daily Quests
			if (
				matchedMission &&
				(matchedMission.careerTrackSlug !== enrollment.careerTrackSlug ||
					matchedMission.missionType === "daily_quest")
			) {
				continue;
			}

			const status: TodayPracticeItemStatus = matchedMission
				? resolveMissionStatus(matchedMission, task.completed)
				: task.completed
					? "completed"
					: task.status === "in_progress"
						? "in_progress"
						: "not_started";

			items.push({
				id: task.id,
				missionId: matchedMission?.id ?? task.referenceId ?? null,
				sprintTaskId: task.id,
				title: matchedMission?.title ?? task.title,
				skillName: matchedMission?.skillName ?? task.skillName,
				chapterTitle: matchedMission?.chapterTitle ?? null,
				missionType:
					matchedMission?.missionType ??
					mapPlannedTaskTypeToMissionType(task.taskType),
				estimatedMinutes:
					matchedMission?.estimatedMinutes ?? task.estimatedMinutes,
				status,
			});
		}
	}

	// If no Sprint tasks exist for today on a planned day, derive up to 2 scheduled track missions
	if (items.length === 0 && standardMissions.length > 0) {
		const seenIds = new Set<string>();
		const candidates: QuestMission[] = [];
		if (
			recommendedMission &&
			recommendedMission.missionType !== "daily_quest"
		) {
			candidates.push(recommendedMission);
			seenIds.add(recommendedMission.id);
		}
		for (const m of standardMissions) {
			if (candidates.length >= 2) break;
			if (seenIds.has(m.id)) continue;
			const lock = getChapterLockState(
				m.chapterId,
				m.prerequisiteChapterId,
				passedCheckpoints,
				enrollment.careerTrackSlug,
			);
			if (lock.isLocked) continue;
			candidates.push(m);
			seenIds.add(m.id);
		}
		for (const m of candidates) {
			items.push({
				id: `practice_${m.id}`,
				missionId: m.id,
				sprintTaskId: null,
				title: m.title,
				skillName: m.skillName,
				chapterTitle: m.chapterTitle,
				missionType: m.missionType,
				estimatedMinutes: m.estimatedMinutes,
				status: resolveMissionStatus(m, false),
			});
		}
	}

	const completedCount = items.filter((i) => i.status === "completed").length;

	return {
		dateDhaka: todayDhaka,
		dayStatus: "planned",
		dayStatusLabel: null,
		completedCount,
		totalCount: items.length,
		items,
	};
}

export const careerQuestService = {
	getOverview(context?: OverviewSyncContext) {
		return mockApi(
			(): CareerQuestOverviewResponse => {
				const user = requireLearnerSession();
				const now = new Date();
				const record = hydrateMockRecordFromLiveEnrollment(
					user.id,
					context,
					now,
				);
				const enrollment = requireEnrollment(record);
				const todayDhaka = toDhakaDateString(now);

				const pack = findTrackPack(enrollment.careerTrackSlug);
				const trackMissions = getTrackMissions(enrollment.careerTrackSlug);
				const standardMissions = trackMissions.filter(
					(m) => m.missionType === "standard",
				);

				// Explicit unavailable state when a Career Track has no published Quest Pack yet —
				// never mix another track's skills, missions, or Daily Quests.
				if (!pack || standardMissions.length === 0) {
					const trackName =
						context?.careerTrackTitle?.trim() ||
						pack?.careerTrackName ||
						formatTrackSlugLabel(enrollment.careerTrackSlug);
					return {
						careerTrackSlug: enrollment.careerTrackSlug,
						careerTrackName: trackName,
						packId: pack?.packId ?? "",
						packVersion: pack?.version ?? "0.0.0",
						learnerState: "pack_unavailable",
						isFirstTimeLearner: true,
						accessState: {
							accessTier: enrollment.accessTier,
							hasActivePaidPass: hasActivePaidPass(enrollment, now),
							isPassExpired: isPassExpired(enrollment, now),
							passExpiresAt: enrollment.passExpiresAt,
						},
						currentObjective: `Career Quest missions for ${trackName} are being prepared.`,
						recommendedMission: null,
						summary: {
							completedMissions: 0,
							totalMissions: 0,
							passedCheckpoints: 0,
							requiredCheckpoints: 0,
							dueReviewsCount: 0,
							xpTotal: enrollment.xpTotal ?? 0,
						},
						todaysPractice: {
							dateDhaka: todayDhaka,
							dayStatus: "planned",
							dayStatusLabel: null,
							completedCount: 0,
							totalCount: 0,
							items: [],
						},
						careerRoad: buildInitialCareerRoadSummary(enrollment.xpTotal ?? 0),
						streak: {
							currentStreak: enrollment.currentStreak ?? 0,
							longestStreak: enrollment.longestStreak ?? 0,
							activeToday: false,
						},
						dailyQuest: null,
						dueReviews: [],
						skills: [],
					};
				}

				const passedCheckpoints = getPassedCheckpointChapterIds(
					record,
					trackMissions,
				);
				const refreshedReviews = refreshReviewQueueStatuses(
					record.reviewQueue,
					todayDhaka,
				);

				const scoring = computeFullScoringEvaluation({
					enrollment,
					sprintDays: record.sprintDays,
					missionAttempts: record.missionAttempts,
					scoreLedger: record.scoreLedger,
					reviewQueue: refreshedReviews,
					xpEvents: record.xpEvents,
					persistedAchievements: record.persistedAchievements,
					dailyHistory: record.dailyScoreHistory,
					scoringConfigMode: record.scoringConfigMode,
					asOfDate: now,
				});

				const completedStandardCount = standardMissions.filter(
					(m) =>
						computeMissionProgress({
							mission: m,
							attempts: record.missionAttempts,
							reviewQueue: refreshedReviews,
							isChapterLocked: false,
							chapterLockReason: null,
						}).passedIndependent,
				).length;
				const trackAttemptsCount = record.missionAttempts.filter((a) => {
					const m = findMissionById(a.missionId);
					return m?.careerTrackSlug === enrollment.careerTrackSlug;
				}).length;
				const inProgressAttempt = [...record.missionAttempts]
					.filter((a) => {
						if (a.status !== "in_progress") return false;
						const m = findMissionById(a.missionId);
						return m?.careerTrackSlug === enrollment.careerTrackSlug;
					})
					.sort((a, b) => b.lastSavedAt.localeCompare(a.lastSavedAt))[0];

				const isFirstTimeLearner =
					completedStandardCount === 0 && trackAttemptsCount === 0;
				const allStandardMissionsCompleted =
					standardMissions.length > 0 &&
					completedStandardCount >= standardMissions.length &&
					!inProgressAttempt;

				const learnerState: CareerQuestLearnerState = isFirstTimeLearner
					? "new_learner"
					: allStandardMissionsCompleted
						? "all_completed"
						: "in_progress";

				// Recommend next mission based on actual progress state:
				// 1) Existing in-progress draft mission
				// 2) First foundational mission for new learners
				// 3) Next uncompleted mission in weakest skill
				// 4) Next unpassed required Chapter Checkpoint (including after all standard missions complete)
				// When all missions AND required checkpoints are complete, leave recommendedMission null
				// so the UI renders a genuine completion message without a misleading Resume Mission action.
				let recommendedBase: {
					mission: QuestMission;
					progress: MissionProgress;
					reason: string;
				} | null = null;

				if (inProgressAttempt) {
					const m = resolveMissionForTrack(
						inProgressAttempt.missionId,
						enrollment,
						todayDhaka,
					);
					if (m) {
						recommendedBase = {
							mission: m,
							progress: computeMissionProgress({
								mission: m,
								attempts: record.missionAttempts,
								reviewQueue: refreshedReviews,
								isChapterLocked: false,
								chapterLockReason: null,
							}),
							reason:
								"Resume your saved mission draft right where you left off.",
						};
					}
				}

				if (!recommendedBase && isFirstTimeLearner && standardMissions[0]) {
					const firstMission = standardMissions[0];
					recommendedBase = {
						mission: firstMission,
						progress: computeMissionProgress({
							mission: firstMission,
							attempts: record.missionAttempts,
							reviewQueue: refreshedReviews,
							isChapterLocked: false,
							chapterLockReason: null,
						}),
						reason: `Start your ${pack.careerTrackName} journey with this foundational mission.`,
					};
				}

				const skillOrderByWeakness = [...scoring.skillMap.skills].sort(
					(a, b) => {
						const aScore = a.assessmentsCount > 0 ? a.masteryScore : 45;
						const bScore = b.assessmentsCount > 0 ? b.masteryScore : 45;
						return aScore - bScore;
					},
				);

				if (!recommendedBase && !allStandardMissionsCompleted) {
					for (const sp of skillOrderByWeakness) {
						const candidate = standardMissions.find((m) => {
							if (m.skillId !== sp.skillNodeId) return false;
							const chapterLock = getChapterLockState(
								m.chapterId,
								m.prerequisiteChapterId,
								passedCheckpoints,
								enrollment.careerTrackSlug,
							);
							if (chapterLock.isLocked) return false;
							const prog = computeMissionProgress({
								mission: m,
								attempts: record.missionAttempts,
								reviewQueue: refreshedReviews,
								isChapterLocked: false,
								chapterLockReason: null,
							});
							return prog.status !== "completed";
						});
						if (candidate) {
							const prog = computeMissionProgress({
								mission: candidate,
								attempts: record.missionAttempts,
								reviewQueue: refreshedReviews,
								isChapterLocked: false,
								chapterLockReason: null,
							});
							recommendedBase = {
								mission: candidate,
								progress: prog,
								reason:
									prog.status === "review_recommended"
										? `Recommended to strengthen ${candidate.conceptName} in ${candidate.skillName}.`
										: `Next priority mission for ${candidate.skillName}.`,
							};
							break;
						}
					}
				}

				if (!recommendedBase) {
					const nextCheckpoint = trackMissions.find(
						(m) =>
							m.missionType === "chapter_checkpoint" &&
							!passedCheckpoints.has(m.chapterId),
					);
					if (nextCheckpoint) {
						recommendedBase = {
							mission: nextCheckpoint,
							progress: computeMissionProgress({
								mission: nextCheckpoint,
								attempts: record.missionAttempts,
								reviewQueue: refreshedReviews,
								isChapterLocked: false,
								chapterLockReason: null,
							}),
							reason:
								"Pass this required Chapter Checkpoint independently to unlock the next milestone.",
						};
					}
				}

				const skills: SkillOverviewRow[] = pack.skills.map((skill) => {
					const sp = scoring.skillMap.skills.find(
						(s) => s.skillNodeId === skill.id,
					);
					const chapters: ChapterOverviewRow[] = skill.chapters.map(
						(chapter) => {
							const lock = getChapterLockState(
								chapter.id,
								chapter.prerequisiteChapterId,
								passedCheckpoints,
								enrollment.careerTrackSlug,
							);
							const chMissions = standardMissions
								.filter((m) => m.chapterId === chapter.id)
								.sort((a, b) => a.order - b.order);
							const chProgress = chMissions.map((m) =>
								computeMissionProgress({
									mission: m,
									attempts: record.missionAttempts,
									reviewQueue: refreshedReviews,
									isChapterLocked: lock.isLocked,
									chapterLockReason: lock.lockReason,
								}),
							);
							const checkpoint = buildChapterCheckpoint({
								chapterId: chapter.id,
								chapterTitle: chapter.title,
								skillId: skill.id,
								isRequired: chapter.isCheckpointRequired,
								record,
								enrollment,
								trackMissions,
								isChapterLocked: lock.isLocked,
								chapterLockReason: lock.lockReason,
								todayDhaka,
							});
							const nextMission =
								chProgress.find((p) => p.hasDraft)?.missionId ??
								chProgress.find((p) => p.status !== "completed")?.missionId ??
								checkpoint?.mission.id ??
								chMissions[0]?.id ??
								null;

							return {
								chapter,
								totalMissions: chMissions.length,
								completedMissions: chProgress.filter((p) => p.passedIndependent)
									.length,
								hasInProgress:
									chProgress.some((p) => p.hasDraft) ||
									Boolean(checkpoint?.latestAttempt?.status === "in_progress"),
								checkpoint,
								isLocked: lock.isLocked,
								lockReason: lock.lockReason,
								nextMissionId: nextMission,
							};
						},
					);

					const totalMissions = chapters.reduce(
						(sum, c) => sum + c.totalMissions,
						0,
					);
					const completedMissions = chapters.reduce(
						(sum, c) => sum + c.completedMissions,
						0,
					);
					const completedChapters = chapters.filter((ch) =>
						ch.chapter.isCheckpointRequired
							? Boolean(ch.checkpoint?.passed)
							: ch.totalMissions > 0 &&
								ch.completedMissions >= ch.totalMissions,
					).length;

					return {
						skill,
						proficiencyStatus: sp?.status ?? "not_assessed",
						masteryScore: sp?.masteryScore ?? 0,
						freshnessFactor: sp?.freshnessFactor ?? 1,
						totalMissions,
						completedMissions,
						completedChapters,
						totalChapters: chapters.length,
						requiredCheckpointsTotal: sp?.requiredCheckpointTopicsCount ?? 0,
						requiredCheckpointsPassed: sp?.passedCheckpointTopicsCount ?? 0,
						isCurrentFocus: recommendedBase?.mission.skillId === skill.id,
						chapters,
					};
				});

				let recommendedMission: CareerQuestOverviewResponse["recommendedMission"] =
					null;
				if (recommendedBase) {
					const matchedChapter = skills
						.flatMap((s) => s.chapters)
						.find((c) => c.chapter.id === recommendedBase.mission.chapterId);
					const completedInChapter = matchedChapter?.completedMissions ?? 0;
					const totalInChapter = matchedChapter?.totalMissions ?? 0;
					const percent =
						totalInChapter > 0
							? Math.round((completedInChapter / totalInChapter) * 100)
							: 0;
					const activeDraft = record.missionAttempts.find(
						(a) =>
							a.missionId === recommendedBase.mission.id &&
							a.status === "in_progress",
					);
					const activeStage = activeDraft?.currentStage ?? null;
					recommendedMission = {
						...recommendedBase,
						activeStage,
						remainingMinutes: estimateRemainingMinutes(
							recommendedBase.mission.estimatedMinutes,
							activeStage,
						),
						chapterProgress: {
							completedMissions: completedInChapter,
							totalMissions: totalInChapter,
							percent,
						},
					};
				}

				const dailyQuest = buildDailyQuestSummary(record, enrollment, now);
				const dueReviews = refreshedReviews.filter((r) => r.status === "due");
				const todaysPractice = buildTodaysPracticeSummary({
					record,
					enrollment,
					todayDhaka,
					standardMissions,
					recommendedMission: recommendedMission?.mission ?? null,
					passedCheckpoints,
					refreshedReviews,
				});

				const roadData = scoring.achievementsAndRoad;
				const currentRoadMilestone = roadData.milestones.find(
					(m) => m.isCurrent,
				);
				const careerRoad: CareerQuestRoadSummary = {
					currentLevel: roadData.currentLevel,
					currentTitle: roadData.currentTitle,
					xpTotal: roadData.xpTotal,
					currentLevelMinXp: currentRoadMilestone?.xpRequired ?? 0,
					nextMilestone: roadData.nextMilestone
						? {
								level: roadData.nextMilestone.level,
								title: roadData.nextMilestone.title,
								xpRequired: roadData.nextMilestone.xpRequired,
								rewardLabel: roadData.nextMilestone.rewardLabel,
								xpRemaining: Math.max(
									0,
									roadData.nextMilestone.xpRequired - roadData.xpTotal,
								),
							}
						: null,
					progressToNextPercent: roadData.progressToNextPercent,
				};

				return {
					careerTrackSlug: pack.careerTrackSlug,
					careerTrackName: pack.careerTrackName,
					packId: pack.packId,
					packVersion: pack.version,
					learnerState,
					isFirstTimeLearner,
					accessState: {
						accessTier: enrollment.accessTier,
						hasActivePaidPass: hasActivePaidPass(enrollment, now),
						isPassExpired: isPassExpired(enrollment, now),
						passExpiresAt: enrollment.passExpiresAt,
					},
					currentObjective: recommendedMission
						? `Focus on ${recommendedMission.mission.skillName}: ${recommendedMission.mission.chapterTitle}`
						: learnerState === "all_completed"
							? `All available missions completed in ${pack.careerTrackName}.`
							: `Continue building independent mastery across ${pack.careerTrackName}.`,
					recommendedMission,
					summary: {
						completedMissions: completedStandardCount,
						totalMissions: standardMissions.length,
						passedCheckpoints:
							scoring.readiness.mastery.requiredCheckpointsPassed,
						requiredCheckpoints:
							scoring.readiness.mastery.requiredCheckpointsTotal,
						dueReviewsCount: dueReviews.length,
						xpTotal: scoring.readiness.xpAndEngagement.xpTotal,
					},
					todaysPractice,
					careerRoad,
					streak: {
						currentStreak: roadData.streak.currentStreak,
						longestStreak: roadData.streak.longestStreak,
						activeToday: roadData.streak.activeToday,
					},
					dailyQuest,
					dueReviews,
					skills,
				};
			},
			"Career Quest overview fetched successfully.",
			220,
		);
	},

	getSkillDetail(skillId: string, context?: OverviewSyncContext) {
		return mockApi(
			(): SkillDetailResponse => {
				const user = requireLearnerSession();
				const now = new Date();
				const record = hydrateMockRecordFromLiveEnrollment(
					user.id,
					context,
					now,
				);
				const enrollment = requireEnrollment(record);
				const todayDhaka = toDhakaDateString(now);

				const found = findSkillById(skillId, enrollment.careerTrackSlug);
				if (!found) {
					apiFail("SKILL_NOT_FOUND", "Skill not found in your Career Track.");
				}

				const trackMissions = getTrackMissions(enrollment.careerTrackSlug);
				const passedCheckpoints = getPassedCheckpointChapterIds(
					record,
					trackMissions,
				);
				const refreshedReviews = refreshReviewQueueStatuses(
					record.reviewQueue,
					todayDhaka,
				);
				const scoring = computeFullScoringEvaluation({
					enrollment,
					sprintDays: record.sprintDays,
					missionAttempts: record.missionAttempts,
					scoreLedger: record.scoreLedger,
					reviewQueue: refreshedReviews,
					xpEvents: record.xpEvents,
					persistedAchievements: record.persistedAchievements,
					dailyHistory: record.dailyScoreHistory,
					scoringConfigMode: record.scoringConfigMode,
					asOfDate: now,
				});
				const sp = scoring.skillMap.skills.find(
					(s) => s.skillNodeId === found.skill.id,
				);

				const availableSkills = found.pack.skills.map((s) => {
					const skillProgress = scoring.skillMap.skills.find(
						(item) => item.skillNodeId === s.id,
					);
					const sMissions = trackMissions.filter(
						(m) => m.skillId === s.id && m.missionType === "standard",
					);
					const sCompleted = sMissions.filter(
						(m) =>
							computeMissionProgress({
								mission: m,
								attempts: record.missionAttempts,
								reviewQueue: refreshedReviews,
								isChapterLocked: false,
								chapterLockReason: null,
							}).passedIndependent,
					).length;
					return {
						id: s.id,
						name: s.name,
						completedMissions: sCompleted,
						totalMissions: sMissions.length,
						proficiencyStatus: skillProgress?.status ?? "not_assessed",
					};
				});

				const chapters = found.skill.chapters.map((chapter) => {
					const lock = getChapterLockState(
						chapter.id,
						chapter.prerequisiteChapterId,
						passedCheckpoints,
						enrollment.careerTrackSlug,
					);
					const missions = trackMissions
						.filter(
							(m) => m.chapterId === chapter.id && m.missionType === "standard",
						)
						.sort((a, b) => a.order - b.order)
						.map((mission) => {
							const progress = computeMissionProgress({
								mission,
								attempts: record.missionAttempts,
								reviewQueue: refreshedReviews,
								isChapterLocked: lock.isLocked,
								chapterLockReason: lock.lockReason,
							});
							const activeDraft = record.missionAttempts.find(
								(a) => a.missionId === mission.id && a.status === "in_progress",
							);
							const activeStage = activeDraft?.currentStage ?? null;
							return {
								mission,
								progress,
								activeStage,
								remainingMinutes: estimateRemainingMinutes(
									mission.estimatedMinutes,
									activeStage,
								),
							};
						});
					const checkpoint = buildChapterCheckpoint({
						chapterId: chapter.id,
						chapterTitle: chapter.title,
						skillId: found.skill.id,
						isRequired: chapter.isCheckpointRequired,
						record,
						enrollment,
						trackMissions,
						isChapterLocked: lock.isLocked,
						chapterLockReason: lock.lockReason,
						todayDhaka,
					});
					const nextMissionId =
						missions.find((m) => m.progress.hasDraft)?.mission.id ??
						missions.find((m) => m.progress.status !== "completed")?.mission
							.id ??
						checkpoint?.mission.id ??
						missions[0]?.mission.id ??
						null;

					return {
						chapter,
						totalMissions: missions.length,
						completedMissions: missions.filter(
							(m) => m.progress.passedIndependent,
						).length,
						hasInProgress:
							missions.some((m) => m.progress.hasDraft) ||
							Boolean(checkpoint?.latestAttempt?.status === "in_progress"),
						checkpoint,
						isLocked: lock.isLocked,
						lockReason: lock.lockReason,
						nextMissionId,
						missions,
					};
				});

				const completedMissions = chapters.reduce(
					(sum, ch) => sum + ch.completedMissions,
					0,
				);
				const totalMissions = chapters.reduce(
					(sum, ch) => sum + ch.totalMissions,
					0,
				);
				const chaptersWithCheckpoints = chapters.filter((ch) =>
					Boolean(ch.checkpoint),
				);
				const passedCheckpointsCount = chaptersWithCheckpoints.filter(
					(ch) => ch.checkpoint?.passed,
				).length;

				return {
					careerTrackSlug: found.pack.careerTrackSlug,
					careerTrackName: found.pack.careerTrackName,
					packId: found.pack.packId,
					packVersion: found.pack.version,
					accessState: {
						accessTier: enrollment.accessTier,
						hasActivePaidPass: hasActivePaidPass(enrollment, now),
						isPassExpired: isPassExpired(enrollment, now),
						passExpiresAt: enrollment.passExpiresAt,
					},
					skill: found.skill,
					availableSkills,
					proficiencyStatus: sp?.status ?? "not_assessed",
					masteryScore: sp?.masteryScore ?? 0,
					freshnessFactor: sp?.freshnessFactor ?? 1,
					assessmentsCount: sp?.assessmentsCount ?? 0,
					completedMissions,
					totalMissions,
					passedCheckpoints: passedCheckpointsCount,
					totalCheckpoints: chaptersWithCheckpoints.length,
					chapters,
					dueReviews: refreshedReviews.filter(
						(r) => r.skillId === found.skill.id && r.status !== "completed",
					),
				};
			},
			"Skill details fetched successfully.",
			180,
		);
	},

	getChapterDetail(chapterId: string, context?: OverviewSyncContext) {
		return mockApi(
			(): ChapterDetailResponse => {
				const user = requireLearnerSession();
				const now = new Date();
				const record = hydrateMockRecordFromLiveEnrollment(
					user.id,
					context,
					now,
				);
				const enrollment = requireEnrollment(record);
				const todayDhaka = toDhakaDateString(now);

				const found = findChapterById(chapterId, enrollment.careerTrackSlug);
				if (!found) {
					apiFail(
						"CHAPTER_NOT_FOUND",
						"Chapter not found in your Career Track.",
					);
				}

				const trackMissions = getTrackMissions(enrollment.careerTrackSlug);
				const passedCheckpoints = getPassedCheckpointChapterIds(
					record,
					trackMissions,
				);
				const refreshedReviews = refreshReviewQueueStatuses(
					record.reviewQueue,
					todayDhaka,
				);
				const lock = getChapterLockState(
					found.chapter.id,
					found.chapter.prerequisiteChapterId,
					passedCheckpoints,
					enrollment.careerTrackSlug,
				);

				const missions = trackMissions
					.filter(
						(m) =>
							m.chapterId === found.chapter.id && m.missionType === "standard",
					)
					.sort((a, b) => a.order - b.order)
					.map((mission) => ({
						mission,
						progress: computeMissionProgress({
							mission,
							attempts: record.missionAttempts,
							reviewQueue: refreshedReviews,
							isChapterLocked: lock.isLocked,
							chapterLockReason: lock.lockReason,
						}),
					}));

				const checkpoint = buildChapterCheckpoint({
					chapterId: found.chapter.id,
					chapterTitle: found.chapter.title,
					skillId: found.skill.id,
					isRequired: found.chapter.isCheckpointRequired,
					record,
					enrollment,
					trackMissions,
					isChapterLocked: lock.isLocked,
					chapterLockReason: lock.lockReason,
					todayDhaka,
				});

				return {
					careerTrackSlug: found.pack.careerTrackSlug,
					careerTrackName: found.pack.careerTrackName,
					packId: found.pack.packId,
					packVersion: found.pack.version,
					accessState: {
						accessTier: enrollment.accessTier,
						hasActivePaidPass: hasActivePaidPass(enrollment, now),
						isPassExpired: isPassExpired(enrollment, now),
						passExpiresAt: enrollment.passExpiresAt,
					},
					skill: found.skill,
					chapter: found.chapter,
					isLocked: lock.isLocked,
					lockReason: lock.lockReason,
					completedMissions: missions.filter(
						(m) => m.progress.passedIndependent,
					).length,
					totalMissions: missions.length,
					missions,
					checkpoint,
					dueReviews: refreshedReviews.filter(
						(r) => r.chapterId === found.chapter.id && r.status !== "completed",
					),
				};
			},
			"Chapter details fetched successfully.",
			180,
		);
	},

	getMissionSession(missionId: string, context?: OverviewSyncContext) {
		return mockApi(
			(): MissionSessionResponse => {
				const user = requireLearnerSession();
				const now = new Date();
				const record = hydrateMockRecordFromLiveEnrollment(
					user.id,
					context,
					now,
				);
				const enrollment = requireEnrollment(record);
				const todayDhaka = toDhakaDateString(now);

				const mission = resolveMissionForTrack(
					missionId,
					enrollment,
					todayDhaka,
				);
				if (!mission) {
					apiFail("MISSION_NOT_FOUND", "Quest Mission not found.");
				}

				const pack = getTrackPack(enrollment.careerTrackSlug);
				const trackMissions = getTrackMissions(enrollment.careerTrackSlug);
				const passedCheckpoints = getPassedCheckpointChapterIds(
					record,
					trackMissions,
				);
				const lock = getChapterLockState(
					mission.chapterId,
					mission.prerequisiteChapterId,
					passedCheckpoints,
					enrollment.careerTrackSlug,
				);

				const attempts = record.missionAttempts
					.filter((a) => a.missionId === mission.id)
					.sort((a, b) => b.attemptNumber - a.attemptNumber);

				const activeAttempt =
					attempts.find((a) => a.status === "in_progress") ??
					attempts[0] ??
					null;
				const progress = computeMissionProgress({
					mission,
					attempts: record.missionAttempts,
					reviewQueue: record.reviewQueue,
					isChapterLocked: lock.isLocked,
					chapterLockReason: lock.lockReason,
				});

				const activePaid = hasActivePaidPass(enrollment, now);
				const expired = isPassExpired(enrollment, now);

				let checkpointMeta: MissionSessionResponse["checkpointMeta"] = null;
				if (mission.missionType === "chapter_checkpoint") {
					const used = countWeeklyCheckpointAttempts(
						mission.id,
						record.missionAttempts,
						enrollment,
						todayDhaka,
					);
					checkpointMeta = {
						attemptsUsedThisWeek: used,
						maxAttemptsPerWeek: checkpointPolicyConfig.maxAttemptsPerWeek,
						canStartNewAttempt:
							activePaid &&
							!lock.isLocked &&
							used < checkpointPolicyConfig.maxAttemptsPerWeek,
					};
				}

				let dailyQuestMeta: MissionSessionResponse["dailyQuestMeta"] = null;
				if (mission.missionType === "daily_quest") {
					const dq = buildDailyQuestSummary(record, enrollment, now);
					if (dq) {
						dailyQuestMeta = {
							dateDhaka: dq.dateDhaka,
							batchCode: dq.batchCode,
							completedToday: dq.completedToday,
							shareSummaryText: dq.shareSummaryText,
						};
					}
				}

				// Find next mission inside the same chapter (or checkpoint)
				const siblings = trackMissions
					.filter((m) => m.chapterId === mission.chapterId)
					.sort((a, b) => a.order - b.order);
				const currentOrderIdx = siblings.findIndex((m) => m.id === mission.id);
				const nextSibling =
					currentOrderIdx >= 0 ? siblings[currentOrderIdx + 1] : null;

				let canStartOrEdit = activePaid && !lock.isLocked;
				let readOnlyReason: string | null = null;
				if (enrollment.accessTier === "free") {
					canStartOrEdit = false;
					readOnlyReason =
						"An active 3-Month Pass is required to start Career Quest missions.";
				} else if (expired) {
					canStartOrEdit = false;
					readOnlyReason =
						"Your 3-Month Pass has expired. Previously completed work and feedback remain readable, while new paid attempts are paused.";
				} else if (lock.isLocked) {
					canStartOrEdit = false;
					readOnlyReason = lock.lockReason;
				}

				const streak = computeEnrollmentStreak({
					enrollment,
					sprintDaysList: record.sprintDays,
					activeDayMinMinutes: scoringConfig.activeDayMinMinutes,
					asOfDate: now,
				});

				return {
					careerTrackSlug: pack.careerTrackSlug,
					careerTrackName: pack.careerTrackName,
					accessState: {
						accessTier: enrollment.accessTier,
						hasActivePaidPass: activePaid,
						isPassExpired: expired,
						passExpiresAt: enrollment.passExpiresAt,
					},
					mission,
					progress,
					activeAttempt,
					attemptHistory: attempts,
					checkpointMeta,
					dailyQuestMeta,
					nextRecommendedMission: nextSibling
						? {
								id: nextSibling.id,
								title: nextSibling.title,
								missionType: nextSibling.missionType,
								chapterTitle: nextSibling.chapterTitle,
								estimatedMinutes: nextSibling.estimatedMinutes,
							}
						: null,
					currentStreak: streak.currentStreak,
					canStartOrEdit,
					readOnlyReason,
				};
			},
			"Quest Mission session fetched successfully.",
			180,
		);
	},

	startOrResumeAttempt(input: {
		missionId: string;
		mode?: "default" | "retry_equivalent" | "new_attempt";
		sprintTaskId?: string | null;
		reviewQueueItemId?: string | null;
	}) {
		return mockApi(
			(): MissionAttempt => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
				const todayDhaka = toDhakaDateString(now);

				assertActivePaidAccess(enrollment, now, "start a Career Quest mission");

				const mission = resolveMissionForTrack(
					input.missionId,
					enrollment,
					todayDhaka,
				);
				if (!mission) {
					apiFail("MISSION_NOT_FOUND", "Quest Mission not found.");
				}

				const trackMissions = getTrackMissions(enrollment.careerTrackSlug);
				const passedCheckpoints = getPassedCheckpointChapterIds(
					record,
					trackMissions,
				);
				const lock = getChapterLockState(
					mission.chapterId,
					mission.prerequisiteChapterId,
					passedCheckpoints,
					enrollment.careerTrackSlug,
				);
				if (lock.isLocked) {
					apiFail(
						"CHAPTER_PREREQUISITE_NOT_MET",
						lock.lockReason ?? "Complete the prerequisite chapter first.",
					);
				}

				const existingForMission = record.missionAttempts
					.filter((a) => a.missionId === mission.id)
					.sort((a, b) => b.attemptNumber - a.attemptNumber);

				// Resume in-progress draft when not explicitly asking for an equivalent retry
				const inProgress = existingForMission.find(
					(a) => a.status === "in_progress",
				);
				if (inProgress && input.mode !== "retry_equivalent") {
					return inProgress;
				}

				// Enforce weekly attempt limit for Chapter Checkpoints
				if (mission.missionType === "chapter_checkpoint") {
					const weeklyUsed = countWeeklyCheckpointAttempts(
						mission.id,
						record.missionAttempts,
						enrollment,
						todayDhaka,
					);
					if (weeklyUsed >= checkpointPolicyConfig.maxAttemptsPerWeek) {
						apiFail(
							"CHECKPOINT_ATTEMPT_LIMIT_REACHED",
							`You have used all ${checkpointPolicyConfig.maxAttemptsPerWeek} checkpoint attempts allowed this week. Review chapter missions and try again next week.`,
						);
					}
				}

				const nextAttemptNumber =
					(existingForMission[0]?.attemptNumber ?? 0) + 1;
				const isRetry = input.mode === "retry_equivalent";
				const nowIso = now.toISOString();

				// If abandoning an assisted in-progress draft for a clean equivalent retry, mark it superseded cleanly without deleting history
				const cleanedExisting =
					isRetry && inProgress
						? record.missionAttempts.filter((a) => a.id !== inProgress.id)
						: record.missionAttempts;

				const initialStage: MissionStage = isRetry ? "challenge" : "brief";

				const created: MissionAttempt = {
					id: `matt_${mission.id}_${nextAttemptNumber}_${Date.now().toString(36)}`,
					enrollmentId: enrollment.id,
					userId: user.id,
					missionId: mission.id,
					packId: mission.packId,
					packVersion: mission.packVersion,
					attemptNumber: nextAttemptNumber,
					status: "in_progress",
					currentStage: initialStage,
					savedState: {
						challengeIndex: 0,
						simplerPracticeCompletedIds: [],
						revealedHintChallengeIds: [],
						revealedWorkedExampleChallengeIds: [],
						sprintTaskId: input.sprintTaskId ?? null,
						reviewQueueItemId: input.reviewQueueItemId ?? null,
					},
					responses: {},
					usedHint: false,
					usedWorkedExample: false,
					usedReview: false,
					usedSimplerPractice: false,
					isEquivalentRetry: isRetry,
					assistanceEvents: [],
					isIndependent: true,
					isScoringEligible: true,
					score: null,
					passed: false,
					xpAwarded: 0,
					xpCapNote: null,
					aiEvaluation: null,
					startedAt: nowIso,
					lastSavedAt: nowIso,
					submittedAt: null,
					submissionIdempotencyKey: null,
				};

				learnerStore.write(user.id, {
					...record,
					missionAttempts: [...cleanedExisting, created],
				});

				return created;
			},
			"Quest Mission attempt ready.",
			180,
		);
	},

	saveDraft(input: {
		attemptId: string;
		currentStage?: MissionStage;
		responses?: Record<string, MissionResponse>;
		challengeIndex?: number;
	}) {
		return mockApi(
			(): MissionAttempt => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
				assertActivePaidAccess(enrollment, now, "save mission progress");

				const existing = record.missionAttempts.find(
					(a) => a.id === input.attemptId,
				);
				if (!existing) {
					apiFail("ATTEMPT_NOT_FOUND", "Mission attempt not found.");
				}
				if (existing.status === "evaluated") {
					return existing;
				}

				const updated: MissionAttempt = {
					...existing,
					currentStage: input.currentStage ?? existing.currentStage,
					responses: input.responses
						? { ...existing.responses, ...input.responses }
						: existing.responses,
					savedState: {
						...existing.savedState,
						...(input.challengeIndex !== undefined
							? { challengeIndex: input.challengeIndex }
							: {}),
					},
					lastSavedAt: now.toISOString(),
				};

				learnerStore.write(user.id, {
					...record,
					missionAttempts: record.missionAttempts.map((a) =>
						a.id === updated.id ? updated : a,
					),
				});

				return updated;
			},
			"Mission draft saved.",
			140,
		);
	},

	recordAssistance(input: {
		attemptId: string;
		type: AssistanceActionType;
		challengeId?: string | null;
	}) {
		return mockApi(
			(): MissionAttempt => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
				assertActivePaidAccess(enrollment, now, "use learning assistance");

				const existing = record.missionAttempts.find(
					(a) => a.id === input.attemptId,
				);
				if (!existing) {
					apiFail("ATTEMPT_NOT_FOUND", "Mission attempt not found.");
				}
				if (existing.status === "evaluated") {
					return existing;
				}

				const mission = findMissionById(existing.missionId);
				if (!mission) {
					apiFail("MISSION_NOT_FOUND", "Quest Mission not found.");
				}

				// Independent scoring-critical Chapter Checkpoints restrict mid-attempt hints/worked examples
				if (
					mission.restrictsAssistanceDuringAttempt &&
					(input.type === "hint" ||
						input.type === "worked_example" ||
						input.type === "simpler_practice")
				) {
					apiFail(
						"ASSISTANCE_RESTRICTED_FOR_CHECKPOINT",
						"Hints, worked examples, and simpler practice are disabled during an independent Chapter Checkpoint attempt. You can Save and Exit to review chapter missions instead.",
					);
				}

				const affectsIndependence =
					input.type === "hint" ||
					input.type === "worked_example" ||
					input.type === "review" ||
					input.type === "simpler_practice";

				const event: AssistanceEvent = {
					id: `ast_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
					attemptId: existing.id,
					missionId: existing.missionId,
					challengeId: input.challengeId ?? null,
					type: input.type,
					recordedAt: now.toISOString(),
					affectsIndependence,
				};

				const revealedHints = new Set(
					existing.savedState.revealedHintChallengeIds ?? [],
				);
				const revealedExamples = new Set(
					existing.savedState.revealedWorkedExampleChallengeIds ?? [],
				);
				const completedSimpler = new Set(
					existing.savedState.simplerPracticeCompletedIds ?? [],
				);

				if (input.type === "hint" && input.challengeId) {
					revealedHints.add(input.challengeId);
				}
				if (input.type === "worked_example" && input.challengeId) {
					revealedExamples.add(input.challengeId);
				}
				if (input.type === "simpler_practice" && input.challengeId) {
					completedSimpler.add(input.challengeId);
				}

				const usedHint = existing.usedHint || input.type === "hint";
				const usedWorkedExample =
					existing.usedWorkedExample || input.type === "worked_example";
				const usedReview = existing.usedReview || input.type === "review";
				const usedSimplerPractice =
					existing.usedSimplerPractice || input.type === "simpler_practice";
				const isIndependent =
					!usedHint &&
					!usedWorkedExample &&
					!usedReview &&
					!usedSimplerPractice;

				const updated: MissionAttempt = {
					...existing,
					currentStage:
						input.type === "back_to_discover" || input.type === "review"
							? "discover"
							: existing.currentStage,
					usedHint,
					usedWorkedExample,
					usedReview,
					usedSimplerPractice,
					isIndependent,
					isScoringEligible: isIndependent,
					assistanceEvents: [...existing.assistanceEvents, event],
					savedState: {
						...existing.savedState,
						revealedHintChallengeIds: Array.from(revealedHints),
						revealedWorkedExampleChallengeIds: Array.from(revealedExamples),
						simplerPracticeCompletedIds: Array.from(completedSimpler),
					},
					lastSavedAt: now.toISOString(),
				};

				learnerStore.write(user.id, {
					...record,
					missionAttempts: record.missionAttempts.map((a) =>
						a.id === updated.id ? updated : a,
					),
				});

				return updated;
			},
			"Assistance recorded.",
			120,
		);
	},

	evaluateChallenge(input: {
		attemptId: string;
		challengeId: string;
		response: MissionResponse;
		challengeIndex?: number;
	}) {
		return mockApi(
			(): MissionAttempt => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
				const todayDhaka = toDhakaDateString(now);

				assertActivePaidAccess(enrollment, now, "evaluate a challenge");

				const existing = record.missionAttempts.find(
					(a) => a.id === input.attemptId,
				);
				if (!existing) {
					apiFail("ATTEMPT_NOT_FOUND", "Mission attempt not found.");
				}
				if (existing.status === "evaluated") {
					return existing;
				}

				const mission = resolveMissionForTrack(
					existing.missionId,
					enrollment,
					todayDhaka,
				);
				if (!mission) {
					apiFail("MISSION_NOT_FOUND", "Quest Mission not found.");
				}

				const challenge = mission.content.challenges.find(
					(c) => c.id === input.challengeId,
				);
				if (!challenge) {
					apiFail("CHALLENGE_NOT_FOUND", "Challenge not found in mission.");
				}

				const detail = evaluateSingleChallenge(
					challenge,
					input.response,
					existing.isEquivalentRetry,
				);

				const updated: MissionAttempt = {
					...existing,
					currentStage: "feedback",
					responses: {
						...existing.responses,
						[input.challengeId]: input.response,
					},
					savedState: {
						...existing.savedState,
						challengeIndex:
							input.challengeIndex ?? existing.savedState.challengeIndex ?? 0,
						evaluatedChallenges: {
							...(existing.savedState.evaluatedChallenges ?? {}),
							[input.challengeId]: detail,
						},
					},
					lastSavedAt: now.toISOString(),
				};

				learnerStore.write(user.id, {
					...record,
					missionAttempts: record.missionAttempts.map((a) =>
						a.id === updated.id ? updated : a,
					),
				});

				return updated;
			},
			"Challenge evaluated.",
			220,
		);
	},

	submitAttempt(input: {
		attemptId: string;
		responses: Record<string, MissionResponse>;
		idempotencyKey?: string;
	}) {
		return mockApi(
			(): MissionAttempt => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
				const todayDhaka = toDhakaDateString(now);

				assertActivePaidAccess(enrollment, now, "submit a Quest Mission");

				const existing = record.missionAttempts.find(
					(a) => a.id === input.attemptId,
				);
				if (!existing) {
					apiFail("ATTEMPT_NOT_FOUND", "Mission attempt not found.");
				}

				// Idempotency guard: never re-evaluate or double-reward a submitted attempt
				if (existing.status === "evaluated") {
					return existing;
				}
				if (input.idempotencyKey) {
					const duplicate = record.missionAttempts.find(
						(a) =>
							a.submissionIdempotencyKey === input.idempotencyKey &&
							a.status === "evaluated",
					);
					if (duplicate) return duplicate;
				}

				const mission = resolveMissionForTrack(
					existing.missionId,
					enrollment,
					todayDhaka,
				);
				if (!mission) {
					apiFail("MISSION_NOT_FOUND", "Quest Mission not found.");
				}

				const mergedResponses = { ...existing.responses, ...input.responses };
				const hasAtLeastOneAnswer = mission.content.challenges.some((ch) => {
					const resp = mergedResponses[ch.id];
					if (!resp) return false;
					if (resp.responseType === "single_choice") {
						return Boolean(resp.optionId);
					}
					if (resp.responseType === "multiple_choice") {
						return Boolean(resp.optionIds && resp.optionIds.length > 0);
					}
					return Boolean(resp.text?.trim());
				});
				if (!hasAtLeastOneAnswer) {
					apiFail(
						"VALIDATION_ERROR",
						"Provide an answer to at least one challenge before submitting.",
					);
				}

				const isIndependent =
					!existing.usedHint &&
					!existing.usedWorkedExample &&
					!existing.usedReview &&
					!existing.usedSimplerPractice;

				const feedback = evaluateMissionResponses({
					mission,
					responses: mergedResponses,
					isIndependent,
					isEquivalentRetry: existing.isEquivalentRetry,
				});

				const xpCalc = calculateMissionXpAward({
					mission,
					attempt: { id: existing.id, isIndependent },
					passed: feedback.passed,
					score: feedback.score,
					existingAttemptsForMission: record.missionAttempts.filter(
						(a) => a.missionId === mission.id,
					),
					existingXpEvents: record.xpEvents,
					todayDhaka,
				});

				const nowIso = now.toISOString();
				const evaluated: MissionAttempt = {
					...existing,
					status: "evaluated",
					currentStage: "feedback",
					responses: mergedResponses,
					isIndependent,
					isScoringEligible: isIndependent,
					score: feedback.score,
					passed: feedback.passed,
					xpAwarded: xpCalc.awardedXp,
					xpCapNote: xpCalc.capReason,
					aiEvaluation: feedback,
					lastSavedAt: nowIso,
					submittedAt: nowIso,
					submissionIdempotencyKey:
						input.idempotencyKey ?? `sub_${existing.id}`,
				};

				const nextRecord = applyAttemptCompletionSync({
					record,
					enrollment,
					mission,
					evaluatedAttempt: evaluated,
					asOfDate: now,
				});
				learnerStore.write(user.id, nextRecord);

				return evaluated;
			},
			"Response evaluated and progress saved.",
			420,
		);
	},

	getDailyQuest() {
		return mockApi(
			(): DailyQuestSummary => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const summary = buildDailyQuestSummary(record, enrollment, new Date());
				if (!summary) {
					apiFail(
						"DAILY_QUEST_UNAVAILABLE",
						"No Daily Quest is configured for this Career Track yet.",
					);
				}
				return summary;
			},
			"Daily Quest fetched successfully.",
			160,
		);
	},

	getReviewQueue(context?: OverviewSyncContext) {
		return mockApi(
			(): {
				careerTrackName: string;
				todayDhaka: string;
				accessState: CareerQuestOverviewResponse["accessState"];
				due: ReviewQueueItem[];
				upcoming: ReviewQueueItem[];
				completed: ReviewQueueItem[];
			} => {
				const user = requireLearnerSession();
				const now = new Date();
				const record = hydrateMockRecordFromLiveEnrollment(
					user.id,
					context,
					now,
				);
				const enrollment = requireEnrollment(record);
				const todayDhaka = toDhakaDateString(now);
				const pack = getTrackPack(enrollment.careerTrackSlug);
				const items = refreshReviewQueueStatuses(
					record.reviewQueue,
					todayDhaka,
				).sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor));

				return {
					careerTrackName: pack.careerTrackName,
					todayDhaka,
					accessState: {
						accessTier: enrollment.accessTier,
						hasActivePaidPass: hasActivePaidPass(enrollment, now),
						isPassExpired: isPassExpired(enrollment, now),
						passExpiresAt: enrollment.passExpiresAt,
					},
					due: items.filter((i) => i.status === "due"),
					upcoming: items.filter((i) => i.status === "upcoming"),
					completed: items.filter((i) => i.status === "completed"),
				};
			},
			"Targeted Review Queue fetched successfully.",
			180,
		);
	},
};

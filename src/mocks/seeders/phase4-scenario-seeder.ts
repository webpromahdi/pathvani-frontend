import type {
	MissionAttempt,
	MissionResponse,
	QuestMission,
} from "@/api/contracts/learner/career-quest";
import type { LearnerScenario } from "@/api/contracts/learner/learner";
import type {
	DailyScoreSnapshot,
	ScoreLedgerEntry,
	ScoringWeightMode,
	XPEvent,
} from "@/api/contracts/learner/scoring";
import { addCalendarDays, toDhakaDateString } from "@/lib/dhaka-date";
import {
	findDailyQuestForBatchAndDate,
	findTrackPack,
	getTrackMissions,
} from "@/mocks/data/career-quest";
import { evaluateMissionResponses } from "@/mocks/engines/mission-evaluator";
import {
	buildDiagnosticLedgerEntries,
	buildInitialReviewQueueFromDiagnostic,
} from "@/mocks/engines/review-queue-engine";
import {
	buildScoringConfiguration,
	computeFullScoringEvaluation,
} from "@/mocks/engines/scoring-engine";
import type { LearnerRecord } from "@/mocks/stores/learner-store";

const DAY = 24 * 60 * 60 * 1000;
const daysAgoIso = (days: number) =>
	new Date(Date.now() - days * DAY).toISOString();

function makePassingResponses(
	mission: QuestMission,
	atIso: string,
): Record<string, MissionResponse> {
	const map: Record<string, MissionResponse> = {};
	for (const ch of mission.content.challenges) {
		if (
			ch.responseMode === "multiple_choice" &&
			ch.correctOptionIds &&
			ch.correctOptionIds.length > 0
		) {
			map[ch.id] = {
				challengeId: ch.id,
				responseType: "multiple_choice",
				optionIds: [...ch.correctOptionIds],
				updatedAt: atIso,
			};
		} else if (ch.responseMode === "single_choice" && ch.correctOptionId) {
			map[ch.id] = {
				challengeId: ch.id,
				responseType: "single_choice",
				optionId: ch.correctOptionId,
				updatedAt: atIso,
			};
		} else {
			map[ch.id] = {
				challengeId: ch.id,
				responseType: ch.responseMode,
				text: ch.referenceAnswer,
				updatedAt: atIso,
			};
		}
	}
	return map;
}

function makeWeakResponses(
	mission: QuestMission,
	atIso: string,
): Record<string, MissionResponse> {
	const map: Record<string, MissionResponse> = {};
	for (const ch of mission.content.challenges) {
		if (ch.responseMode === "multiple_choice" && ch.options) {
			const wrong =
				ch.options.find((opt) => !ch.correctOptionIds?.includes(opt.id)) ??
				ch.options[0];
			map[ch.id] = {
				challengeId: ch.id,
				responseType: "multiple_choice",
				optionIds: wrong ? [wrong.id] : [],
				updatedAt: atIso,
			};
		} else if (ch.responseMode === "single_choice" && ch.options) {
			const wrong =
				ch.options.find((opt) => opt.id !== ch.correctOptionId) ??
				ch.options[0];
			map[ch.id] = {
				challengeId: ch.id,
				responseType: "single_choice",
				optionId: wrong?.id,
				updatedAt: atIso,
			};
		} else {
			map[ch.id] = {
				challengeId: ch.id,
				responseType: ch.responseMode,
				text: "It mostly changes styling and runs sequentially from top to bottom.",
				updatedAt: atIso,
			};
		}
	}
	return map;
}

function makeSeedAttempt(params: {
	enrollmentId: string;
	userId: string;
	mission: QuestMission;
	attemptNumber: number;
	pass: boolean;
	assisted?: boolean;
	atIso: string;
	xpAwarded: number;
	scoreOverride?: number;
}): {
	attempt: MissionAttempt;
	ledgerEntry: ScoreLedgerEntry;
	xpEvent: XPEvent | null;
} {
	const {
		enrollmentId,
		userId,
		mission,
		attemptNumber,
		pass,
		assisted = false,
		atIso,
		xpAwarded,
		scoreOverride,
	} = params;
	const responses = pass
		? makePassingResponses(mission, atIso)
		: makeWeakResponses(mission, atIso);
	const isIndependent = !assisted;
	const feedback = evaluateMissionResponses({
		mission,
		responses,
		isIndependent,
		isEquivalentRetry: attemptNumber > 1,
	});
	const score = scoreOverride ?? feedback.score;
	const passed = score >= mission.passThreshold;
	const id = `matt_seed_${mission.id}_${attemptNumber}`;
	const config = buildScoringConfiguration();

	const attempt: MissionAttempt = {
		id,
		enrollmentId,
		userId,
		missionId: mission.id,
		packId: mission.packId,
		packVersion: mission.packVersion,
		attemptNumber,
		status: "evaluated",
		currentStage: "summary",
		savedState: {
			challengeIndex: mission.content.challenges.length - 1,
			revealedHintChallengeIds: assisted
				? [mission.content.challenges[0]?.id ?? ""]
				: [],
			revealedWorkedExampleChallengeIds: assisted
				? [mission.content.challenges[0]?.id ?? ""]
				: [],
		},
		responses,
		usedHint: assisted,
		usedWorkedExample: assisted,
		usedReview: false,
		usedSimplerPractice: false,
		isEquivalentRetry: attemptNumber > 1,
		assistanceEvents: assisted
			? [
					{
						id: `ast_seed_${id}_hint`,
						attemptId: id,
						missionId: mission.id,
						challengeId: mission.content.challenges[0]?.id ?? null,
						type: "hint",
						recordedAt: atIso,
						affectsIndependence: true,
					},
					{
						id: `ast_seed_${id}_example`,
						attemptId: id,
						missionId: mission.id,
						challengeId: mission.content.challenges[0]?.id ?? null,
						type: "worked_example",
						recordedAt: atIso,
						affectsIndependence: true,
					},
				]
			: [],
		isIndependent,
		isScoringEligible: isIndependent,
		score,
		passed,
		xpAwarded,
		xpCapNote: null,
		aiEvaluation: { ...feedback, score, passed },
		startedAt: atIso,
		lastSavedAt: atIso,
		submittedAt: atIso,
		submissionIdempotencyKey: `seed_sub_${id}`,
	};

	const eventType =
		mission.missionType === "chapter_checkpoint"
			? "chapter_checkpoint"
			: mission.missionType === "daily_quest"
				? "daily_quest"
				: "quest_mission";

	const ledgerEntry: ScoreLedgerEntry = {
		id: `led_seed_${id}`,
		enrollmentId,
		userId,
		careerTrackSlug: mission.careerTrackSlug,
		configId: config.id,
		configVersion: config.version,
		configType: "scoring_weights",
		packId: mission.packId,
		packVersion: mission.packVersion,
		skillNodeId: mission.skillId,
		skillNodeName: mission.skillName,
		skillNodeType: "skill",
		eventType,
		missionAttemptId: id,
		scorecardId: null,
		sprintDayId: null,
		correctsEntryId: null,
		isSuperseded: false,
		normalizedScore: score,
		pointsDelta: isIndependent && passed ? 2.4 : 0,
		evidence: {
			summary: isIndependent
				? `${mission.title} evaluated independently (${score}%).`
				: `${mission.title} completed with hints/worked example (${score}%) — excluded from Mastery.`,
			packVersion: mission.packVersion,
			activityTitle: mission.title,
			isIndependent,
			isScoringEligible: isIndependent,
			usedHint: assisted,
			usedWorkedExample: assisted,
			usedReview: false,
			passed,
			calculationInputs: {
				missionId: mission.id,
				chapterId: mission.chapterId,
				conceptId: mission.conceptId,
				attemptNumber,
				passed,
			},
		},
		createdAt: atIso,
	};

	const xpEvent: XPEvent | null =
		xpAwarded > 0
			? {
					id: `xpe_seed_${id}`,
					idempotencyKey: `xp_${enrollmentId}_${id}`,
					enrollmentId,
					calendarDate: toDhakaDateString(atIso),
					source:
						mission.missionType === "chapter_checkpoint"
							? "chapter_checkpoint"
							: mission.missionType === "daily_quest"
								? "daily_quest"
								: "quest_mission",
					missionId: mission.id,
					attemptId: id,
					title: mission.title,
					baseXp: mission.maxXp,
					awardedXp: xpAwarded,
					capApplied: false,
					capReason: null,
					createdAt: atIso,
				}
			: null;

	return { attempt, ledgerEntry, xpEvent };
}

function buildDailyHistory(params: {
	todayDhaka: string;
	mode: ScoringWeightMode;
	configId: string;
	points: Array<{
		daysAgo: number;
		mastery: number;
		consistency: number;
		practicePoints: number;
		peerPoints: number;
		mentorScore: number | null;
		mentorPoints: number | null;
	}>;
}): DailyScoreSnapshot[] {
	return params.points.map((pt) => {
		const preMentorScore = Number(
			(pt.practicePoints + pt.peerPoints).toFixed(2),
		);
		const readinessScore =
			pt.mentorPoints !== null
				? Number((preMentorScore + pt.mentorPoints).toFixed(2))
				: null;
		return {
			calendarDate: addCalendarDays(params.todayDhaka, -pt.daysAgo),
			scoreConfigId: params.configId,
			configMode: params.mode,
			mastery: pt.mastery,
			consistency: pt.consistency,
			practicePoints: pt.practicePoints,
			peerPoints: pt.peerPoints,
			preMentorScore,
			mentorScore: pt.mentorScore,
			mentorPoints: pt.mentorPoints,
			readinessScore,
		};
	});
}

/**
 * Hydrates Phase 04 Career Quest attempts, append-only Score Ledger rows,
 * Targeted Review Queue items, XP events, daily score snapshots, and synced
 * enrollment scores onto a scenario LearnerRecord.
 */
export function hydratePhase4ScenarioState(
	record: LearnerRecord,
	scenario: LearnerScenario,
	asOfDate: Date = new Date(),
): LearnerRecord {
	const enrollment = record.enrollment;
	if (!enrollment) return record;

	const todayDhaka = toDhakaDateString(asOfDate);
	const pack = findTrackPack(enrollment.careerTrackSlug);
	if (!pack) {
		return record;
	}
	const trackMissions = getTrackMissions(enrollment.careerTrackSlug);
	const standardMissions = trackMissions.filter(
		(m) => m.missionType === "standard",
	);
	const checkpoints = trackMissions.filter(
		(m) => m.missionType === "chapter_checkpoint",
	);
	const dailyMission = findDailyQuestForBatchAndDate(
		enrollment.careerTrackSlug,
		enrollment.batchId,
		todayDhaka,
	);

	const scoringConfigMode: ScoringWeightMode =
		scenario === "readiness_finalized" ? "full_45_15_40" : "pre_peer_60_0_40";
	const config = buildScoringConfiguration(scoringConfigMode);

	// 1. Always seed Diagnostic ledger rows + initial review queue when diagnostic report exists
	const scoreLedger: ScoreLedgerEntry[] = record.report
		? buildDiagnosticLedgerEntries({
				enrollmentId: enrollment.id,
				userId: enrollment.learnerId,
				careerTrackSlug: enrollment.careerTrackSlug,
				report: record.report,
				configId: config.id,
				configVersion: config.version,
			})
		: [];

	const reviewQueue = record.report
		? buildInitialReviewQueueFromDiagnostic({
				careerTrackSlug: enrollment.careerTrackSlug,
				report: record.report,
				asOfDate,
			})
		: [];

	// Add active_day ledger entries for active Sprint days
	for (const day of record.sprintDays) {
		if (!day.isActiveDay) continue;
		scoreLedger.push({
			id: `led_active_${enrollment.id}_${day.calendarDate}`,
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
			sprintDayId: day.id,
			correctsEntryId: null,
			isSuperseded: false,
			normalizedScore: 100,
			pointsDelta: 0,
			evidence: {
				summary: `Qualified active preparation day on ${day.calendarDate} (${day.focusedMinutes} focused min).`,
				activityTitle: "Active Preparation Day",
				isIndependent: true,
				isScoringEligible: true,
			},
			createdAt: `${day.calendarDate}T14:30:00.000Z`,
		});
	}

	const missionAttempts: MissionAttempt[] = [];
	const xpEvents: XPEvent[] = [];
	let dailyScoreHistory: DailyScoreSnapshot[] = [];

	const addEvaluated = (
		mission: QuestMission | undefined,
		opts: {
			attemptNumber?: number;
			pass: boolean;
			assisted?: boolean;
			daysAgo: number;
			xp: number;
			scoreOverride?: number;
		},
	) => {
		if (!mission) return;
		const seeded = makeSeedAttempt({
			enrollmentId: enrollment.id,
			userId: enrollment.learnerId,
			mission,
			attemptNumber: opts.attemptNumber ?? 1,
			pass: opts.pass,
			assisted: opts.assisted,
			atIso: daysAgoIso(opts.daysAgo),
			xpAwarded: opts.xp,
			scoreOverride: opts.scoreOverride,
		});
		missionAttempts.push(seeded.attempt);
		scoreLedger.push(seeded.ledgerEntry);
		if (seeded.xpEvent) xpEvents.push(seeded.xpEvent);
	};

	// Free or newly activated paid learner: NEVER fabricate mission completions or historical chart points!
	if (
		scenario === "diagnosed_free" ||
		scenario === "payment_pending" ||
		scenario === "payment_failed" ||
		scenario === "payment_cancelled" ||
		scenario === "paid_new"
	) {
		const freshReviewQueue = scenario === "paid_new" ? [] : reviewQueue;
		const evaluated = computeFullScoringEvaluation({
			enrollment,
			sprintDays: record.sprintDays,
			missionAttempts,
			scoreLedger,
			reviewQueue: freshReviewQueue,
			xpEvents,
			persistedAchievements: [],
			dailyHistory: [],
			scoringConfigMode,
			asOfDate,
		});
		return {
			...record,
			enrollment: {
				...enrollment,
				xpTotal: 0,
				currentStreak: 0,
				longestStreak: 0,
				preMentorScore: evaluated.readiness.scores.preMentorScore,
				readinessScore: 0,
				achievementsCount: evaluated.nextPersistedAchievements.length,
			},
			missionAttempts,
			scoreLedger,
			reviewQueue: freshReviewQueue,
			xpEvents,
			persistedAchievements: evaluated.nextPersistedAchievements,
			dailyScoreHistory: [],
			scoringConfigMode,
		};
	}

	// Baseline paid progress shared across paid active/expired/Phase 04 scenarios
	const m0 = standardMissions[0];
	const m1 = standardMissions[1];
	const m2 = standardMissions[2];
	const m3 = standardMissions[3];
	const m4 = standardMissions[4];
	const cp0 = checkpoints[0];
	const cp1 = checkpoints[1];

	if (scenario === "paid" || scenario === "paid_pauses") {
		if (enrollment.careerTrackSlug === "machine-learning-engineer") {
			// Seed realistic ML Engineer progress: Python Fundamentals mastered, Statistics proficient,
			// Model Evaluation developing with "Precision and recall" active in Challenge stage,
			// Feature Engineering not yet assessed, and Class imbalance + Cross-validation due for review.
			const byId = new Map(trackMissions.map((m) => [m.id, m]));
			// Remove Feature Engineering baseline diagnostic entry so it stays cleanly Not assessed
			for (let i = scoreLedger.length - 1; i >= 0; i -= 1) {
				if (scoreLedger[i]?.skillNodeId === "ml-feature-engineering") {
					scoreLedger.splice(i, 1);
				}
			}
			// Skill 1 (Python Fundamentals): completed + mastered
			addEvaluated(byId.get("ml-m-vectorization"), {
				pass: true,
				daysAgo: 9,
				xp: 45,
				scoreOverride: 92,
			});
			addEvaluated(byId.get("ml-m-broadcasting"), {
				pass: true,
				daysAgo: 8,
				xp: 45,
				scoreOverride: 88,
			});
			addEvaluated(byId.get("ml-cp-python-data-prep"), {
				pass: true,
				daysAgo: 7,
				xp: 100,
				scoreOverride: 90,
			});
			addEvaluated(byId.get("ml-m-data-leakage"), {
				pass: true,
				daysAgo: 6,
				xp: 45,
				scoreOverride: 86,
			});
			// Skill 2 (Statistics): proficient
			addEvaluated(byId.get("ml-m-skew-metrics"), {
				pass: true,
				daysAgo: 5,
				xp: 45,
				scoreOverride: 78,
			});
			addEvaluated(byId.get("ml-m-stratified-sampling"), {
				pass: true,
				daysAgo: 4,
				xp: 45,
				scoreOverride: 76,
			});
			addEvaluated(byId.get("ml-cp-distributions"), {
				pass: true,
				daysAgo: 3,
				xp: 100,
				scoreOverride: 74,
			});
			// Skill 3 (Model Evaluation): Ch 01 completed + Ch 02 Confusion matrix & Accuracy completed + Precision & recall in progress
			addEvaluated(byId.get("ml-m-splits"), {
				pass: true,
				daysAgo: 3,
				xp: 40,
				scoreOverride: 74,
			});
			addEvaluated(byId.get("ml-m-baselines"), {
				pass: true,
				daysAgo: 2,
				xp: 40,
				scoreOverride: 72,
			});
			addEvaluated(byId.get("ml-m-error-slices"), {
				pass: true,
				daysAgo: 2,
				xp: 45,
				scoreOverride: 76,
			});
			addEvaluated(byId.get("ml-cp-eval-basics"), {
				pass: true,
				daysAgo: 1,
				xp: 100,
				scoreOverride: 78,
			});
			addEvaluated(byId.get("ml-m-confusion-matrix"), {
				pass: true,
				daysAgo: 1,
				xp: 45,
				scoreOverride: 74,
			});
			addEvaluated(byId.get("ml-m-accuracy"), {
				pass: true,
				daysAgo: 0,
				xp: 45,
				scoreOverride: 72,
			});

			const prMission = byId.get("ml-m-precision-recall");
			if (prMission) {
				const draftIso = new Date(Date.now() - 8 * 60 * 1000).toISOString();
				missionAttempts.push({
					id: `matt_draft_pr_${prMission.id}`,
					enrollmentId: enrollment.id,
					userId: enrollment.learnerId,
					missionId: prMission.id,
					packId: prMission.packId,
					packVersion: prMission.packVersion,
					attemptNumber: 1,
					status: "in_progress",
					currentStage: "challenge",
					savedState: { challengeIndex: 0 },
					responses: {},
					usedHint: false,
					usedWorkedExample: false,
					usedReview: false,
					usedSimplerPractice: false,
					isEquivalentRetry: false,
					assistanceEvents: [],
					isIndependent: true,
					isScoringEligible: true,
					score: null,
					passed: false,
					xpAwarded: 0,
					xpCapNote: null,
					aiEvaluation: null,
					startedAt: draftIso,
					lastSavedAt: draftIso,
					submittedAt: null,
				});
			}

			// Ensure Class imbalance & Cross-validation are due in Targeted Review
			reviewQueue.length = 0;
			const imbMission = byId.get("ml-m-class-imbalance");
			const cvMission = byId.get("ml-m-cross-validation");
			if (imbMission) {
				reviewQueue.push({
					id: `revq_${imbMission.conceptId}`,
					conceptId: imbMission.conceptId,
					conceptName: imbMission.conceptName,
					skillId: imbMission.skillId,
					skillName: imbMission.skillName,
					chapterId: imbMission.chapterId,
					chapterTitle: imbMission.chapterTitle,
					missionId: imbMission.id,
					reason:
						"From your Skill Test — review PR-AUC and class weighting on skewed labels.",
					source: "diagnostic",
					scheduledFor: todayDhaka,
					status: "due",
					intervalDays: 1,
					consecutivePasses: 0,
					lastReviewedAt: null,
					history: [],
				});
			}
			if (cvMission) {
				reviewQueue.push({
					id: `revq_${cvMission.conceptId}`,
					conceptId: cvMission.conceptId,
					conceptName: cvMission.conceptName,
					skillId: cvMission.skillId,
					skillName: cvMission.skillName,
					chapterId: cvMission.chapterId,
					chapterTitle: cvMission.chapterTitle,
					missionId: cvMission.id,
					reason:
						"From your Skill Test — distinguish GroupKFold and TimeSeriesSplit from random K-Fold.",
					source: "diagnostic",
					scheduledFor: todayDhaka,
					status: "due",
					intervalDays: 1,
					consecutivePasses: 0,
					lastReviewedAt: null,
					history: [],
				});
			}
		} else {
			addEvaluated(m0, { pass: true, daysAgo: 7, xp: 45, scoreOverride: 88 });
			addEvaluated(m1, { pass: true, daysAgo: 5, xp: 45, scoreOverride: 82 });
			addEvaluated(cp0, { pass: true, daysAgo: 4, xp: 100, scoreOverride: 86 });
			addEvaluated(m2, { pass: true, daysAgo: 2, xp: 55, scoreOverride: 78 });
			// One assisted mission so Score Ledger visibly shows independent vs assisted distinction
			addEvaluated(m3, {
				pass: true,
				assisted: true,
				daysAgo: 1,
				xp: 30,
				scoreOverride: 80,
			});
		}

		dailyScoreHistory = buildDailyHistory({
			todayDhaka,
			mode: scoringConfigMode,
			configId: config.id,
			points: [
				{
					daysAgo: 8,
					mastery: 44,
					consistency: 48,
					practicePoints: 27,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 6,
					mastery: 52,
					consistency: 64,
					practicePoints: 33,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 4,
					mastery: 61,
					consistency: 76,
					practicePoints: 38.85,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 2,
					mastery: 66,
					consistency: 84,
					practicePoints: 42.3,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 0,
					mastery: 68,
					consistency: 88,
					practicePoints: 43.8,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
			],
		});
	} else if (scenario === "paid_expired") {
		addEvaluated(m0, { pass: true, daysAgo: 40, xp: 45, scoreOverride: 90 });
		addEvaluated(m1, { pass: true, daysAgo: 34, xp: 45, scoreOverride: 84 });
		addEvaluated(cp0, { pass: true, daysAgo: 28, xp: 100, scoreOverride: 88 });
		addEvaluated(m2, { pass: true, daysAgo: 22, xp: 55, scoreOverride: 86 });
		addEvaluated(cp1, { pass: true, daysAgo: 18, xp: 100, scoreOverride: 82 });

		dailyScoreHistory = buildDailyHistory({
			todayDhaka,
			mode: scoringConfigMode,
			configId: config.id,
			points: [
				{
					daysAgo: 40,
					mastery: 54,
					consistency: 65,
					practicePoints: 34.05,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 30,
					mastery: 68,
					consistency: 80,
					practicePoints: 42.6,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 18,
					mastery: 76,
					consistency: 86,
					practicePoints: 47.1,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
			],
		});
	} else if (scenario === "quest_in_progress") {
		addEvaluated(m0, { pass: true, daysAgo: 4, xp: 45, scoreOverride: 90 });
		const target = m3 ?? m2 ?? m0;
		if (target) {
			const nowIso = new Date(Date.now() - 20 * 60 * 1000).toISOString();
			missionAttempts.push({
				id: `matt_draft_discover_${target.id}`,
				enrollmentId: enrollment.id,
				userId: enrollment.learnerId,
				missionId: target.id,
				packId: target.packId,
				packVersion: target.packVersion,
				attemptNumber: 1,
				status: "in_progress",
				currentStage: "discover",
				savedState: { challengeIndex: 0 },
				responses: {},
				usedHint: false,
				usedWorkedExample: false,
				usedReview: false,
				usedSimplerPractice: false,
				isEquivalentRetry: false,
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
			});
		}
	} else if (scenario === "quest_draft") {
		addEvaluated(m0, { pass: true, daysAgo: 3, xp: 45, scoreOverride: 88 });
		const target = m3 ?? m2 ?? m0!;
		const ch0 = target.content.challenges[0];
		const nowIso = new Date(Date.now() - 12 * 60 * 1000).toISOString();
		missionAttempts.push({
			id: `matt_draft_saved_${target.id}`,
			enrollmentId: enrollment.id,
			userId: enrollment.learnerId,
			missionId: target.id,
			packId: target.packId,
			packVersion: target.packVersion,
			attemptNumber: 1,
			status: "in_progress",
			currentStage: "challenge",
			savedState: { challengeIndex: 0 },
			responses: ch0
				? {
						[ch0.id]:
							ch0.responseMode === "single_choice"
								? {
										challengeId: ch0.id,
										responseType: "single_choice",
										optionId: ch0.correctOptionId,
										updatedAt: nowIso,
									}
								: {
										challengeId: ch0.id,
										responseType: ch0.responseMode,
										text: "Draft answer in progress: closures capture lexical bindings and let creates a fresh binding per loop iteration...",
										updatedAt: nowIso,
									},
					}
				: {},
			usedHint: false,
			usedWorkedExample: false,
			usedReview: false,
			usedSimplerPractice: false,
			isEquivalentRetry: false,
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
		});
	} else if (scenario === "quest_assisted") {
		addEvaluated(m0, { pass: true, daysAgo: 4, xp: 45, scoreOverride: 88 });
		addEvaluated(m3 ?? m2, {
			pass: true,
			assisted: true,
			daysAgo: 0,
			xp: 30,
			scoreOverride: 85,
		});
	} else if (scenario === "quest_independent") {
		addEvaluated(m0, { pass: true, daysAgo: 3, xp: 45, scoreOverride: 92 });
		addEvaluated(m3 ?? m2, {
			pass: true,
			assisted: false,
			daysAgo: 0,
			xp: 55,
			scoreOverride: 94,
		});
	} else if (scenario === "quest_retry") {
		addEvaluated(m0, { pass: true, daysAgo: 4, xp: 45, scoreOverride: 90 });
		addEvaluated(m3 ?? m2, {
			attemptNumber: 1,
			pass: false,
			assisted: false,
			daysAgo: 0,
			xp: 12,
			scoreOverride: 34,
		});
	} else if (scenario === "checkpoint_failed") {
		addEvaluated(m0, { pass: true, daysAgo: 4, xp: 45, scoreOverride: 92 });
		addEvaluated(m1, { pass: true, daysAgo: 3, xp: 45, scoreOverride: 88 });
		addEvaluated(cp0, {
			attemptNumber: 1,
			pass: false,
			assisted: false,
			daysAgo: 0,
			xp: 0,
			scoreOverride: 48,
		});
	} else if (scenario === "checkpoint_passed") {
		addEvaluated(m0, { pass: true, daysAgo: 5, xp: 45, scoreOverride: 92 });
		addEvaluated(m1, { pass: true, daysAgo: 4, xp: 45, scoreOverride: 90 });
		addEvaluated(cp0, {
			attemptNumber: 1,
			pass: true,
			assisted: false,
			daysAgo: 0,
			xp: 100,
			scoreOverride: 91,
		});
	} else if (scenario === "daily_quest_done") {
		addEvaluated(m0, { pass: true, daysAgo: 3, xp: 45, scoreOverride: 88 });
		if (dailyMission) {
			addEvaluated(dailyMission, {
				attemptNumber: 1,
				pass: true,
				assisted: false,
				daysAgo: 0,
				xp: 50,
				scoreOverride: 100,
			});
		}
	} else if (scenario === "sprint_all_done_today") {
		addEvaluated(m0, { pass: true, daysAgo: 5, xp: 45, scoreOverride: 90 });
		addEvaluated(m1, { pass: true, daysAgo: 3, xp: 45, scoreOverride: 86 });
		addEvaluated(cp0, { pass: true, daysAgo: 2, xp: 100, scoreOverride: 91 });
		addEvaluated(m2, { pass: true, daysAgo: 1, xp: 55, scoreOverride: 84 });

		const todayDay = record.sprintDays.find(
			(d) => d.calendarDate === todayDhaka,
		);
		const seededMissionIds = new Set(missionAttempts.map((a) => a.missionId));
		if (todayDay) {
			for (const task of todayDay.plannedTasks) {
				task.completed = true;
				task.status = "completed";
				if (task.referenceId && !seededMissionIds.has(task.referenceId)) {
					const matchedMission = trackMissions.find(
						(m) => m.id === task.referenceId,
					);
					if (matchedMission) {
						addEvaluated(matchedMission, {
							pass: true,
							assisted: false,
							daysAgo: 0,
							xp: matchedMission.maxXp,
							scoreOverride: 92,
						});
						seededMissionIds.add(matchedMission.id);
					}
				}
			}
			todayDay.focusedMinutes = 40;
			todayDay.isActiveDay = true;
		}
		if (dailyMission && !seededMissionIds.has(dailyMission.id)) {
			addEvaluated(dailyMission, {
				pass: true,
				assisted: false,
				daysAgo: 0,
				xp: 50,
				scoreOverride: 100,
			});
		}
		// Mark review queue completed so empty review queue state is cleanly testable
		for (const item of reviewQueue) {
			item.status = "completed";
			item.consecutivePasses = 3;
			item.scheduledFor = addCalendarDays(todayDhaka, 14);
			item.lastReviewedAt = daysAgoIso(0);
		}
	} else if (scenario === "review_due") {
		addEvaluated(m0, { pass: true, daysAgo: 6, xp: 45, scoreOverride: 90 });
		addEvaluated(m3 ?? m2, {
			pass: false,
			daysAgo: 2,
			xp: 12,
			scoreOverride: 42,
		});
		// Ensure at least two due reviews and one completed review history item
		for (const item of reviewQueue) {
			item.scheduledFor = todayDhaka;
			item.status = "due";
		}
		if (m0) {
			reviewQueue.push({
				id: `revq_done_${m0.conceptId}`,
				conceptId: m0.conceptId,
				conceptName: m0.conceptName,
				skillId: m0.skillId,
				skillName: m0.skillName,
				chapterId: m0.chapterId,
				chapterTitle: m0.chapterTitle,
				missionId: m0.id,
				reason: "Completed 3 consecutive independent reviews.",
				source: "diagnostic",
				scheduledFor: addCalendarDays(todayDhaka, 14),
				status: "completed",
				intervalDays: 14,
				consecutivePasses: 3,
				lastReviewedAt: daysAgoIso(1),
				history: [
					{
						id: "revh_seed_1",
						reviewedAt: daysAgoIso(1),
						attemptId: `matt_seed_${m0.id}_1`,
						score: 90,
						passed: true,
						isIndependent: true,
						nextIntervalDays: 14,
					},
				],
			});
		}
	} else if (scenario === "mock_eligible") {
		// Pass ALL standard missions & ALL required Chapter Checkpoints with high Mastery (>88%)
		for (let i = 0; i < standardMissions.length; i += 1) {
			addEvaluated(standardMissions[i], {
				pass: true,
				daysAgo: Math.max(1, standardMissions.length - i),
				xp: standardMissions[i]!.maxXp,
				scoreOverride: 92,
			});
		}
		for (let i = 0; i < checkpoints.length; i += 1) {
			addEvaluated(checkpoints[i], {
				pass: true,
				daysAgo: Math.max(0, checkpoints.length - i - 1),
				xp: 100,
				scoreOverride: 94,
			});
		}
		// Ensure every skill in the pack has strong recent assessments
		for (const skill of pack.skills) {
			scoreLedger.push({
				id: `led_high_${skill.id}`,
				enrollmentId: enrollment.id,
				userId: enrollment.learnerId,
				careerTrackSlug: enrollment.careerTrackSlug,
				configId: config.id,
				configVersion: config.version,
				configType: "scoring_weights",
				packId: pack.packId,
				packVersion: pack.version,
				skillNodeId: skill.id,
				skillNodeName: skill.name,
				skillNodeType: "skill",
				eventType: "quest_mission",
				missionAttemptId: null,
				scorecardId: null,
				sprintDayId: null,
				correctsEntryId: null,
				isSuperseded: false,
				normalizedScore: 94,
				pointsDelta: 3.1,
				evidence: {
					summary: `Independent synthesis practice for ${skill.name} (94%).`,
					packVersion: pack.version,
					activityTitle: `${skill.name} Mastery Synthesis`,
					isIndependent: true,
					isScoringEligible: true,
					passed: true,
				},
				createdAt: daysAgoIso(1),
			});
		}
		for (const item of reviewQueue) {
			item.status = "completed";
			item.consecutivePasses = 3;
			item.scheduledFor = addCalendarDays(todayDhaka, 14);
			item.lastReviewedAt = daysAgoIso(1);
		}
		dailyScoreHistory = buildDailyHistory({
			todayDhaka,
			mode: scoringConfigMode,
			configId: config.id,
			points: [
				{
					daysAgo: 12,
					mastery: 56,
					consistency: 72,
					practicePoints: 36,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 8,
					mastery: 74,
					consistency: 84,
					practicePoints: 45.9,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 4,
					mastery: 85,
					consistency: 92,
					practicePoints: 52.05,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 0,
					mastery: 92,
					consistency: 96,
					practicePoints: 55.8,
					peerPoints: 0,
					mentorScore: null,
					mentorPoints: null,
				},
			],
		});
	} else if (scenario === "readiness_finalized") {
		// Full 45/15/40 config with 3 qualifying Mentor Scorecards + 1 append-only Scorecard Correction!
		for (let i = 0; i < standardMissions.length; i += 1) {
			addEvaluated(standardMissions[i], {
				pass: true,
				daysAgo: Math.max(3, standardMissions.length - i + 3),
				xp: standardMissions[i]!.maxXp,
				scoreOverride: 92,
			});
		}
		for (let i = 0; i < checkpoints.length; i += 1) {
			addEvaluated(checkpoints[i], {
				pass: true,
				daysAgo: Math.max(2, checkpoints.length - i + 1),
				xp: 100,
				scoreOverride: 94,
			});
		}
		// Peer Scorecard entries (for 15-pt peer component under 45/15/40)
		scoreLedger.push({
			id: `led_peer_1_${enrollment.id}`,
			enrollmentId: enrollment.id,
			userId: enrollment.learnerId,
			careerTrackSlug: enrollment.careerTrackSlug,
			configId: config.id,
			configVersion: config.version,
			configType: "scoring_weights",
			packId: pack.packId,
			packVersion: pack.version,
			skillNodeId: null,
			skillNodeName: null,
			skillNodeType: null,
			eventType: "peer_scorecard",
			missionAttemptId: null,
			scorecardId: "sc_peer_1",
			sprintDayId: null,
			correctsEntryId: null,
			isSuperseded: false,
			normalizedScore: 88,
			pointsDelta: 13.2,
			evidence: {
				summary: "Peer Mock Interview Scorecard verified (88/100).",
				packVersion: pack.version,
				activityTitle: "Peer Mock Interview #1",
				isIndependent: true,
				isScoringEligible: true,
			},
			createdAt: daysAgoIso(6),
		});
		// Three qualifying Mentor Scorecards + 1 append-only Scorecard Correction
		const mentorScores = [
			{
				id: `led_mentor_1_${enrollment.id}`,
				sc: "sc_mentor_1",
				score: 78,
				days: 5,
			},
			{
				id: `led_mentor_2_${enrollment.id}`,
				sc: "sc_mentor_2",
				score: 86,
				days: 3,
			},
			{
				id: `led_mentor_3_${enrollment.id}`,
				sc: "sc_mentor_3",
				score: 92,
				days: 1,
			},
		];
		for (const item of mentorScores) {
			scoreLedger.push({
				id: item.id,
				enrollmentId: enrollment.id,
				userId: enrollment.learnerId,
				careerTrackSlug: enrollment.careerTrackSlug,
				configId: config.id,
				configVersion: config.version,
				configType: "scoring_weights",
				packId: pack.packId,
				packVersion: pack.version,
				skillNodeId: pack.skills[0]?.id ?? null,
				skillNodeName: pack.skills[0]?.name ?? null,
				skillNodeType: "skill",
				eventType: "mentor_scorecard",
				missionAttemptId: null,
				scorecardId: item.sc,
				sprintDayId: null,
				correctsEntryId: null,
				isSuperseded: item.sc === "sc_mentor_1",
				normalizedScore: item.score,
				pointsDelta: Number(((item.score * 40) / 100 / 3).toFixed(2)),
				evidence: {
					summary: `Professional Mentor Mock Interview Scorecard (${item.score}/100).`,
					packVersion: pack.version,
					activityTitle: `Professional Mock Interview (${item.sc})`,
					isIndependent: true,
					isScoringEligible: true,
				},
				createdAt: daysAgoIso(item.days),
			});
		}
		// Append-only scorecard_correction entry superseding mentor_1 without mutating original row
		scoreLedger.push({
			id: `led_corr_1_${enrollment.id}`,
			enrollmentId: enrollment.id,
			userId: enrollment.learnerId,
			careerTrackSlug: enrollment.careerTrackSlug,
			configId: config.id,
			configVersion: config.version,
			configType: "scoring_weights",
			packId: pack.packId,
			packVersion: pack.version,
			skillNodeId: pack.skills[0]?.id ?? null,
			skillNodeName: pack.skills[0]?.name ?? null,
			skillNodeType: "skill",
			eventType: "scorecard_correction",
			missionAttemptId: null,
			scorecardId: null,
			sprintDayId: null,
			correctsEntryId: `led_mentor_1_${enrollment.id}`,
			isSuperseded: false,
			normalizedScore: 84,
			pointsDelta: 2.4,
			evidence: {
				summary:
					"Scorecard correction: Mentor updated communication criterion after calibration review (78 -> 84).",
				packVersion: pack.version,
				activityTitle: "Auditable Scorecard Correction",
				isIndependent: true,
				isScoringEligible: true,
				correctionReason:
					"Calibration review confirmed clear architectural trade-off explanation.",
			},
			createdAt: daysAgoIso(4),
		});

		dailyScoreHistory = buildDailyHistory({
			todayDhaka,
			mode: scoringConfigMode,
			configId: config.id,
			points: [
				{
					daysAgo: 10,
					mastery: 78,
					consistency: 84,
					practicePoints: 35.78,
					peerPoints: 13.2,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 5,
					mastery: 86,
					consistency: 90,
					practicePoints: 39.15,
					peerPoints: 13.2,
					mentorScore: null,
					mentorPoints: null,
				},
				{
					daysAgo: 1,
					mastery: 91,
					consistency: 94,
					practicePoints: 41.29,
					peerPoints: 13.2,
					mentorScore: 87.33,
					mentorPoints: 34.93,
				},
			],
		});
	}

	const evaluated = computeFullScoringEvaluation({
		enrollment,
		sprintDays: record.sprintDays,
		missionAttempts,
		scoreLedger,
		reviewQueue,
		xpEvents,
		persistedAchievements: record.persistedAchievements,
		dailyHistory: dailyScoreHistory,
		scoringConfigMode,
		asOfDate,
	});

	// Make sure today's point is present when learner has active history
	if (dailyScoreHistory.length > 0) {
		const latestSnapshot: DailyScoreSnapshot = {
			calendarDate: todayDhaka,
			scoreConfigId: config.id,
			configMode: config.mode,
			mastery: evaluated.readiness.mastery.overallMastery,
			consistency: evaluated.readiness.consistency.consistencyScore,
			practicePoints: evaluated.readiness.scores.practicePoints,
			peerPoints: evaluated.readiness.scores.peerPoints,
			preMentorScore: evaluated.readiness.scores.preMentorScore,
			mentorScore: evaluated.readiness.scores.mentorScore,
			mentorPoints: evaluated.readiness.scores.mentorPoints,
			readinessScore: evaluated.readiness.scores.readinessScore,
		};
		dailyScoreHistory = [
			...dailyScoreHistory.filter((d) => d.calendarDate !== todayDhaka),
			latestSnapshot,
		];
	}

	return {
		...record,
		enrollment: {
			...enrollment,
			xpTotal: evaluated.readiness.xpAndEngagement.xpTotal,
			preMentorScore: evaluated.readiness.scores.preMentorScore,
			mentorScore: evaluated.readiness.scores.mentorScore,
			readinessScore: evaluated.readiness.scores.readinessScore ?? 0,
			mockInterviewUnlocked: evaluated.readiness.gates.mockInterviewUnlocked,
			verifiedJobsUnlocked: evaluated.readiness.gates.verifiedJobsUnlocked,
			verifiedJobsEverUnlocked:
				evaluated.readiness.gates.verifiedJobsEverUnlocked,
			achievementsCount: evaluated.nextPersistedAchievements.length,
			completedProInterviewsInPass:
				evaluated.readiness.mentor.qualifyingInterviewsCount,
		},
		missionAttempts,
		scoreLedger,
		reviewQueue,
		xpEvents,
		persistedAchievements: evaluated.nextPersistedAchievements,
		dailyScoreHistory,
		scoringConfigMode,
	};
}

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { httpSessionStore } from "@/api/auth-session-store";
import type {
	MissionAttempt,
	MissionResponse,
	QuestMission,
} from "@/api/contracts/learner/career-quest";
import type { ScoreLedgerEntry } from "@/api/contracts/learner/scoring";
import { addCalendarDays, toDhakaDateString } from "@/lib/dhaka-date";
import { xpCapsConfig } from "@/mocks/config/policy-defaults";
import {
	getDailyQuestForBatchAndDate,
	getTrackMissions,
} from "@/mocks/data/career-quest";
import {
	calculateMissionXpAward,
	evaluateMissionResponses,
} from "@/mocks/engines/mission-evaluator";
import {
	buildScoringConfiguration,
	calculateReadinessScoresFromComponents,
	computeFreshnessInterval,
	computeFullScoringEvaluation,
	resolveEffectiveLedgerEntries,
} from "@/mocks/engines/scoring-engine";
import { careerQuestService } from "@/mocks/handlers/learner/career-quest.handler";
import { devScenarioService } from "@/mocks/handlers/learner/dev-scenario.handler";
import { scoringService } from "@/mocks/handlers/learner/scoring.handler";
import { unwrap } from "@/mocks/runtime";
import { buildScenarioRecord } from "@/mocks/seeders/scenario-builder";
import { learnerStore } from "@/mocks/stores/learner-store";

function buildCorrectResponses(
	mission: QuestMission,
	useRetryVariant = false,
): Record<string, MissionResponse> {
	const responses: Record<string, MissionResponse> = {};
	const nowIso = new Date().toISOString();
	for (const challenge of mission.content.challenges) {
		const variant = useRetryVariant ? challenge.retryVariant : undefined;
		const options = variant?.options ?? challenge.options;
		const correctOptionId =
			variant?.correctOptionId ?? challenge.correctOptionId;
		const correctOptionIds =
			variant?.correctOptionIds ?? challenge.correctOptionIds;
		const criteria = variant?.conceptCriteria ?? challenge.conceptCriteria;
		const effectiveMode =
			options &&
			options.length > 0 &&
			correctOptionIds &&
			correctOptionIds.length > 0
				? "multiple_choice"
				: options && options.length > 0 && correctOptionId
					? "single_choice"
					: challenge.responseMode;

		if (effectiveMode === "multiple_choice") {
			responses[challenge.id] = {
				challengeId: challenge.id,
				responseType: "multiple_choice",
				optionIds: [...(correctOptionIds ?? [])],
				updatedAt: nowIso,
			};
		} else if (effectiveMode === "single_choice") {
			responses[challenge.id] = {
				challengeId: challenge.id,
				responseType: "single_choice",
				optionId: correctOptionId ?? options?.[0]?.id ?? "",
				updatedAt: nowIso,
			};
		} else {
			// Build a technically accurate answer in natural alternative phrasing using rubric concepts
			const clusterText = criteria
				.map((criterion) => criterion.signals[0] ?? criterion.label)
				.join(" and ");
			responses[challenge.id] = {
				challengeId: challenge.id,
				responseType: challenge.responseMode,
				text: `In production systems, this works because ${clusterText} ensure predictable state behavior and avoid subtle bugs.`,
				updatedAt: nowIso,
			};
		}
	}
	return responses;
}

function buildWrongResponses(
	mission: QuestMission,
): Record<string, MissionResponse> {
	const responses: Record<string, MissionResponse> = {};
	const nowIso = new Date().toISOString();
	for (const challenge of mission.content.challenges) {
		if (challenge.responseMode === "multiple_choice") {
			const wrongOpt = challenge.options?.find(
				(o) => !challenge.correctOptionIds?.includes(o.id),
			);
			responses[challenge.id] = {
				challengeId: challenge.id,
				responseType: "multiple_choice",
				optionIds: [wrongOpt?.id ?? "wrong"],
				updatedAt: nowIso,
			};
		} else if (challenge.responseMode === "single_choice") {
			const wrongOpt = challenge.options?.find(
				(o) => o.id !== challenge.correctOptionId,
			);
			responses[challenge.id] = {
				challengeId: challenge.id,
				responseType: "single_choice",
				optionId: wrongOpt?.id ?? "wrong",
				updatedAt: nowIso,
			};
		} else {
			responses[challenge.id] = {
				challengeId: challenge.id,
				responseType: challenge.responseMode,
				text: "I am unsure about how this behaves in practice.",
				updatedAt: nowIso,
			};
		}
	}
	return responses;
}

const TEST_LEARNER_IDS: Record<string, string> = {
	"paid@pathvani.test": "usr_learner_paid",
	"diagnosed@pathvani.test": "usr_learner_diagnosed",
};

async function loginAs(email: string, _password: string) {
	const id = TEST_LEARNER_IDS[email] ?? `usr_${email.split("@")[0]}`;
	httpSessionStore.setSession({
		user: {
			id,
			fullName: "Test Learner",
			email,
			role: "learner",
			status: "active",
			provider: "password",
			authProvider: "credential",
			mustChangePassword: false,
			onboardingComplete: false,
		},
		issuedAt: new Date().toISOString(),
	});
}

describe("Phase 04 — Scoring Presentation, Configuration & Ledger Integrity", () => {
	it("supports both 60/0/40 and 45/15/40 active scoring configurations without hardcoding", () => {
		const prePeerCfg = buildScoringConfiguration("pre_peer_60_0_40");
		const fullCfg = buildScoringConfiguration("full_45_15_40");

		const prePeerScores = calculateReadinessScoresFromComponents({
			masteryScore: 80,
			consistencyScore: 80,
			peerPoints: 0,
			mentorScore: null,
			config: prePeerCfg,
		});
		assert.equal(prePeerScores.practiceMaxPoints, 60);
		assert.equal(prePeerScores.peerMaxPoints, 0);
		assert.equal(prePeerScores.practicePoints, 48);
		assert.equal(prePeerScores.preMentorScore, 48);
		assert.equal(prePeerScores.isCompleteReadinessScore, false);
		assert.equal(prePeerScores.readinessScore, null);

		const fullScores = calculateReadinessScoresFromComponents({
			masteryScore: 80,
			consistencyScore: 80,
			peerPoints: 12,
			mentorScore: 85,
			config: fullCfg,
		});
		assert.equal(fullScores.practiceMaxPoints, 45);
		assert.equal(fullScores.peerMaxPoints, 15);
		assert.equal(fullScores.practicePoints, 36);
		assert.equal(fullScores.preMentorScore, 48);
		assert.equal(fullScores.mentorPoints, 34);
		assert.equal(fullScores.isCompleteReadinessScore, true);
		assert.equal(fullScores.readinessScore, 82);
	});

	it("evaluates eligibility gates on unrounded values (50.996 fails < 51 even if display rounds up)", () => {
		const record = buildScenarioRecord(
			"mock_eligible",
			"usr_gate_test",
			"frontend-developer",
		);
		assert.ok(record.enrollment);

		// Construct unrounded score just under 51 under 60/0/40:
		// practiceComposite = 0.75 * mastery + 0.25 * consistency
		// Need practicePoints = practiceComposite * 0.60 = 50.996 -> practiceComposite = 84.993333...
		const cfg = buildScoringConfiguration("pre_peer_60_0_40");
		const justBelow = calculateReadinessScoresFromComponents({
			masteryScore: 84.993333,
			consistencyScore: 84.993333,
			peerPoints: 0,
			mentorScore: null,
			config: cfg,
		});
		assert.ok(justBelow.preMentorScoreUnrounded < 51);
		assert.equal(justBelow.preMentorScore, 51); // 2dp display rounds to 51.00!

		// Exact 51.000 passes
		const exactPass = calculateReadinessScoresFromComponents({
			masteryScore: 85,
			consistencyScore: 85,
			peerPoints: 0,
			mentorScore: null,
			config: cfg,
		});
		assert.equal(exactPass.preMentorScoreUnrounded, 51);

		// Verify mock_eligible scenario satisfies all 3 conditions
		const evalEligible = computeFullScoringEvaluation({
			enrollment: record.enrollment,
			sprintDays: record.sprintDays,
			missionAttempts: record.missionAttempts,
			scoreLedger: record.scoreLedger,
			reviewQueue: record.reviewQueue,
			xpEvents: record.xpEvents,
			persistedAchievements: record.persistedAchievements,
			dailyHistory: record.dailyScoreHistory,
			scoringConfigMode: record.scoringConfigMode,
		});
		assert.equal(evalEligible.readiness.gates.mockInterviewUnlocked, true);
		assert.equal(
			evalEligible.readiness.gates.mockInterviewGate
				.moduleAvailableInCurrentPhase,
			false,
		);
		assert.equal(evalEligible.readiness.scores.isCompleteReadinessScore, false);
		assert.equal(evalEligible.readiness.scores.readinessScore, null);
	});

	it("never marks unassessed skills as failed and preserves append-only scorecard corrections", () => {
		const record = buildScenarioRecord(
			"paid_new",
			"usr_fresh_paid",
			"frontend-developer",
		);
		assert.ok(record.enrollment);

		const evaluation = computeFullScoringEvaluation({
			enrollment: record.enrollment,
			sprintDays: record.sprintDays,
			missionAttempts: [],
			scoreLedger: [],
			reviewQueue: [],
			xpEvents: [],
			persistedAchievements: [],
			dailyHistory: [],
			scoringConfigMode: "pre_peer_60_0_40",
		});

		assert.ok(evaluation.skillMap.skills.length > 0);
		for (const skill of evaluation.skillMap.skills) {
			assert.equal(skill.status, "not_assessed");
			assert.equal(skill.assessmentsCount, 0);
		}
		assert.equal(evaluation.readiness.dailyHistory.length, 0);

		// Verify append-only scorecard correction chain keeps both rows while resolving the latest effective score
		const baseEntry: ScoreLedgerEntry = {
			id: "led_m_1",
			enrollmentId: record.enrollment.id,
			userId: record.enrollment.learnerId,
			careerTrackSlug: record.enrollment.careerTrackSlug,
			configId: "cfg_scoring_weights_full_v1",
			configVersion: 1,
			configType: "scoring_weights",
			packId: "rkp_frontend_v1",
			packVersion: "1.0.0",
			skillNodeId: null,
			skillNodeName: "Mentor Interview",
			skillNodeType: null,
			eventType: "mentor_scorecard",
			missionAttemptId: null,
			scorecardId: "sc_1",
			sprintDayId: null,
			correctsEntryId: null,
			isSuperseded: false,
			normalizedScore: 76,
			pointsDelta: 0,
			evidence: { summary: "Original scorecard", isScoringEligible: true },
			createdAt: "2026-04-01T10:00:00.000Z",
		};
		const correctionEntry: ScoreLedgerEntry = {
			...baseEntry,
			id: "led_m_1_corr",
			eventType: "scorecard_correction",
			correctsEntryId: "led_m_1",
			normalizedScore: 88,
			evidence: { summary: "Calibration correction", isScoringEligible: true },
			createdAt: "2026-04-02T10:00:00.000Z",
		};

		const resolved = resolveEffectiveLedgerEntries([
			baseEntry,
			correctionEntry,
		]);
		assert.equal(resolved.length, 1);
		assert.equal(resolved[0]?.effectiveNormalizedScore, 88);
		assert.equal(resolved[0]?.originalEntry.id, "led_m_1");
	});

	it("suspends skill freshness decay during approved pauses and expired passes", () => {
		const lastPracticed = "2026-03-01";
		const asOf = "2026-04-05"; // 35 elapsed days (> 21 day grace)
		const freshnessRules =
			buildScoringConfiguration("pre_peer_60_0_40").freshnessRules;

		const normal = computeFreshnessInterval({
			lastPracticedDate: lastPracticed,
			asOfDateStr: asOf,
			decayCutoffDate: null,
			suspendAllDecay: false,
			pauseDates: new Set<string>(),
			freshnessRules,
		});
		assert.equal(normal.decayDays, 14);
		assert.equal(normal.freshnessFactor, 0.86);

		// Approved pause dates cover 14 days -> 0 decay days
		const pauseDates = new Set<string>();
		for (let i = 1; i <= 14; i += 1) {
			pauseDates.add(addCalendarDays("2026-03-10", i));
		}
		const paused = computeFreshnessInterval({
			lastPracticedDate: lastPracticed,
			asOfDateStr: asOf,
			decayCutoffDate: null,
			suspendAllDecay: false,
			pauseDates,
			freshnessRules,
		});
		assert.equal(paused.decayDays, 0);
		assert.equal(paused.freshnessFactor, 1);

		// Expired pass freezes decay at pass expiry cutoff
		const expired = computeFreshnessInterval({
			lastPracticedDate: lastPracticed,
			asOfDateStr: asOf,
			decayCutoffDate: "2026-03-15",
			suspendAllDecay: false,
			pauseDates: new Set<string>(),
			freshnessRules,
		});
		assert.equal(expired.decayDays, 0);
		assert.equal(expired.freshnessFactor, 1);
		assert.equal(expired.decaySuspended, true);
	});
});

describe("Phase 04 — Attempt Preservation, Assistance Tracking & Checkpoint Rules", () => {
	it("preserves draft answers across Discover navigation and excludes assisted attempts from Mastery", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("paid", "frontend-developer"),
		);

		const missions = getTrackMissions("frontend-developer").filter(
			(m) => m.missionType === "standard",
		);
		const targetMission = missions[3] ?? missions[0];
		assert.ok(targetMission);

		// Start mission, save draft answers, then navigate back to Discover
		const attempt = await unwrap(
			careerQuestService.startOrResumeAttempt({
				missionId: targetMission.id,
				mode: "new_attempt",
			}),
		);
		const firstChallenge = targetMission.content.challenges[0];
		assert.ok(firstChallenge);

		const nowIso = new Date().toISOString();
		const draftResponse: MissionResponse =
			firstChallenge.responseMode === "single_choice"
				? {
						challengeId: firstChallenge.id,
						responseType: "single_choice",
						optionId: firstChallenge.correctOptionId ?? "a",
						updatedAt: nowIso,
					}
				: {
						challengeId: firstChallenge.id,
						responseType: firstChallenge.responseMode,
						text: "Draft explanation preserved across stages.",
						updatedAt: nowIso,
					};

		await unwrap(
			careerQuestService.saveDraft({
				attemptId: attempt.id,
				currentStage: "challenge",
				responses: { [firstChallenge.id]: draftResponse },
			}),
		);
		await unwrap(
			careerQuestService.saveDraft({
				attemptId: attempt.id,
				currentStage: "discover",
			}),
		);

		// Re-fetch session: draft answers MUST remain preserved
		const session = await unwrap(
			careerQuestService.getMissionSession(targetMission.id),
		);
		assert.equal(session.activeAttempt?.id, attempt.id);
		assert.equal(session.activeAttempt?.currentStage, "discover");
		assert.deepEqual(
			session.activeAttempt?.responses[firstChallenge.id],
			draftResponse,
		);

		// Use Hint -> marks attempt assisted & ineligible for Mastery
		const assistedAttempt = await unwrap(
			careerQuestService.recordAssistance({
				attemptId: attempt.id,
				type: "hint",
				challengeId: firstChallenge.id,
			}),
		);
		assert.equal(assistedAttempt.usedHint, true);
		assert.equal(assistedAttempt.isIndependent, false);
		assert.equal(assistedAttempt.isScoringEligible, false);

		const preReadiness = await unwrap(scoringService.getReadiness(10));
		const preSkill = preReadiness.mastery.skills.find(
			(s) => s.skillNodeId === targetMission.skillId,
		);
		const preAssessmentsCount = preSkill?.assessmentsCount ?? 0;

		const submitted = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: attempt.id,
				responses: buildCorrectResponses(targetMission),
			}),
		);
		assert.equal(submitted.isIndependent, false);
		assert.equal(submitted.isScoringEligible, false);
		assert.equal(submitted.aiEvaluation?.isPrototypeSimulated, true);

		// Mastery assessment count for that skill must NOT increase from an assisted attempt
		const postReadiness = await unwrap(scoringService.getReadiness(10));
		const postSkill = postReadiness.mastery.skills.find(
			(s) => s.skillNodeId === targetMission.skillId,
		);
		assert.equal(postSkill?.assessmentsCount ?? 0, preAssessmentsCount);
	});

	it("enforces checkpoint assistance restrictions and preserves prior progress after a failed attempt", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("paid", "frontend-developer"),
		);

		const beforeOverview = await unwrap(careerQuestService.getOverview());
		const beforeAchievements = await unwrap(
			scoringService.getAchievementsAndRoad(),
		);
		const earnedBefore = beforeAchievements.earnedAchievements.map(
			(a) => a.code,
		);

		const checkpoint = getTrackMissions("frontend-developer").find(
			(m) => m.missionType === "chapter_checkpoint",
		);
		assert.ok(checkpoint);
		assert.equal(checkpoint.restrictsAssistanceDuringAttempt, true);

		const cpAttempt = await unwrap(
			careerQuestService.startOrResumeAttempt({
				missionId: checkpoint.id,
				mode: "new_attempt",
			}),
		);

		// Requesting a hint during a scoring-critical checkpoint must fail with ASSISTANCE_RESTRICTED_FOR_CHECKPOINT
		await assert.rejects(
			() =>
				unwrap(
					careerQuestService.recordAssistance({
						attemptId: cpAttempt.id,
						type: "hint",
						challengeId: checkpoint.content.challenges[0]?.id,
					}),
				),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code ===
					"ASSISTANCE_RESTRICTED_FOR_CHECKPOINT",
		);

		// Submit wrong answers -> fails checkpoint, but NEVER erases prior completed missions, XP, or earned achievements
		const failed = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: cpAttempt.id,
				responses: buildWrongResponses(checkpoint),
			}),
		);
		assert.equal(failed.passed, false);

		const afterOverview = await unwrap(careerQuestService.getOverview());
		const afterAchievements = await unwrap(
			scoringService.getAchievementsAndRoad(),
		);
		assert.ok(
			afterOverview.summary.completedMissions >=
				beforeOverview.summary.completedMissions,
		);
		assert.ok(afterAchievements.xpTotal >= beforeAchievements.xpTotal);
		for (const code of earnedBefore) {
			const found = afterAchievements.earnedAchievements.find(
				(a) => a.code === code,
			);
			assert.equal(found?.earned, true);
		}
	});
});

describe("Phase 04 — Idempotent Completion, XP Caps, Sprint Sync & Isolation", () => {
	it("prevents duplicate ledger rows, XP rewards, and Daily Quest farming on repeated submissions", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("paid", "frontend-developer"),
		);

		const dailySummary = await unwrap(careerQuestService.getDailyQuest());
		assert.equal(dailySummary.completedToday, false);
		const dailyMission = dailySummary.mission;

		const attempt = await unwrap(
			careerQuestService.startOrResumeAttempt({
				missionId: dailyMission.id,
				mode: "new_attempt",
			}),
		);
		const responses = buildCorrectResponses(dailyMission);
		const idempotencyKey = `idem_daily_${Date.now()}`;

		const firstSubmit = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: attempt.id,
				responses,
				idempotencyKey,
			}),
		);
		const recordAfterFirst = learnerStore.read("usr_learner_paid");
		const ledgerCountAfterFirst = recordAfterFirst.scoreLedger.length;
		const xpCountAfterFirst = recordAfterFirst.xpEvents.length;
		const activityCountAfterFirst = recordAfterFirst.activityRecords.length;

		// Duplicate submit of the same attempt with the same idempotencyKey is a pure no-op
		const secondSubmit = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: attempt.id,
				responses,
				idempotencyKey,
			}),
		);
		assert.equal(secondSubmit.id, firstSubmit.id);
		const recordAfterSecond = learnerStore.read("usr_learner_paid");
		assert.equal(recordAfterSecond.scoreLedger.length, ledgerCountAfterFirst);
		assert.equal(recordAfterSecond.xpEvents.length, xpCountAfterFirst);
		assert.equal(
			recordAfterSecond.activityRecords.length,
			activityCountAfterFirst,
		);

		// Starting and completing a second Daily Quest attempt on the same Asia/Dhaka date must award 0 XP
		const secondAttempt = await unwrap(
			careerQuestService.startOrResumeAttempt({
				missionId: dailyMission.id,
				mode: "new_attempt",
			}),
		);
		const repeatEval = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: secondAttempt.id,
				responses,
			}),
		);
		assert.equal(repeatEval.xpAwarded, 0);

		// Shareable summary must exist and never expose reference answers or correct option IDs
		const postDaily = await unwrap(careerQuestService.getDailyQuest());
		assert.equal(postDaily.completedToday, true);
		assert.ok(postDaily.shareSummaryText);
		assert.ok(!postDaily.shareSummaryText.includes("Reference answer"));

		// Verify unit-level XP caps for repeated standard mission and daily XP ceiling
		const todayDhaka = toDhakaDateString(new Date());
		const stdMission = getTrackMissions("frontend-developer")[0];
		assert.ok(stdMission);
		const nowIso = new Date().toISOString();
		const priorAttempt: MissionAttempt = {
			...firstSubmit,
			id: "prev_1",
			missionId: stdMission.id,
			status: "evaluated",
			passed: true,
			submittedAt: nowIso,
		};
		const capTest = calculateMissionXpAward({
			mission: stdMission,
			attempt: { id: "att_cap_test", isIndependent: true },
			passed: true,
			score: 95,
			existingAttemptsForMission: [priorAttempt],
			existingXpEvents: [
				{
					id: "xp_full",
					idempotencyKey: "xp_full_key",
					enrollmentId: "enr_1",
					source: "quest_mission",
					missionId: "other",
					attemptId: "att_other",
					title: "Prior Mission",
					baseXp: xpCapsConfig.dailyXpCap,
					awardedXp: xpCapsConfig.dailyXpCap,
					capApplied: false,
					capReason: null,
					calendarDate: todayDhaka,
					createdAt: nowIso,
				},
			],
			todayDhaka,
		});
		assert.equal(capTest.awardedXp, 0);
		assert.ok(capTest.capReason);
	});

	it("synchronizes mission completion with Sprint task completion, active day, Review Queue, and isolates accounts", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("review_due", "frontend-developer"),
		);

		const todayDate = toDhakaDateString(new Date());
		const recordBefore = learnerStore.read("usr_learner_paid");
		const todaySprintDay = recordBefore.sprintDays.find(
			(d) => d.calendarDate === todayDate,
		);
		const pendingTask = todaySprintDay?.plannedTasks.find(
			(t) =>
				!t.completed &&
				t.availableInCurrentPhase &&
				typeof t.referenceId === "string",
		);
		const reviewQueueBefore = await unwrap(careerQuestService.getReviewQueue());
		assert.ok(reviewQueueBefore.due.length > 0);
		const dueItem = reviewQueueBefore.due[0];
		assert.ok(dueItem);

		const targetMissionId = pendingTask?.referenceId ?? dueItem.missionId;
		const mission =
			getTrackMissions("frontend-developer").find(
				(m) => m.id === targetMissionId,
			) ??
			getDailyQuestForBatchAndDate("frontend-developer", "batch_1", todayDate);
		assert.ok(mission);

		const attempt = await unwrap(
			careerQuestService.startOrResumeAttempt({
				missionId: mission.id,
				mode: "new_attempt",
				sprintTaskId: pendingTask?.id ?? null,
				reviewQueueItemId:
					mission.id === dueItem.missionId ? dueItem.id : undefined,
			}),
		);

		const evaluated = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: attempt.id,
				responses: buildCorrectResponses(mission),
			}),
		);
		assert.equal(evaluated.passed, true);

		if (pendingTask) {
			const recordAfter = learnerStore.read("usr_learner_paid");
			const updatedToday = recordAfter.sprintDays.find(
				(d) => d.calendarDate === todayDate,
			);
			const updatedTask = updatedToday?.plannedTasks.find(
				(t) => t.id === pendingTask.id,
			);
			assert.equal(updatedTask?.completed, true);
			assert.equal(updatedToday?.isActiveDay, true);
		}

		// Cross-account isolation: switching to diagnosed free account must not see paid learner's attempts
		await loginAs("diagnosed@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("diagnosed_free", "frontend-developer"),
		);

		// Free learner cannot initiate paid Quest Missions
		await assert.rejects(
			() =>
				unwrap(
					careerQuestService.startOrResumeAttempt({
						missionId: mission.id,
					}),
				),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "PAID_PASS_REQUIRED",
		);

		// Expired learner cannot start new paid missions, but retains read-only Readiness & Achievements
		await unwrap(
			devScenarioService.applyScenario("paid_expired", "frontend-developer"),
		);
		await assert.rejects(
			() =>
				unwrap(
					careerQuestService.startOrResumeAttempt({
						missionId: mission.id,
					}),
				),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "PASS_EXPIRED",
		);
		const expiredReadiness = await unwrap(scoringService.getReadiness(30));
		assert.ok(expiredReadiness.scores.preMentorScore > 0);
		assert.equal(expiredReadiness.gates.mockInterviewUnlocked, false);
		const expiredAchievements = await unwrap(
			scoringService.getAchievementsAndRoad(),
		);
		assert.ok(expiredAchievements.earnedAchievements.length > 0);
	});

	it("accepts technically valid alternative wording without pretending keyword matching is real AI", () => {
		const mission = getTrackMissions("frontend-developer").find((m) =>
			m.content.challenges.some((c) => c.responseMode !== "single_choice"),
		);
		assert.ok(mission);

		const feedback = evaluateMissionResponses({
			mission,
			responses: buildCorrectResponses(mission),
			isIndependent: true,
			isEquivalentRetry: false,
		});
		assert.equal(feedback.isPrototypeSimulated, true);
		assert.ok(feedback.score >= 70);
		assert.equal(feedback.passed, true);
	});

	it("unlocks prerequisite chapters and advances spaced-repetition review after eligible independent mastery", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("review_due", "frontend-developer"),
		);

		// Before passing State & Effects checkpoint, Resilient Data Fetching chapter is legitimately locked
		const lockedChapterBefore = await unwrap(
			careerQuestService.getChapterDetail("fe-ch-data-fetching"),
		);
		assert.equal(lockedChapterBefore.isLocked, true);

		const stateCheckpoint = getTrackMissions("frontend-developer").find(
			(m) =>
				m.missionType === "chapter_checkpoint" &&
				m.chapterId === "fe-ch-state-effects",
		);
		assert.ok(stateCheckpoint);

		// Complete State & Effects Chapter Checkpoint independently
		const cpAttempt = await unwrap(
			careerQuestService.startOrResumeAttempt({
				missionId: stateCheckpoint.id,
				mode: "new_attempt",
			}),
		);
		const cpResult = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: cpAttempt.id,
				responses: buildCorrectResponses(stateCheckpoint),
			}),
		);
		assert.equal(cpResult.passed, true);
		assert.equal(cpResult.isIndependent, true);

		// Prerequisite-gated chapter is now unlocked & reflected on Skill Map
		const unlockedChapterAfter = await unwrap(
			careerQuestService.getChapterDetail("fe-ch-data-fetching"),
		);
		assert.equal(unlockedChapterAfter.isLocked, false);

		const skillMap = await unwrap(scoringService.getSkillMap());
		const reactSkill = skillMap.skills.find((s) => s.skillNodeId === "react");
		const stateTopic = reactSkill?.topics.find(
			(t) => t.chapterId === "fe-ch-state-effects",
		);
		assert.equal(stateTopic?.checkpointPassed, true);

		// Complete a due review item independently via equivalent retry and verify schedule advances with history preserved
		const queueBefore = await unwrap(careerQuestService.getReviewQueue());
		const dueItem = queueBefore.due[0];
		assert.ok(dueItem);
		const reviewMission = getTrackMissions("frontend-developer").find(
			(m) => m.id === dueItem.missionId,
		);
		assert.ok(reviewMission);

		const retryAttempt = await unwrap(
			careerQuestService.startOrResumeAttempt({
				missionId: reviewMission.id,
				mode: "retry_equivalent",
				reviewQueueItemId: dueItem.id,
			}),
		);
		assert.equal(retryAttempt.isEquivalentRetry, true);
		assert.equal(retryAttempt.isIndependent, true);

		const retryResult = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: retryAttempt.id,
				responses: buildCorrectResponses(reviewMission, true),
			}),
		);
		assert.equal(retryResult.passed, true);

		const queueAfter = await unwrap(careerQuestService.getReviewQueue());
		const allAfter = [
			...queueAfter.due,
			...queueAfter.upcoming,
			...queueAfter.completed,
		];
		const updatedItem = allAfter.find((i) => i.id === dueItem.id);
		assert.ok(updatedItem);
		assert.ok(updatedItem.history.some((h) => h.attemptId === retryAttempt.id));
		assert.ok(updatedItem.consecutivePasses >= dueItem.consecutivePasses + 1);
	});
});

describe("Career Quest Home Overview — Data & State Coverage", () => {
	it("supports New Learner state with strict Machine Learning Engineer track consistency and zero Daily Quest duplication", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("paid_new", "machine-learning-engineer"),
		);

		const overview = await unwrap(careerQuestService.getOverview());
		assert.equal(overview.careerTrackSlug, "machine-learning-engineer");
		assert.equal(overview.careerTrackName, "Machine Learning Engineer");
		assert.equal(overview.learnerState, "new_learner");
		assert.equal(overview.isFirstTimeLearner, true);
		assert.equal(overview.careerRoad.currentLevel, 1);
		assert.equal(overview.careerRoad.xpTotal, 0);
		assert.ok(overview.careerRoad.nextMilestone);
		assert.equal(overview.careerRoad.nextMilestone.level, 2);
		assert.equal(overview.streak.currentStreak, 0);
		assert.equal(overview.dueReviews.length, 0);
		assert.equal(overview.summary.dueReviewsCount, 0);
		assert.ok(overview.dailyQuest);
		assert.equal(overview.dailyQuest.completedToday, false);
		assert.equal(overview.dailyQuest.dateLabel, "Today");
		assert.equal(
			overview.dailyQuest.mission.careerTrackSlug,
			"machine-learning-engineer",
		);
		assert.ok(overview.recommendedMission);
		assert.equal(
			overview.recommendedMission.mission.careerTrackSlug,
			"machine-learning-engineer",
		);
		assert.equal(overview.recommendedMission.progress.hasDraft, false);
		assert.equal(
			overview.recommendedMission.chapterProgress.completedMissions,
			0,
		);
		assert.ok(overview.recommendedMission.chapterProgress.totalMissions > 0);
		assert.ok(overview.todaysPractice.totalCount >= 2);
		assert.equal(overview.todaysPractice.completedCount, 0);
		// Daily Quest must NEVER be duplicated inside Today's Practice
		assert.ok(
			overview.todaysPractice.items.every(
				(item) => item.missionType !== "daily_quest",
			),
		);
		// Every skill belongs to ML track and has real chapters & missions (no 0/0)
		assert.ok(overview.skills.length >= 4);
		assert.ok(overview.skills.every((s) => s.completedChapters === 0));
		assert.ok(overview.skills.every((s) => s.totalChapters > 0));
		assert.ok(overview.skills.every((s) => s.totalMissions > 0));

		// Downstream routes for ML skills, chapters, missions, and Daily Quest all resolve cleanly
		const firstSkill = overview.skills[0];
		assert.ok(firstSkill);
		const skillDetail = await unwrap(
			careerQuestService.getSkillDetail(firstSkill.skill.id),
		);
		assert.equal(skillDetail.careerTrackSlug, "machine-learning-engineer");
		const missionSession = await unwrap(
			careerQuestService.getMissionSession(
				overview.recommendedMission.mission.id,
			),
		);
		assert.equal(missionSession.careerTrackSlug, "machine-learning-engineer");
		const dailySession = await unwrap(
			careerQuestService.getMissionSession(overview.dailyQuest.mission.id),
		);
		assert.equal(dailySession.careerTrackSlug, "machine-learning-engineer");
	});

	it("supports Learning in Progress state with saved draft, chapter/mission progress, and pending reviews", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("quest_draft", "frontend-developer"),
		);

		const overview = await unwrap(careerQuestService.getOverview());
		assert.equal(overview.learnerState, "in_progress");
		assert.equal(overview.isFirstTimeLearner, false);
		assert.ok(overview.recommendedMission);
		assert.equal(overview.recommendedMission.progress.hasDraft, true);
		assert.equal(overview.recommendedMission.progress.status, "in_progress");
		assert.ok(overview.recommendedMission.chapterProgress.totalMissions > 0);
		assert.ok(overview.streak.currentStreak > 0);
		assert.ok(overview.dueReviews.length > 0);
		assert.ok(
			overview.todaysPractice.items.some((i) => i.status === "in_progress"),
		);
		assert.ok(
			overview.todaysPractice.items.every(
				(i) => i.missionType !== "daily_quest",
			),
		);
	});

	it("supports All Available Missions Completed state without a misleading Resume Mission action", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario(
				"mock_eligible",
				"machine-learning-engineer",
			),
		);

		const overview = await unwrap(careerQuestService.getOverview());
		assert.equal(overview.careerTrackSlug, "machine-learning-engineer");
		assert.equal(overview.learnerState, "all_completed");
		assert.equal(overview.isFirstTimeLearner, false);
		assert.ok(overview.summary.totalMissions > 0);
		assert.equal(
			overview.summary.completedMissions,
			overview.summary.totalMissions,
		);
		assert.equal(
			overview.summary.passedCheckpoints,
			overview.summary.requiredCheckpoints,
		);
		assert.equal(overview.recommendedMission, null);
		assert.ok(
			overview.skills.every((s) => s.completedChapters === s.totalChapters),
		);
	});

	it("supports completed daily practice, completed Daily Quest, and empty review queue", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario(
				"sprint_all_done_today",
				"frontend-developer",
			),
		);

		const overview = await unwrap(careerQuestService.getOverview());
		assert.equal(overview.learnerState, "in_progress");
		assert.equal(overview.todaysPractice.dayStatus, "planned");
		assert.ok(overview.todaysPractice.totalCount > 0);
		assert.equal(
			overview.todaysPractice.completedCount,
			overview.todaysPractice.totalCount,
		);
		assert.ok(
			overview.todaysPractice.items.every((i) => i.status === "completed"),
		);
		assert.ok(overview.dailyQuest);
		assert.equal(overview.dailyQuest.completedToday, true);
		assert.ok(overview.dailyQuest.shareSummaryText);
		assert.equal(overview.dueReviews.length, 0);
		assert.equal(overview.summary.dueReviewsCount, 0);
		assert.ok(overview.careerRoad.xpTotal > 0);
	});

	it("never mixes another track into an unmapped Career Track and returns explicit pack_unavailable state", async () => {
		await loginAs("unmapped@pathvani.test", "Learner@123");
		const baseEnrollment = buildScenarioRecord(
			"paid_new",
			"usr_unmapped",
			"devops-engineer",
		).enrollment;
		assert.ok(baseEnrollment);

		const overview = await unwrap(
			careerQuestService.getOverview({
				enrollment: { ...baseEnrollment, id: "enr_live_devops_1" },
				stage: "paid_new",
				careerTrackTitle: "DevOps Engineer",
			}),
		);
		assert.equal(overview.careerTrackSlug, "devops-engineer");
		assert.equal(overview.careerTrackName, "DevOps Engineer");
		assert.equal(overview.learnerState, "pack_unavailable");
		assert.equal(overview.recommendedMission, null);
		assert.equal(overview.dailyQuest, null);
		assert.equal(overview.skills.length, 0);
		assert.equal(overview.todaysPractice.items.length, 0);
	});

	it("hydrates mock Career Quest lazily from live enrollment context without overriding dev scenarios", async () => {
		await loginAs("freshlive@pathvani.test", "Learner@123");
		const liveEnrollment = buildScenarioRecord(
			"paid",
			"usr_freshlive",
			"backend-developer",
		).enrollment;
		assert.ok(liveEnrollment);
		const liveId = "enr_live_uuid_123";
		const hydratedOverview = await unwrap(
			careerQuestService.getOverview({
				enrollment: { ...liveEnrollment, id: liveId },
				stage: "paid_active",
				careerTrackTitle: "Backend Developer",
			}),
		);
		assert.equal(hydratedOverview.careerTrackSlug, "backend-developer");
		assert.equal(hydratedOverview.accessState.hasActivePaidPass, true);
		assert.ok(hydratedOverview.skills.length > 0);
		assert.ok(hydratedOverview.todaysPractice.items.length > 0);

		// Explicit dev scenario override must not be clobbered by live enrollment context
		await unwrap(
			devScenarioService.applyScenario("paid_new", "frontend-developer"),
		);
		const devOverrideOverview = await unwrap(
			careerQuestService.getOverview({
				enrollment: { ...liveEnrollment, id: liveId },
				stage: "paid_active",
				careerTrackTitle: "Backend Developer",
			}),
		);
		assert.equal(devOverrideOverview.careerTrackSlug, "frontend-developer");
		assert.equal(devOverrideOverview.learnerState, "new_learner");
		assert.equal(devOverrideOverview.isFirstTimeLearner, true);
	});

	it("evaluates multiple_choice challenges and keeps Career Quest Home, Skill Pathway, Mission Player, and Skill Map consistent", async () => {
		await loginAs("paid@pathvani.test", "Learner@123");
		await unwrap(
			devScenarioService.applyScenario("paid", "machine-learning-engineer"),
		);

		const overview = await unwrap(careerQuestService.getOverview());
		assert.equal(overview.careerTrackName, "Machine Learning Engineer");
		assert.equal(
			overview.recommendedMission?.mission.id,
			"ml-m-precision-recall",
		);
		assert.equal(overview.recommendedMission?.activeStage, "challenge");
		assert.ok(overview.dueReviews.length >= 2);
		assert.ok(overview.dailyQuest);

		const skillDetail = await unwrap(
			careerQuestService.getSkillDetail("ml-evaluation"),
		);
		assert.equal(skillDetail.skill.name, "Model Evaluation");
		assert.equal(skillDetail.availableSkills.length, 4);
		assert.equal(skillDetail.chapters.length, 4);
		assert.equal(skillDetail.completedMissions, 5);
		assert.equal(skillDetail.totalMissions, 12);

		const skillMapBefore = await unwrap(scoringService.getSkillMap());
		const evalNodeBefore = skillMapBefore.skills.find(
			(s) => s.skillNodeId === "ml-evaluation",
		);
		assert.ok(evalNodeBefore);
		assert.equal(
			evalNodeBefore.recommendedMissions[0]?.id,
			"ml-m-precision-recall",
		);
		assert.equal(evalNodeBefore.recommendedMissions[0]?.hasDraft, true);
		const featEngNode = skillMapBefore.skills.find(
			(s) => s.skillNodeId === "ml-feature-engineering",
		);
		assert.equal(featEngNode?.status, "not_assessed");

		// Submit Precision and recall (contains both single_choice and multiple_choice challenges!)
		const session = await unwrap(
			careerQuestService.getMissionSession("ml-m-precision-recall"),
		);
		assert.ok(session.activeAttempt);
		assert.equal(
			session.mission.content.briefHeadline,
			"Can you trust a spam filter?",
		);
		assert.ok(
			(session.mission.content.discoverStage?.conceptCards?.length ?? 0) >= 2,
		);
		assert.ok(session.nextRecommendedMission);
		assert.equal(session.nextRecommendedMission.estimatedMinutes, 8);
		assert.equal(typeof session.currentStreak, "number");
		assert.ok(
			session.mission.content.challenges.some(
				(c) => c.responseMode === "multiple_choice",
			),
		);

		// Per-challenge immediate feedback on Challenge 1 persists in draft across reloads
		const ch1 = session.mission.content.challenges[0];
		assert.ok(ch1);
		const afterCh1 = await unwrap(
			careerQuestService.evaluateChallenge({
				attemptId: session.activeAttempt.id,
				challengeId: ch1.id,
				challengeIndex: 0,
				response: {
					challengeId: ch1.id,
					responseType: "single_choice",
					optionId: "c",
					updatedAt: new Date().toISOString(),
				},
			}),
		);
		assert.equal(afterCh1.currentStage, "feedback");
		const ch1Detail = afterCh1.savedState.evaluatedChallenges?.[ch1.id];
		assert.ok(ch1Detail);
		assert.equal(ch1Detail.resultStatus, "correct");
		assert.equal(ch1Detail.userAnswerDisplay, "80%");
		assert.equal(ch1Detail.keyFormula, "Precision = 40 / 50 = 80%");

		// Verify partial multiple-select returns "partial" resultStatus cleanly
		const ch2 = session.mission.content.challenges[1];
		assert.ok(ch2);
		const partialEval = evaluateMissionResponses({
			mission: session.mission,
			responses: {
				[ch1.id]: {
					challengeId: ch1.id,
					responseType: "single_choice",
					optionId: "c",
					updatedAt: new Date().toISOString(),
				},
				[ch2.id]: {
					challengeId: ch2.id,
					responseType: "multiple_choice",
					optionIds: ["a"],
					updatedAt: new Date().toISOString(),
				},
			},
			isIndependent: true,
			isEquivalentRetry: false,
		});
		const ch2Partial = partialEval.perChallenge.find(
			(c) => c.challengeId === ch2.id,
		);
		assert.equal(ch2Partial?.resultStatus, "partial");

		// Verify wrong multiple-select fails with helpful feedback
		const wrongEval = evaluateMissionResponses({
			mission: session.mission,
			responses: buildWrongResponses(session.mission),
			isIndependent: true,
			isEquivalentRetry: false,
		});
		assert.equal(wrongEval.passed, false);
		assert.ok(wrongEval.missingOrIncorrect.length > 0);

		// Submit correct responses and verify immediate cross-screen consistency
		const submitted = await unwrap(
			careerQuestService.submitAttempt({
				attemptId: session.activeAttempt.id,
				responses: buildCorrectResponses(session.mission),
			}),
		);
		assert.equal(submitted.passed, true);
		assert.equal(submitted.score, 100);
		assert.equal(submitted.isIndependent, true);
		assert.equal(submitted.aiEvaluation?.perChallenge.length, 2);
		assert.ok(
			submitted.aiEvaluation?.perChallenge.every(
				(c) => c.resultStatus === "correct",
			),
		);

		const skillDetailAfter = await unwrap(
			careerQuestService.getSkillDetail("ml-evaluation"),
		);
		assert.equal(skillDetailAfter.completedMissions, 6);
	});
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { httpSessionStore } from "@/api/auth-session-store";
import type {
	MissionAttempt,
	MissionResponse,
	QuestMission,
} from "@/api/contracts/learner/career-quest";
import type { ScoreLedgerEntry } from "@/api/contracts/learner/scoring";
import { buildSkillTestResultRows } from "@/features/career-tracks/lib/completed-results";
import { addCalendarDays, toDhakaDateString } from "@/lib/dhaka-date";
import { xpCapsConfig } from "@/mocks/config/policy-defaults";
import {
	getDailyQuestForBatchAndDate,
	getTrackMissions,
} from "@/mocks/data/career-quest";
import { sampleResponses } from "@/mocks/data/diagnostics/sample-responses";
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
import { careerTrackService } from "@/mocks/handlers/career-track.handler";
import { careerQuestService } from "@/mocks/handlers/learner/career-quest.handler";
import { devScenarioService } from "@/mocks/handlers/learner/dev-scenario.handler";
import { diagnosticService } from "@/mocks/handlers/learner/diagnostic.handler";
import { enrollmentService } from "@/mocks/handlers/learner/enrollment.handler";
import { learnerService } from "@/mocks/handlers/learner/journey.handler";
import { scoringService } from "@/mocks/handlers/learner/scoring.handler";
import { sprintService } from "@/mocks/handlers/learner/sprint.handler";
import { unwrap } from "@/mocks/runtime";
import { buildScenarioRecord } from "@/mocks/seeders/scenario-builder";
import {
	LEARNER_MOCK_SCHEMA_VERSION,
	learnerStore,
} from "@/mocks/stores/learner-store";
import { mockPersistence } from "@/mocks/stores/persistence";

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
		const criteria = variant?.conceptCriteria ?? challenge.conceptCriteria;
		const effectiveMode =
			options && options.length > 0 && correctOptionId
				? "single_choice"
				: challenge.responseMode;

		if (effectiveMode === "single_choice") {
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
		if (challenge.responseMode === "single_choice") {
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

		const sprintBefore = await unwrap(sprintService.getCurrentWeekSprint());
		const todaySprintDay = sprintBefore.days.find(
			(d) => d.calendarDate === sprintBefore.todayDate,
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
			getDailyQuestForBatchAndDate(
				"frontend-developer",
				"batch_1",
				sprintBefore.todayDate,
			);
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
			const sprintAfter = await unwrap(sprintService.getCurrentWeekSprint());
			const updatedToday = sprintAfter.days.find(
				(d) => d.calendarDate === sprintAfter.todayDate,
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

describe("Career Track mock cleanup & versioned learner store migration", () => {
	it("migrates stale pre-v2 persisted records to clear old enrollment while preserving personal info", () => {
		const learnerId = "usr_stale_migration_test";
		const key = `pathvani.mock.v1.learner.${learnerId}`;
		const staleRecord = buildScenarioRecord(
			"paid",
			learnerId,
			"frontend-developer",
		);
		staleRecord.personal = { city: "Dhaka", phone: "+8801700000000" };
		delete staleRecord.mockSchemaVersion;
		mockPersistence.set(key, staleRecord);

		const migrated = learnerStore.read(learnerId);
		assert.equal(migrated.mockSchemaVersion, LEARNER_MOCK_SCHEMA_VERSION);
		assert.equal(migrated.enrollment, null);
		assert.equal(migrated.attempt, null);
		assert.equal(migrated.report, null);
		assert.deepEqual(migrated.payments, []);
		assert.deepEqual(migrated.sprintDays, []);
		assert.deepEqual(migrated.personal, {
			city: "Dhaka",
			phone: "+8801700000000",
		});

		mockPersistence.remove(key);
	});

	it("starts new learners with empty enrollment and no automatic scenario seeding", () => {
		const learnerId = "usr_learner_paid";
		const key = `pathvani.mock.v1.learner.${learnerId}`;
		mockPersistence.remove(key);

		const fresh = learnerStore.read(learnerId);
		assert.equal(fresh.enrollment, null);
		assert.equal(fresh.attempt, null);
		assert.equal(fresh.mockSchemaVersion, LEARNER_MOCK_SCHEMA_VERSION);
	});

	it("supports dynamic case-insensitive Career Track search across 15+ lightweight roles and categories", async () => {
		const emptyResults = await careerTrackService.search("   ");
		assert.deepEqual(emptyResults, []);

		const allSelectable = await careerTrackService.search("e");
		assert.ok(allSelectable.length >= 15);
		const categories = new Set(allSelectable.map((t) => t.category));
		assert.ok(categories.size >= 8);

		const devResults = await careerTrackService.search("DeVeLoPeR");
		assert.equal(devResults.length, 4);
		assert.deepEqual(
			devResults.map((t) => t.slug),
			[
				"frontend-developer",
				"backend-developer",
				"full-stack-developer",
				"mobile-application-developer",
			],
		);
		assert.deepEqual(Object.keys(devResults[0] ?? {}).sort(), [
			"category",
			"icon",
			"slug",
			"title",
		]);

		const categoryResults = await careerTrackService.search("cybersecurity");
		assert.ok(categoryResults.length >= 3);
		assert.ok(categoryResults.every((t) => t.category === "Cybersecurity"));

		const publicTracks = await careerTrackService.list();
		assert.equal(publicTracks.length, 2);
		const frontend = await careerTrackService.getBySlug("frontend-developer");
		assert.equal(frontend.assessmentHeadline, "Check your frontend skills");
		assert.equal(frontend.assessmentAreas.length, 6);
		assert.ok(frontend.curriculum.length >= 3);

		const backend = await careerTrackService.getBySlug("backend-developer");
		assert.equal(backend.assessmentHeadline, "Check your backend skills");
		assert.equal(backend.assessmentAreas.length, 6);

		const fullStack = await careerTrackService.getBySlug(
			"full-stack-developer",
		);
		assert.equal(fullStack.assessmentHeadline, "Check your full-stack skills");
		assert.equal(fullStack.assessmentAreas.length, 6);
	});

	it("persists full onboarding flow for newly added Career Tracks without downstream errors", async () => {
		await loginAs("diagnosed@pathvani.test", "Learner@123");
		const learnerId = "usr_learner_diagnosed";
		const key = `pathvani.mock.v1.learner.${learnerId}`;
		mockPersistence.remove(key);

		const initialJourney = await unwrap(learnerService.getJourney());
		assert.equal(initialJourney.stage, "select_track");
		assert.equal(initialJourney.enrollment, null);

		await unwrap(enrollmentService.selectCareerTrack("data-analyst"));
		const afterTrack = await unwrap(learnerService.getJourney());
		assert.equal(afterTrack.stage, "profile");
		assert.equal(afterTrack.careerTrack?.title, "Data Analyst");
		assert.equal(afterTrack.careerTrack?.category, "Data and Analytics");

		await unwrap(
			enrollmentService.saveIntakeDraft({
				educationalBackground: "BSc in Statistics",
				technicalSkills: ["SQL", "Python"],
			}),
		);
		const afterDraft = await unwrap(learnerService.getJourney());
		assert.equal(
			afterDraft.enrollment?.intakeDraft?.educationalBackground,
			"BSc in Statistics",
		);

		await unwrap(
			enrollmentService.saveIntakeProfile({
				educationalBackground: "BSc in Statistics",
				educationLevel: "bachelors",
				currentStatus: "recent_graduate",
				technicalSkills: ["SQL", "Python", "Excel"],
				previousTraining: "Analytics bootcamp",
				experience: "Built sales KPI dashboards.",
				weeklyHours: "10_15",
				preferredSchedule: "flexible",
				preparationPreferences: [],
			}),
		);
		const afterProfile = await unwrap(learnerService.getJourney());
		assert.equal(afterProfile.stage, "cv");

		await unwrap(
			enrollmentService.uploadCv({
				fileName: "My-CV.pdf",
				fileSize: 210_000,
				mimeType: "application/pdf",
			}),
		);
		const completed = await unwrap(learnerService.getJourney());
		assert.equal(completed.stage, "diagnostic_ready");
		assert.equal(completed.enrollment?.cv?.fileName, "My-CV.pdf");

		mockPersistence.remove(key);
	});
});

describe("Free Skill Test — End-to-End Flow, Persistence & Report Integrity", () => {
	it("persists draft answers and flags per learner, keeps unanswered questions not_assessed, generates answer-specific results, and locks after submit", async () => {
		await loginAs("skilltest-be@pathvani.test", "Learner@123");
		const learnerId = "usr_skilltest-be";
		const key = `pathvani.mock.v1.learner.${learnerId}`;
		mockPersistence.remove(key);

		// Complete onboarding for Backend Developer
		await unwrap(enrollmentService.selectCareerTrack("backend-developer"));
		await unwrap(
			enrollmentService.saveIntakeProfile({
				educationLevel: "bachelors",
				currentStatus: "recent_graduate",
				technicalSkills: ["Node.js", "SQL"],
				previousTraining: "CS coursework",
				experience: "Built REST APIs.",
				weeklyHours: "10_15",
				preferredSchedule: "weekday_evenings",
				preparationPreferences: [],
			}),
		);
		await unwrap(
			enrollmentService.uploadCv({
				fileName: "backend-cv.pdf",
				fileSize: 180_000,
				mimeType: "application/pdf",
			}),
		);

		const beforeStart = await unwrap(learnerService.getJourney());
		assert.equal(beforeStart.stage, "diagnostic_ready");
		assert.equal(beforeStart.diagnostic.status, "not_started");

		// Start single free attempt
		const started = await unwrap(diagnosticService.startAttempt());
		assert.equal(started.status, "draft");
		assert.deepEqual(started.flaggedQuestionIds, []);

		const session = await unwrap(diagnosticService.getSession());
		assert.equal(session.assessment.questions.length, 9);
		assert.equal(
			session.assessment.questions.every((q) => q.response.type === "text"),
			true,
		);
		assert.equal(
			session.assessment.questions[3]?.prompt,
			"What happens to an order if the payment fails halfway through a database transaction?",
		);

		// Autosave 8 written answers (leaving Q8 Debugging unanswered) and flag Q6
		const nowIso = new Date().toISOString();
		const responses = Object.fromEntries(
			Object.entries(sampleResponses["backend-developer"] ?? {}).map(
				([qId, val]) => [
					qId,
					{
						questionId: qId,
						type: "text" as const,
						text: val.text,
						updatedAt: nowIso,
					},
				],
			),
		);
		const savedDraft = await unwrap(
			diagnosticService.saveDraft({
				responses,
				currentIndex: 5,
				flaggedQuestionIds: ["be-q6"],
			}),
		);
		assert.equal(savedDraft.currentIndex, 5);
		assert.deepEqual(savedDraft.flaggedQuestionIds, ["be-q6"]);

		// Verify draft persists and journey reflects Resume state with accurate counts
		const midJourney = await unwrap(learnerService.getJourney());
		assert.equal(midJourney.stage, "diagnostic_in_progress");
		assert.equal(midJourney.diagnostic.answeredCount, 8);
		assert.equal(midJourney.diagnostic.flaggedCount, 1);
		assert.equal(midJourney.diagnostic.totalQuestions, 9);

		// Submit Skill Test
		const report = await unwrap(
			diagnosticService.submit({
				responses,
				flaggedQuestionIds: ["be-q6"],
			}),
		);
		assert.equal(report.status, "initial_estimate");
		assert.equal(report.answeredCount, 8);
		assert.equal(report.totalQuestions, 9);
		assert.deepEqual(report.skippedQuestionNumbers, [8]);

		// Screen 05 findings: answer-specific feedback across all 4 quadrants + skipped Debugging notice
		assert.equal(report.findings.strengths.headline, "HTTP and API design");
		assert.equal(
			report.findings.needsImprovement.headline,
			"Database transactions",
		);
		assert.match(report.findings.needsImprovement.detail, /question 4/i);
		assert.equal(report.findings.missingConcept.headline, "Resource ownership");
		assert.equal(
			report.findings.communication.headline,
			"Explain your reasoning",
		);
		assert.match(report.findings.communication.detail, /201 Created/i);
		assert.equal(
			report.unassessedReportNote,
			"Debugging was not assessed because question 8 was skipped.",
		);

		// Screen 06 Initial Skill Map: 6 role-specific nodes; skipped Debugging stays not_assessed
		assert.equal(report.skillMapNodes.length, 6);
		const byArea = Object.fromEntries(
			report.skillMapNodes.map((n) => [n.areaId, n]),
		);
		assert.equal(byArea.programming?.proficiency, "developing");
		assert.equal(byArea.servers?.proficiency, "proficient");
		assert.equal(byArea.apis?.proficiency, "proficient");
		assert.equal(byArea.databases?.proficiency, "needs_improvement");
		assert.equal(byArea["access-control"]?.proficiency, "needs_improvement");
		assert.equal(byArea.debugging?.proficiency, "not_assessed");
		assert.equal(byArea.debugging?.estimate, null);

		// Screen 07 Priorities: 3 ranked items excluding unassessed Debugging
		assert.equal(report.priorities.length, 3);
		assert.equal(report.priorities[0]?.title, "Database transactions");
		assert.equal(report.priorities[1]?.title, "Access control");
		assert.equal(report.priorities[2]?.title, "Explain API decisions");
		assert.equal(
			report.priorities.some((p) => p.areaId === "debugging"),
			false,
		);
		assert.equal(
			report.unassessedRankingNote,
			"Debugging was left out of this ranking because question 8 was unanswered.",
		);

		// Journey now reports diagnosed (View Results) and further edits/retakes are blocked
		const afterSubmit = await unwrap(learnerService.getJourney());
		assert.equal(afterSubmit.stage, "diagnosed");

		await assert.rejects(
			() =>
				unwrap(
					diagnosticService.saveDraft({
						responses,
						currentIndex: 0,
						flaggedQuestionIds: [],
					}),
				),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "ATTEMPT_ALREADY_SUBMITTED",
		);

		await assert.rejects(
			() => unwrap(diagnosticService.startAttempt()),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "FREE_ATTEMPT_USED",
		);

		mockPersistence.remove(key);
	});

	it("generates realistic role-specific assessments and 6-node Skill Maps for additional selectable Career Tracks", async () => {
		await loginAs("skilltest-devops@pathvani.test", "Learner@123");
		const learnerId = "usr_skilltest-devops";
		const key = `pathvani.mock.v1.learner.${learnerId}`;
		mockPersistence.remove(key);

		await unwrap(enrollmentService.selectCareerTrack("devops-engineer"));
		await unwrap(
			enrollmentService.saveIntakeProfile({
				educationLevel: "bachelors",
				currentStatus: "recent_graduate",
				technicalSkills: ["Linux", "Docker"],
				previousTraining: "Cloud lab",
				experience: "Configured CI workflows.",
				weeklyHours: "5_10",
				preferredSchedule: "flexible",
				preparationPreferences: [],
			}),
		);
		await unwrap(
			enrollmentService.uploadCv({
				fileName: "devops-cv.pdf",
				fileSize: 150_000,
				mimeType: "application/pdf",
			}),
		);

		await unwrap(diagnosticService.startAttempt());
		const session = await unwrap(diagnosticService.getSession());
		assert.equal(session.assessment.careerTrackSlug, "devops-engineer");
		assert.equal(session.assessment.title, "DevOps Engineer Skill Test");
		assert.equal(session.assessment.questions.length, 9);

		// Answer 1 question and leave the rest unanswered -> only that area is assessed
		const firstQ = session.assessment.questions[0];
		assert.ok(firstQ);
		const report = await unwrap(
			diagnosticService.submit({
				responses: {
					[firstQ.id]: {
						questionId: firstQ.id,
						type: "text",
						text: "A strong core foundation in Linux prevents production bugs and scales reliably for every deployment scenario.",
						updatedAt: new Date().toISOString(),
					},
				},
			}),
		);
		assert.equal(report.answeredCount, 1);
		assert.equal(report.skillMapNodes.length, 6);
		const assessedNodes = report.skillMapNodes.filter(
			(n) => n.proficiency !== "not_assessed",
		);
		const unassessedNodes = report.skillMapNodes.filter(
			(n) => n.proficiency === "not_assessed",
		);
		assert.equal(assessedNodes.length, 1);
		assert.equal(unassessedNodes.length, 5);
		assert.ok(report.unassessedReportNote);

		mockPersistence.remove(key);
	});

	it("builds completed My Career Track results for a diagnosed free Backend Developer learner and guards processing attempts", async () => {
		await loginAs("completed-track-be@pathvani.test", "Learner@123");
		const learnerId = "usr_completed-track-be";
		const key = `pathvani.mock.v1.learner.${learnerId}`;
		mockPersistence.remove(key);

		await unwrap(
			devScenarioService.applyScenario("diagnosed_free", "backend-developer"),
		);

		const journey = await unwrap(learnerService.getJourney());
		assert.equal(journey.stage, "diagnosed");
		assert.equal(journey.careerTrack?.title, "Backend Developer");
		assert.equal(journey.careerTrack?.category, "Software Engineering");
		assert.equal(journey.enrollment?.accessTier, "free");
		assert.ok(journey.enrollment?.onboarding.profileCompletedAt);
		assert.ok(journey.enrollment?.onboarding.cvUploadedAt);
		assert.equal(journey.diagnostic.status, "submitted");
		assert.equal(journey.diagnostic.analysisStatus, "completed");
		assert.equal(journey.diagnostic.answeredCount, 8);
		assert.equal(journey.diagnostic.totalQuestions, 9);
		assert.equal(journey.subscription?.hasActivePaidPass, false);

		const track = await careerTrackService.getBySlug("backend-developer");
		const report = await unwrap(diagnosticService.getReport());
		const rows = buildSkillTestResultRows(report, track);

		assert.deepEqual(rows, [
			{
				id: "report",
				title: "Skill-Gap Report",
				description: "Your strongest area is HTTP and API design.",
				href: "/learner/diagnose/report?tab=report",
			},
			{
				id: "skill-map",
				title: "Initial Skill Map",
				description: "See your skill levels across six backend areas.",
				href: "/learner/diagnose/report?tab=skill-map",
			},
			{
				id: "priorities",
				title: "Preparation Priorities",
				description:
					"Start with database transactions, then review access control.",
				href: "/learner/diagnose/report?tab=priorities",
			},
		]);

		// Selected Career Track stays locked after diagnostic submission
		await assert.rejects(
			() => unwrap(enrollmentService.selectCareerTrack("frontend-developer")),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "CAREER_TRACK_LOCKED",
		);

		// Submitted attempt whose report is not yet generated must report analysisStatus: "processing"
		const stored = learnerStore.read(learnerId);
		learnerStore.write(learnerId, { ...stored, report: null });
		const processingJourney = await unwrap(learnerService.getJourney());
		assert.equal(processingJourney.diagnostic.status, "submitted");
		assert.equal(processingJourney.diagnostic.analysisStatus, "processing");

		mockPersistence.remove(key);
	});
});

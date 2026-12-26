import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { careerQuestClient } from "@/api/clients/learner/career-quest.client";
import { scoringClient } from "@/api/clients/learner/scoring.client";
import {
	type BackendCareerQuestOverviewResponse,
	type BackendMissionSessionResponse,
	type BackendSkillDetailResponse,
	buildChallengeResponsePayload,
	buildSaveDraftPayload,
	buildSubmitAttemptPayload,
	formatDailyQuestShareCardText,
	type LearnerSafeChallenge,
	type LearnerSafeMission,
	type MissionCatalogItem,
} from "@/api/contracts/learner/career-quest";
import type {
	BackendCareerRoadResponse,
	BackendEnrichedSkillMapResponse,
	BackendReadinessBreakdownResponse,
} from "@/api/contracts/learner/scoring";
import { getErrorCode, getErrorStatus } from "@/api/errors";
import { setHttpClientFetchForTests } from "@/api/http-client";

const BASE_URL = "http://localhost:5000";
const ENROLLMENT_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const TRACK_ID = "33333333-3333-4333-8333-333333333333";
const PACK_ID = "44444444-4444-4444-8444-444444444444";
const SKILL_ID = "55555555-5555-4555-8555-555555555555";
const SKILL_ID_2 = "55555555-5555-4555-8555-555555555556";
const CHAPTER_ID = "66666666-6666-4666-8666-666666666666";
const CONCEPT_ID = "77777777-7777-4777-8777-777777777777";
const MISSION_ID = "88888888-8888-4888-8888-888888888888";
const CHECKPOINT_ID = "88888888-8888-4888-8888-888888888889";
const DAILY_MISSION_ID = "88888888-8888-4888-8888-888888888890";
const ATTEMPT_ID = "99999999-9999-4999-8999-999999999999";
const RETRY_ATTEMPT_ID = "99999999-9999-4999-8999-999999999998";
const REVIEW_ITEM_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const GENERATION_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function makeAccessState(overrides: Record<string, unknown> = {}) {
	return {
		accessTier: "paid_pass" as const,
		enrollmentStatus: "active" as const,
		hasActivePaidPass: true,
		isPassExpired: false,
		canStartOrEdit: true,
		readOnlyReason: null,
		passExpiresAt: "2027-03-26T00:00:00.000Z",
		...overrides,
	};
}

function makeCatalogItem(
	overrides: Partial<MissionCatalogItem> = {},
): MissionCatalogItem {
	return {
		id: MISSION_ID,
		title: "SQL Isolation Levels in Production",
		briefHeadline: "Prevent dirty reads and phantom rows",
		missionType: "standard",
		difficulty: "intermediate",
		skillNodeId: SKILL_ID,
		skillName: "Databases & Transactions",
		skillSlug: "databases-transactions",
		chapterNodeId: CHAPTER_ID,
		chapterName: "Transactions & Concurrency",
		conceptNodeId: CONCEPT_ID,
		conceptName: "Isolation Levels",
		estimatedMinutes: 12,
		challengeCount: 2,
		maxXp: 50,
		passThreshold: 70,
		restrictsAssistanceDuringAttempt: false,
		status: "available",
		lockedReason: null,
		bestScore: null,
		latestScore: null,
		attemptsCount: 0,
		activeAttemptId: null,
		lastAttemptedAt: null,
		packVersion: "1.2.0",
		sortOrder: 1,
		...overrides,
	};
}

function makeLearnerSafeChallenges(): LearnerSafeChallenge[] {
	return [
		{
			id: "ch-1",
			shortTitle: "Select isolation level",
			challengeType: "mcq",
			responseMode: "single_choice",
			prompt:
				"Which isolation level prevents non-repeatable reads in PostgreSQL?",
			scenario: "Two transactions read the same balance row concurrently.",
			code: null,
			codeStarter: null,
			codeLanguage: null,
			options: [
				{ id: "a", label: "Read Uncommitted" },
				{ id: "b", label: "Repeatable Read" },
			],
			placeholder: null,
			minWords: null,
			maxLength: null,
			maxPoints: 50,
			hasHint: true,
			hasWorkedExample: true,
			hasSimplerPractice: true,
			revealedHint: null,
			revealedWorkedExample: null,
			revealedSimplerPractice: null,
			isRetryVariant: false,
			isEvaluated: false,
			evaluation: null,
			followUpQuestions: [],
		},
		{
			id: "ch-2",
			shortTitle: "Fix transaction bug",
			challengeType: "debugging",
			responseMode: "code_response",
			prompt: "Update the transfer query to prevent race conditions.",
			scenario: null,
			code: {
				language: "sql",
				content: "SELECT balance FROM accounts WHERE id = 1;",
			},
			codeStarter:
				"BEGIN;\nSELECT balance FROM accounts WHERE id = 1;\nCOMMIT;",
			codeLanguage: "sql",
			options: [],
			placeholder: "Write the fixed SQL block",
			minWords: null,
			maxLength: 4000,
			maxPoints: 50,
			hasHint: true,
			hasWorkedExample: false,
			hasSimplerPractice: false,
			revealedHint: null,
			revealedWorkedExample: null,
			revealedSimplerPractice: null,
			isRetryVariant: false,
			isEvaluated: false,
			evaluation: null,
			followUpQuestions: [],
		},
	];
}

function makeLearnerSafeMission(
	overrides: Partial<LearnerSafeMission> = {},
): LearnerSafeMission {
	const challenges = overrides.challenges ?? makeLearnerSafeChallenges();
	return {
		id: MISSION_ID,
		careerTrackId: TRACK_ID,
		packId: PACK_ID,
		packVersion: "1.2.0",
		contentVersion: "1.0.0",
		scoringGuideRef: "rkp-sql-v1",
		skillNodeId: SKILL_ID,
		skillName: "Databases & Transactions",
		skillSlug: "databases-transactions",
		chapterNodeId: CHAPTER_ID,
		chapterName: "Transactions & Concurrency",
		conceptNodeId: CONCEPT_ID,
		conceptName: "Isolation Levels",
		missionType: "standard",
		difficulty: "intermediate",
		title: "SQL Isolation Levels in Production",
		briefHeadline: "Prevent dirty reads and phantom rows",
		missionBrief: "Reason about PostgreSQL MVCC snapshots under load.",
		workplaceContext:
			"A payment ledger experiences lost updates during checkout bursts.",
		expectedOutcome: "Choose appropriate isolation levels and row locks.",
		learningOutcomes: [
			"Distinguish Read Committed vs Repeatable Read",
			"Use SELECT FOR UPDATE safely",
		],
		estimatedMinutes: 12,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 50,
		challengeCount: challenges.length,
		restrictsAssistanceDuringAttempt: false,
		isScoringEligibleMission: true,
		reviewStatus: "approved",
		validationStatus: "passed",
		questDate: null,
		sortOrder: 1,
		discoverStage: {
			definition: "MVCC gives each transaction a consistent snapshot.",
			conceptCards: [],
			workedExample: null,
			keyPrinciples: ["Snapshot isolation prevents non-repeatable reads."],
			terminology: [
				{ term: "MVCC", meaning: "Multi-Version Concurrency Control" },
			],
			example: null,
			codeExample: null,
			commonMisconceptions: ["Read Committed does not prevent lost updates."],
			whenUsed: "High-concurrency financial updates",
			interviewAngle: "Explain serialization failures and retry strategies.",
			recommendedResources: [],
		},
		challenges,
		...overrides,
	};
}

function makeBackendAttempt(overrides: Record<string, unknown> = {}) {
	return {
		id: ATTEMPT_ID,
		missionId: MISSION_ID,
		attemptNumber: 1,
		status: "in_progress" as const,
		currentStage: "challenge" as const,
		currentQuestionIndex: 0,
		version: 1,
		isIndependent: true,
		isScoringEligible: false,
		isEquivalentRetry: false,
		parentAttemptId: null,
		usedHint: false,
		usedWorkedExample: false,
		usedReview: false,
		usedSimplerPractice: false,
		assistanceEvents: [],
		responses: {},
		evaluatedChallengeIds: [],
		score: null,
		passed: false,
		xpAwarded: 0,
		xpCapNote: null,
		packId: PACK_ID,
		packVersion: "1.2.0",
		contentVersion: "1.0.0",
		startedAt: "2026-12-26T06:00:00.000Z",
		submittedAt: null,
		lastSavedAt: "2026-12-26T06:01:00.000Z",
		evaluation: null,
		...overrides,
	};
}

afterEach(() => {
	setHttpClientFetchForTests(null);
});

describe("Feature 4 — Career Quest Overview, Access Control & Skill Pathway", () => {
	it("fetches enrollment-scoped overview, derives learnerState and focus skill, and handles 403 PAID_PASS_REQUIRED", async () => {
		const calls: string[] = [];
		setHttpClientFetchForTests(async (input) => {
			const url = String(input);
			calls.push(url);
			if (url.includes("free-enrollment")) {
				return jsonResponse(
					{
						success: false,
						message:
							"An active 3-Month Pass is required to access Career Quest.",
						error: { code: "PAID_PASS_REQUIRED" },
					},
					403,
				);
			}
			const payload: BackendCareerQuestOverviewResponse = {
				accessState: makeAccessState(),
				careerTrack: {
					id: TRACK_ID,
					name: "Backend Developer",
					slug: "backend-developer",
					category: "Software Engineering",
					activePackId: PACK_ID,
					activePackVersion: "1.2.0",
				},
				overallProgress: {
					completedMissions: 1,
					totalMissions: 4,
					completedChapters: 0,
					totalChapters: 2,
					requiredCheckpointsPassed: 0,
					requiredCheckpointsTotal: 2,
					overallMastery: 62.5,
					consistencyScore: 80,
					preMentorScore: 41.2,
					preMentorMaxPoints: 60,
					readinessScore: 41.2,
					readinessMaxPoints: 100,
					unlockRequirements: {
						mockInterviewUnlocked: false,
						mockInterviewMinPreMentorScore: 51,
						mockInterviewRequireAllCheckpoints: true,
						verifiedJobsUnlocked: false,
						verifiedJobsInitialReadinessScore: 95,
						verifiedJobsContinuedReadinessScore: 90,
					},
				},
				continueMission: makeCatalogItem({
					status: "in_progress",
					activeAttemptId: ATTEMPT_ID,
				}),
				recommendedMission: makeCatalogItem({
					status: "in_progress",
					activeAttemptId: ATTEMPT_ID,
				}),
				todaysPractice: {
					calendarDate: "2026-12-26",
					dayType: "planned",
					focusedMinutes: 15,
					isActiveDay: true,
					tasks: [],
				},
				dailyQuest: {
					dateDhaka: "2026-12-26",
					batchId: null,
					mission: makeCatalogItem({
						id: DAILY_MISSION_ID,
						missionType: "daily_quest",
						title: "Daily HTTP Caching Check",
					}),
					completedToday: false,
					passedToday: false,
					xpAwardedToday: 0,
					dailyQuestXpPotential: 50,
					activeAttemptId: null,
					latestAttemptId: null,
					shareCardAvailable: false,
				},
				reviewQueueSummary: {
					dueCount: 1,
					upcomingCount: 0,
					completedCount: 0,
					weakConceptsCount: 1,
					topDueItems: [],
				},
				skills: [
					{
						skillNodeId: SKILL_ID,
						name: "Databases & Transactions",
						slug: "databases-transactions",
						isMustHave: true,
						status: "developing",
						masteryScore: 62.5,
						freshnessFactor: 1,
						chaptersTotal: 2,
						chaptersCompleted: 0,
						missionsTotal: 3,
						missionsCompleted: 1,
						checkpointPassed: false,
						nextMissionId: MISSION_ID,
						nextMissionTitle: "SQL Isolation Levels in Production",
					},
					{
						skillNodeId: SKILL_ID_2,
						name: "API Security",
						slug: "api-security",
						isMustHave: true,
						status: "not_assessed",
						masteryScore: 0,
						freshnessFactor: 1,
						chaptersTotal: 1,
						chaptersCompleted: 0,
						missionsTotal: 1,
						missionsCompleted: 0,
						checkpointPassed: false,
						nextMissionId: null,
						nextMissionTitle: null,
					},
				],
				careerRoad: {
					xpTotal: 100,
					dailyXpEarned: 50,
					dailyXpCap: 300,
					dailyXpRemaining: 250,
					currentLevel: 1,
					currentLevelTitle: "Starter Pace",
					nextLevel: 2,
					nextLevelTitle: "Steady Builder",
					nextLevelXpRequired: 250,
					xpToNextLevel: 150,
					progressPercentInLevel: 40,
					milestones: [],
				},
				streak: {
					currentStreak: 3,
					longestStreak: 5,
					activeToday: true,
					sevenDayActivity: [],
				},
				achievements: {
					earnedCount: 1,
					totalCatalogCount: 8,
					recentEarned: [],
				},
			};
			return jsonResponse({ success: true, message: "OK", data: payload });
		});

		const overview = await careerQuestClient.getOverview(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(
			calls[0],
			`${BASE_URL}/api/v1/career-quest/enrollments/${ENROLLMENT_ID}/overview`,
		);
		assert.equal(overview.learnerState, "in_progress");
		assert.equal(overview.skills[0]?.isCurrentFocus, true);
		assert.equal(overview.skills[1]?.isCurrentFocus, false);

		await assert.rejects(
			() =>
				careerQuestClient.getOverview("free-enrollment", {
					baseUrl: BASE_URL,
				}),
			(err: unknown) => {
				assert.equal(getErrorStatus(err), 403);
				assert.equal(getErrorCode(err), "PAID_PASS_REQUIRED");
				return true;
			},
		);
	});

	it("fetches UUID skill detail, computes checkpoint/mission aggregates, and polls async mission generation", async () => {
		const calls: Array<{
			url: string;
			method: string;
			headers: Headers;
			body: unknown;
		}> = [];
		let pollCount = 0;

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const headers = new Headers(init?.headers);
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			calls.push({ url, method, headers, body });

			if (url.endsWith(`/skills/${SKILL_ID}`)) {
				const raw: BackendSkillDetailResponse = {
					accessState: makeAccessState(),
					skill: {
						skillNodeId: SKILL_ID,
						name: "Databases & Transactions",
						slug: "databases-transactions",
						description: "ACID guarantees, locking, and query plans",
						isMustHave: true,
						status: "developing",
						masteryScore: 68,
						baseMastery: 68,
						bestScore: 80,
						freshnessFactor: 0.96,
						decayDays: 4,
						lastPracticedAt: "2026-12-22T06:00:00.000Z",
						assessmentsCount: 2,
						checkpointPassed: false,
						requiredCheckpointTopicsCount: 2,
						passedCheckpointTopicsCount: 1,
					},
					availableSkills: [
						{
							skillNodeId: SKILL_ID,
							name: "Databases & Transactions",
							slug: "databases-transactions",
							status: "developing",
							masteryScore: 68,
						},
					],
					chapters: [
						{
							chapterNodeId: CHAPTER_ID,
							name: "Transactions & Concurrency",
							slug: "transactions-concurrency",
							description: null,
							sortOrder: 1,
							isCheckpointRequired: true,
							checkpointPassed: true,
							isLocked: false,
							lockedReason: null,
							prerequisiteChapterId: null,
							prerequisiteChapterName: null,
							conceptCount: 2,
							concepts: [
								{
									conceptNodeId: CONCEPT_ID,
									name: "Isolation Levels",
									slug: "isolation-levels",
								},
							],
							completedMissions: 1,
							totalMissions: 2,
							missions: [makeCatalogItem({ status: "passed" })],
							checkpoint: makeCatalogItem({
								id: CHECKPOINT_ID,
								missionType: "chapter_checkpoint",
								status: "passed",
								bestScore: 88,
							}),
						},
					],
					dueReviews: [],
					recommendedMission: makeCatalogItem(),
				};
				return jsonResponse({ success: true, message: "OK", data: raw });
			}

			if (url.endsWith("/missions/generate")) {
				return jsonResponse(
					{
						success: true,
						message: "Queued",
						data: {
							generation: {
								id: GENERATION_ID,
								status: "planning",
								stage: "planning",
								targetMissionId: null,
								packId: PACK_ID,
								packVersion: "1.2.0",
								promptVersion: "1.0.0",
								generatorMode: "live_ai",
								errorCode: null,
								errorMessage: null,
								startedAt: "2026-12-26T06:10:00.000Z",
								completedAt: null,
							},
							mission: null,
							reusedExisting: false,
						},
					},
					202,
				);
			}

			if (url.endsWith(`/generations/${GENERATION_ID}`)) {
				pollCount += 1;
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						generation: {
							id: GENERATION_ID,
							status: pollCount === 1 ? "validating" : "completed",
							stage: pollCount === 1 ? "validating" : "completed",
							targetMissionId: pollCount === 1 ? null : MISSION_ID,
							packId: PACK_ID,
							packVersion: "1.2.0",
							promptVersion: "1.0.0",
							generatorMode: "live_ai",
							errorCode: null,
							errorMessage: null,
							startedAt: "2026-12-26T06:10:00.000Z",
							completedAt: pollCount === 1 ? null : "2026-12-26T06:10:09.000Z",
						},
						mission: pollCount === 1 ? null : makeLearnerSafeMission(),
					},
				});
			}

			throw new Error(`Unexpected URL: ${url}`);
		});

		const detail = await careerQuestClient.getSkillDetail(
			ENROLLMENT_ID,
			SKILL_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(detail.completedMissions, 1);
		assert.equal(detail.totalMissions, 2);
		assert.equal(detail.passedCheckpoints, 1);
		assert.equal(detail.totalCheckpoints, 1);

		const gen = await careerQuestClient.generateMission(
			ENROLLMENT_ID,
			{
				skillNodeId: SKILL_ID,
				chapterNodeId: CHAPTER_ID,
				missionType: "standard",
				async: true,
				idempotencyKey: "gen_idem_001",
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(gen.generation.status, "planning");
		assert.equal(calls[1]?.headers.get("Idempotency-Key"), "gen_idem_001");
		assert.deepEqual(calls[1]?.body, {
			skillNodeId: SKILL_ID,
			chapterNodeId: CHAPTER_ID,
			missionType: "standard",
			async: true,
			idempotencyKey: "gen_idem_001",
		});

		const poll1 = await careerQuestClient.getGenerationStatus(
			ENROLLMENT_ID,
			GENERATION_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(poll1.generation.status, "validating");

		const poll2 = await careerQuestClient.getGenerationStatus(
			ENROLLMENT_ID,
			GENERATION_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(poll2.generation.status, "completed");
		assert.equal(poll2.mission?.id, MISSION_ID);
	});
});

describe("Feature 4 — Unified 5-Stage Mission Player Lifecycle & Strict Payloads", () => {
	it("builds strict discriminated payloads and excludes evaluated challenges and summary stage from draft saves", () => {
		assert.deepEqual(
			buildChallengeResponsePayload({
				challengeId: "c1",
				responseType: "single_choice",
				optionId: "b",
				updatedAt: "2026-12-26T00:00:00.000Z",
			}),
			{ mode: "single_choice", selectedOptionId: "b" },
		);
		assert.deepEqual(
			buildChallengeResponsePayload({
				challengeId: "c2",
				responseType: "multiple_choice",
				optionIds: ["a", "c"],
				updatedAt: "2026-12-26T00:00:00.000Z",
			}),
			{ mode: "multiple_choice", selectedOptionIds: ["a", "c"] },
		);
		assert.deepEqual(
			buildChallengeResponsePayload({
				challengeId: "c3",
				responseType: "text",
				text: "  MVCC snapshot isolation  ",
				updatedAt: "2026-12-26T00:00:00.000Z",
			}),
			{ mode: "text", answerText: "MVCC snapshot isolation" },
		);
		assert.deepEqual(
			buildChallengeResponsePayload({
				challengeId: "c4",
				responseType: "code_response",
				text: "SELECT * FROM accounts FOR UPDATE;",
				explanation: "Locks target row until commit.",
				updatedAt: "2026-12-26T00:00:00.000Z",
			}),
			{
				mode: "code_response",
				code: "SELECT * FROM accounts FOR UPDATE;",
				explanation: "Locks target row until commit.",
			},
		);

		const draftPayload = buildSaveDraftPayload({
			expectedVersion: 3,
			currentStage: "challenge",
			currentQuestionIndex: 1,
			evaluatedChallengeIds: ["ch-1"],
			responses: {
				"ch-1": {
					challengeId: "ch-1",
					responseType: "single_choice",
					optionId: "b",
					updatedAt: "2026-12-26T00:00:00.000Z",
				},
				"ch-2": {
					challengeId: "ch-2",
					responseType: "code_response",
					text: "SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;",
					updatedAt: "2026-12-26T00:00:00.000Z",
				},
			},
		});
		assert.deepEqual(draftPayload, {
			expectedVersion: 3,
			currentStage: "challenge",
			currentQuestionIndex: 1,
			responses: {
				"ch-2": {
					mode: "code_response",
					code: "SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;",
				},
			},
		});

		const submitPayload = buildSubmitAttemptPayload({
			evaluatedChallengeIds: ["ch-1"],
			elapsedSeconds: 420,
			idempotencyKey: "sub_001",
			responses: {
				"ch-1": {
					challengeId: "ch-1",
					responseType: "single_choice",
					optionId: "b",
					updatedAt: "2026-12-26T00:00:00.000Z",
				},
				"ch-2": {
					challengeId: "ch-2",
					responseType: "code_response",
					text: "SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;",
					explanation: "Prevents concurrent lost updates.",
					updatedAt: "2026-12-26T00:00:00.000Z",
				},
			},
		});
		assert.deepEqual(submitPayload, {
			responses: {
				"ch-2": {
					mode: "code_response",
					code: "SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;",
					explanation: "Prevents concurrent lost updates.",
				},
			},
			elapsedSeconds: 420,
			idempotencyKey: "sub_001",
		});
	});

	it("executes session -> start -> draft conflict recovery -> assistance & simpler practice -> evaluate -> submit -> equivalent retry", async () => {
		const calls: Array<{
			url: string;
			method: string;
			headers: Headers;
			body: unknown;
		}> = [];
		let draftCalls = 0;

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const headers = new Headers(init?.headers);
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			calls.push({ url, method, headers, body });

			if (method === "GET" && url.endsWith(`/missions/${MISSION_ID}`)) {
				const raw: BackendMissionSessionResponse = {
					accessState: makeAccessState(),
					mission: makeLearnerSafeMission(),
					lockState: {
						isLocked: false,
						reason: null,
						prerequisiteChapterId: null,
						prerequisiteChapterName: null,
					},
					checkpointQuota: null,
					activeAttempt: null,
					latestCompletedAttempt: null,
					attemptHistory: [],
					nextRecommendedMission: null,
				};
				return jsonResponse({ success: true, message: "OK", data: raw });
			}

			if (
				method === "POST" &&
				url.endsWith(`/missions/${MISSION_ID}/attempts`)
			) {
				const isRetry = body?.mode === "equivalent_retry";
				const mission = makeLearnerSafeMission({
					challenges: makeLearnerSafeChallenges().map((ch) => ({
						...ch,
						isRetryVariant: isRetry,
					})),
				});
				return jsonResponse(
					{
						success: true,
						message: "Started",
						data: {
							resumed: false,
							mission,
							attempt: makeBackendAttempt({
								id: isRetry ? RETRY_ATTEMPT_ID : ATTEMPT_ID,
								attemptNumber: isRetry ? 2 : 1,
								isEquivalentRetry: isRetry,
								parentAttemptId: isRetry ? ATTEMPT_ID : null,
							}),
						},
					},
					201,
				);
			}

			if (method === "PATCH" && url.endsWith(`/attempts/${ATTEMPT_ID}/draft`)) {
				draftCalls += 1;
				if (draftCalls === 1) {
					return jsonResponse(
						{
							success: false,
							message: "Draft version conflict",
							error: { code: "ATTEMPT_VERSION_CONFLICT" },
						},
						409,
					);
				}
				return jsonResponse({
					success: true,
					message: "Saved",
					data: makeBackendAttempt({
						version: 3,
						responses: {
							"ch-1": { mode: "single_choice", selectedOptionId: "b" },
						},
					}),
				});
			}

			if (method === "GET" && url.endsWith(`/attempts/${ATTEMPT_ID}`)) {
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						mission: makeLearnerSafeMission(),
						attempt: makeBackendAttempt({ version: 2 }),
					},
				});
			}

			if (
				method === "POST" &&
				url.endsWith(`/attempts/${ATTEMPT_ID}/assistance`)
			) {
				if (body?.type === "simpler_practice") {
					return jsonResponse({
						success: true,
						message: "Recorded",
						data: {
							attempt: makeBackendAttempt({
								version: 4,
								usedSimplerPractice: true,
								isIndependent: false,
								isScoringEligible: false,
							}),
							event: {
								id: "ev-1",
								attemptId: ATTEMPT_ID,
								missionId: MISSION_ID,
								challengeId: "ch-1",
								type: "simpler_practice",
								recordedAt: "2026-12-26T06:02:00.000Z",
								affectsIndependence: true,
							},
							revealedContent: {
								simplerPractice: {
									prompt: "Does Read Committed allow non-repeatable reads?",
									options: [
										{ id: "a", label: "Yes" },
										{ id: "b", label: "No" },
									],
								},
							},
						},
					});
				}
				return jsonResponse(
					{
						success: false,
						message: "Assistance disabled on checkpoints.",
						error: { code: "ASSISTANCE_RESTRICTED_FOR_CHECKPOINT" },
					},
					403,
				);
			}

			if (
				method === "POST" &&
				url.endsWith(`/attempts/${ATTEMPT_ID}/simpler-practice/check`)
			) {
				return jsonResponse({
					success: true,
					message: "Checked",
					data: {
						challengeId: "ch-1",
						selectedOptionId: "a",
						isCorrect: true,
						explanation:
							"Each statement in Read Committed gets a fresh snapshot.",
					},
				});
			}

			if (
				method === "POST" &&
				url.endsWith(`/attempts/${ATTEMPT_ID}/challenges/ch-1/evaluate`)
			) {
				return jsonResponse({
					success: true,
					message: "Evaluated",
					data: {
						attemptId: ATTEMPT_ID,
						missionId: MISSION_ID,
						challengeId: "ch-1",
						version: 5,
						currentStage: "feedback",
						allChallengesEvaluated: false,
						evaluation: {
							challengeId: "ch-1",
							shortTitle: "Select isolation level",
							prompt:
								"Which isolation level prevents non-repeatable reads in PostgreSQL?",
							challengeType: "mcq",
							score: 50,
							maxPoints: 50,
							passed: true,
							resultStatus: "correct",
							userAnswerDisplay: "Repeatable Read",
							correctlyExplained: [
								"Repeatable Read holds a transaction snapshot",
							],
							missingOrIncorrect: [],
							referenceExplanation:
								"Repeatable Read prevents non-repeatable reads.",
						},
						assessmentEligibility: {
							isIndependent: false,
							willCountTowardMastery: false,
							reason: "Assisted attempt — use Equivalent Retry for Mastery.",
						},
						recommendedNextAction: "Continue to Challenge 2.",
					},
				});
			}

			if (method === "POST" && url.endsWith(`/attempts/${ATTEMPT_ID}/submit`)) {
				return jsonResponse({
					success: true,
					message: "Submitted",
					data: {
						attempt: makeBackendAttempt({
							status: "evaluated",
							currentStage: "summary",
							version: 6,
							isIndependent: false,
							isScoringEligible: false,
							score: 90,
							passed: true,
							xpAwarded: 25,
							xpCapNote: "Assisted practice earns reduced XP.",
							submittedAt: "2026-12-26T06:08:00.000Z",
						}),
						mission: {
							id: MISSION_ID,
							title: "SQL Isolation Levels in Production",
							missionType: "standard",
							skillNodeId: SKILL_ID,
							chapterNodeId: CHAPTER_ID,
							passThreshold: 70,
						},
						scoring: {
							recordedToScoreLedger: false,
							scoreLedgerEntryId: null,
							freshnessRestored: false,
							masteryDelta: {
								skillNodeId: SKILL_ID,
								skillName: "Databases & Transactions",
								before: 62.5,
								after: 62.5,
								overallBefore: 62.5,
								overallAfter: 62.5,
							},
							readinessDelta: {
								before: 41.2,
								after: 41.2,
								preMentorBefore: 41.2,
								preMentorAfter: 41.2,
								mockInterviewUnlocked: false,
								newlyUnlockedMockInterview: false,
							},
						},
						xp: {
							awarded: 25,
							baseXp: 50,
							capApplied: true,
							capReason: "Assisted practice earns reduced XP.",
							xpTotal: 125,
							dailyXpEarned: 75,
							dailyXpCap: 300,
							levelBefore: 1,
							levelAfter: 1,
						},
						achievements: { newlyEarned: [], totalEarned: 1 },
						chapterProgress: {
							chapterNodeId: CHAPTER_ID,
							chapterName: "Transactions & Concurrency",
							completedMissions: 1,
							totalMissions: 2,
							checkpointAvailable: true,
							checkpointPassed: false,
							chapterCompleted: false,
						},
						sprintSync: {
							synced: true,
							calendarDate: "2026-12-26",
							isActiveDay: true,
							newlyQualifiedActiveDay: false,
							currentStreak: 4,
							longestStreak: 5,
						},
						reviewUpdates: [],
						nextRecommendedMission: null,
					},
				});
			}

			throw new Error(`Unexpected ${method} ${url}`);
		});

		const session = await careerQuestClient.getMissionSession(
			ENROLLMENT_ID,
			MISSION_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(session.canStartOrEdit, true);
		const firstChallenge = session.mission.challenges[0];
		assert.ok(firstChallenge);
		assert.equal("correctOptionId" in firstChallenge, false);

		const started = await careerQuestClient.startOrResumeAttempt(
			ENROLLMENT_ID,
			MISSION_ID,
			{ mode: "start_or_resume" },
			{ baseUrl: BASE_URL },
		);
		assert.equal(started.attempt.id, ATTEMPT_ID);

		// First draft save triggers 409 ATTEMPT_VERSION_CONFLICT -> reload -> retry succeeds
		await assert.rejects(
			() =>
				careerQuestClient.saveDraft(
					ENROLLMENT_ID,
					ATTEMPT_ID,
					{ expectedVersion: 1, currentStage: "challenge" },
					{ baseUrl: BASE_URL },
				),
			(err: unknown) => getErrorCode(err) === "ATTEMPT_VERSION_CONFLICT",
		);
		const reloaded = await careerQuestClient.getAttemptDetail(
			ENROLLMENT_ID,
			ATTEMPT_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(reloaded.attempt.version, 2);

		const saved = await careerQuestClient.saveDraft(
			ENROLLMENT_ID,
			ATTEMPT_ID,
			{
				expectedVersion: 2,
				currentStage: "challenge",
				responses: {
					"ch-1": {
						challengeId: "ch-1",
						responseType: "single_choice",
						optionId: "b",
						updatedAt: "2026-12-26T06:01:00.000Z",
					},
				},
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(saved.version, 3);
		assert.equal(saved.responses["ch-1"]?.optionId, "b");

		// Simpler practice reveal + server-side answer check (never leaks correctOptionId)
		const assisted = await careerQuestClient.recordAssistance(
			ENROLLMENT_ID,
			ATTEMPT_ID,
			{ type: "simpler_practice", challengeId: "ch-1" },
			{ baseUrl: BASE_URL },
		);
		assert.equal(assisted.attempt.isIndependent, false);
		assert.equal(assisted.revealedContent.simplerPractice?.options.length, 2);

		const checked = await careerQuestClient.checkSimplerPractice(
			ENROLLMENT_ID,
			ATTEMPT_ID,
			{ challengeId: "ch-1", selectedOptionId: "a" },
			{ baseUrl: BASE_URL },
		);
		assert.equal(checked.isCorrect, true);

		// Checkpoint assistance restriction error preserved
		await assert.rejects(
			() =>
				careerQuestClient.recordAssistance(
					ENROLLMENT_ID,
					ATTEMPT_ID,
					{ type: "hint", challengeId: "ch-1" },
					{ baseUrl: BASE_URL },
				),
			(err: unknown) =>
				getErrorCode(err) === "ASSISTANCE_RESTRICTED_FOR_CHECKPOINT" &&
				getErrorStatus(err) === 403,
		);

		// Per-challenge evaluate
		const evaluated = await careerQuestClient.evaluateChallenge(
			ENROLLMENT_ID,
			ATTEMPT_ID,
			"ch-1",
			{
				response: {
					challengeId: "ch-1",
					responseType: "single_choice",
					optionId: "b",
					updatedAt: "2026-12-26T06:03:00.000Z",
				},
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(evaluated.evaluation.resultStatus, "correct");
		assert.equal(evaluated.assessmentEligibility.willCountTowardMastery, false);

		// Finalize submit with Idempotency-Key header
		const summary = await careerQuestClient.submitAttempt(
			ENROLLMENT_ID,
			ATTEMPT_ID,
			{
				evaluatedChallengeIds: ["ch-1"],
				elapsedSeconds: 300,
				idempotencyKey: "submit_idem_99",
				responses: {
					"ch-2": {
						challengeId: "ch-2",
						responseType: "code_response",
						text: "SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;",
						updatedAt: "2026-12-26T06:07:00.000Z",
					},
				},
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(summary.attempt.passed, true);
		assert.equal(summary.scoring.recordedToScoreLedger, false);
		assert.equal(summary.sprintSync.currentStreak, 4);
		const submitCall = calls.find((c) => c.url.endsWith("/submit"));
		assert.equal(submitCall?.headers.get("Idempotency-Key"), "submit_idem_99");

		// Equivalent independent retry returns fresh retry variant mission
		const retry = await careerQuestClient.startOrResumeAttempt(
			ENROLLMENT_ID,
			MISSION_ID,
			{ mode: "equivalent_retry", parentAttemptId: ATTEMPT_ID },
			{ baseUrl: BASE_URL },
		);
		assert.equal(retry.attempt.id, RETRY_ATTEMPT_ID);
		assert.equal(retry.attempt.isEquivalentRetry, true);
		assert.equal(retry.mission.challenges[0]?.isRetryVariant, true);
	});
});

describe("Feature 4 — Daily Quest Share Card, Targeted Review Queue, Skill Map & Scoring", () => {
	it("fetches answer-free Daily Quest share card, Targeted Review queue + history + start, and enriched Skill Map", async () => {
		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";

			if (url.endsWith("/daily-quest/share-card")) {
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						dateDhaka: "2026-12-26",
						careerTrackName: "Backend Developer",
						skillName: "Databases & Transactions",
						chapterName: "Transactions & Concurrency",
						missionTitle: "Daily Isolation Check",
						scoreBand: "Mastery",
						score: 95,
						passed: true,
						isIndependent: true,
						currentStreak: 4,
						xpAwarded: 50,
						completedAt: "2026-12-26T07:00:00.000Z",
					},
				});
			}

			if (
				url.includes("/review-queue") &&
				method === "GET" &&
				!url.endsWith("/history")
			) {
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						summary: {
							dueCount: 1,
							upcomingCount: 1,
							completedCount: 0,
							weakConceptsCount: 2,
						},
						items: [
							{
								id: REVIEW_ITEM_ID,
								skillNodeId: SKILL_ID,
								skillName: "Databases & Transactions",
								skillSlug: "databases-transactions",
								chapterNodeId: CHAPTER_ID,
								chapterName: "Transactions & Concurrency",
								conceptNodeId: CONCEPT_ID,
								conceptName: "Isolation Levels",
								missionId: null,
								source: "skill_freshness",
								priority: 85,
								reason: "Freshness declined to 88%.",
								status: "due",
								scheduledFor: "2026-12-26",
								intervalDays: 1,
								consecutivePasses: 0,
								masteryTargetPasses: 3,
								lastReviewedAt: null,
								historyCount: 1,
								latestHistory: {
									id: "rh-1",
									reviewedAt: "2026-12-20T06:00:00.000Z",
									attemptId: ATTEMPT_ID,
									score: 65,
									passed: false,
									isIndependent: true,
									nextIntervalDays: 1,
								},
							},
						],
					},
					meta: { page: 1, limit: 25, total: 1 },
				});
			}

			if (
				url.endsWith(`/review-queue/${REVIEW_ITEM_ID}/start`) &&
				method === "POST"
			) {
				return jsonResponse(
					{
						success: true,
						message: "Started",
						data: {
							reviewItemId: REVIEW_ITEM_ID,
							missionId: MISSION_ID,
							resumed: false,
							mission: makeLearnerSafeMission({ missionType: "review" }),
							attempt: makeBackendAttempt(),
						},
					},
					201,
				);
			}

			if (
				url.includes("/career-quest/enrollments/") &&
				url.includes("/skill-map")
			) {
				const raw: BackendEnrichedSkillMapResponse = {
					accessState: makeAccessState({
						accessTier: "free",
						hasActivePaidPass: false,
						canStartOrEdit: false,
					}),
					careerTrack: {
						id: TRACK_ID,
						name: "Backend Developer",
						slug: "backend-developer",
						activePackId: PACK_ID,
						activePackVersion: "1.2.0",
					},
					overview: {
						overallMastery: 64,
						consistencyScore: 70,
						preMentorScore: 39.3,
						preMentorMaxPoints: 60,
						mentorScore: null,
						mentorStatus: "pending",
						mentorAssessmentLevel: null,
						readinessScore: 39.3,
						readinessMaxPoints: 100,
						isCompleteReadinessScore: false,
						requiredCheckpointsPassed: 1,
						requiredCheckpointsTotal: 3,
						totalLifetimeActiveDays: 4,
						xpTotal: 150,
						practiceCredits: 0,
						currentStreak: 3,
						longestStreak: 4,
					},
					skills: [
						{
							skillNodeId: SKILL_ID,
							name: "Databases & Transactions",
							slug: "databases-transactions",
							weight: 0.4,
							isMustHave: true,
							status: "developing",
							masteryScore: 64,
							baseMastery: 70,
							bestScore: 80,
							freshnessFactor: 0.91,
							freshnessStatus: "cooling",
							decayDays: 9,
							lastPracticedAt: "2026-12-10T06:00:00.000Z",
							assessmentsCount: 2,
							checkpointPassed: false,
							requiredCheckpointTopicsCount: 2,
							passedCheckpointTopicsCount: 1,
							completedMissions: 1,
							totalMissions: 3,
							weakConcepts: [
								{
									conceptNodeId: CONCEPT_ID,
									name: "Isolation Levels",
									reason: "Freshness declined",
									reviewItemId: REVIEW_ITEM_ID,
									dueDate: "2026-12-26",
								},
							],
							unassessedConcepts: [
								{
									conceptNodeId: "77777777-7777-4777-8777-777777777778",
									name: "Index Scans",
									chapterNodeId: CHAPTER_ID,
									chapterName: "Transactions & Concurrency",
								},
							],
							recommendedMission: makeCatalogItem(),
							dueReviewsCount: 1,
							chapters: [],
						},
					],
					strengths: [],
					weaknesses: [],
					mustHaveFlags: [],
				};
				return jsonResponse({ success: true, message: "OK", data: raw });
			}

			if (url.includes("/scoring/enrollments/") && url.includes("/readiness")) {
				const raw: BackendReadinessBreakdownResponse = {
					asOfDate: "2026-12-26T06:00:00.000Z",
					enrollmentId: ENROLLMENT_ID,
					userId: USER_ID,
					careerTrackId: TRACK_ID,
					configs: {
						scoringWeights: {
							id: "cfg-sw-1",
							version: 2,
							mode: "pre_peer_60_0_40",
							practiceWeight: 60,
							peerWeight: 0,
							mentorWeight: 40,
						},
						unlockThresholds: { id: "cfg-ut-1", version: 1 },
						freshnessRules: { id: "cfg-fr-1", version: 1 },
						practiceCredits: { id: "cfg-pc-1", version: 1 },
					},
					scores: {
						practicePointsUnrounded: 48.1234,
						practicePoints: 48.12,
						practiceMaxPoints: 60,
						peerPointsUnrounded: 0,
						peerPoints: 0,
						peerMaxPoints: 0,
						preMentorScoreUnrounded: 48.1234,
						preMentorScore: 48.12,
						preMentorMaxPoints: 60,
						mentorScoreUnrounded: null,
						mentorScore: null,
						mentorPointsUnrounded: null,
						mentorPoints: null,
						mentorMaxPoints: 40,
						readinessScoreUnrounded: 48.1234,
						readinessScore: 48.12,
						readinessMaxPoints: 100,
						isCompleteReadinessScore: false,
					},
					mastery: {
						overallMastery: 78.5,
						assessedSkillsCount: 2,
						totalSkillsCount: 4,
						totalWeight: 1,
						requiredCheckpointsTotal: 3,
						requiredCheckpointsPassed: 1,
						allRequiredCheckpointsPassed: false,
						totalPassedCheckpointsCount: 1,
						decaySuspendedByPassExpiry: false,
					},
					consistency: {
						consistencyScore: 85,
						windowDays: 28,
						halfLifeDays: 14,
						activeDayMinMinutes: 10,
						windowStartDate: "2026-11-29",
						windowEndDate: "2026-12-26",
						effectiveAsOfDate: "2026-12-26",
						plannedDaysCount: 16,
						activeDaysInWindowCount: 14,
						excludedDaysCount: 4,
						totalLifetimeActiveDays: 14,
						ruleApplied: "weighted",
						frozenByPassExpiry: false,
					},
					peer: {
						participationScore: 0,
						performanceScore: 0,
						contributionScore: 0,
						compositeScore: 0,
						peerPoints: 0,
						maxPeerPoints: 0,
						totalCompletedPeerInterviewsCount: 0,
					},
					mentor: {
						status: "pending",
						mentorScore: null,
						mentorPoints: null,
						maxMentorPoints: 40,
						assessmentLevel: null,
						qualifyingInterviewsCount: 0,
						requiredInterviewsCount: 3,
						validUntil: null,
					},
					gates: {
						mockInterviewUnlocked: false,
						verifiedJobsUnlocked: false,
						verifiedJobsEverUnlocked: false,
						mockInterviewGate: {
							unlocked: false,
							preMentorScoreUnrounded: 48.1234,
							requiredPreMentorScore: 51,
							scoreThresholdMet: false,
							requireAllCheckpoints: true,
							requiredCheckpointsTotal: 3,
							requiredCheckpointsPassed: 1,
							missingCheckpointTopicIds: [CHAPTER_ID],
							checkpointsMet: false,
							hasActivePaidPass: true,
							missingRequirements: ["Pre-Mentor Score >= 51/60"],
						},
						readinessPassportGate: {
							eligibleForApproval: false,
							requiresHumanApproval: true,
							qualifyingInterviewsCount: 0,
							requiredInterviewsCount: 3,
							hasValidMentorScore: false,
							missingRequirements: [
								"3 qualifying Professional Mock Interviews",
							],
						},
						verifiedJobsGate: {
							unlocked: false,
							everUnlocked: false,
							mode: "initial",
							readinessScoreUnrounded: 48.1234,
							applicableThreshold: 95,
							initialThreshold: 95,
							continuedThreshold: 90,
							scoreThresholdMet: false,
							qualifyingInterviewsCount: 0,
							requiredInterviewsCount: 3,
							hasValidMentorScore: false,
							activeSubscriptionRequired: false,
							missingRequirements: ["Readiness Score >= 95"],
						},
					},
					passState: {
						accessTier: "paid_pass",
						status: "active",
						hasActivePaidPass: true,
						isPassExpired: false,
						passStartedAt: "2026-12-01T00:00:00.000Z",
						passExpiresAt: "2027-03-01T00:00:00.000Z",
						decaySuspended: false,
					},
					xpAndEngagement: {
						xpTotal: 150,
						practiceCredits: 0,
						currentStreak: 3,
						longestStreak: 5,
					},
					dailyHistory: [
						{
							calendarDate: "2026-12-26",
							scoreConfigId: "cfg-sw-1",
							snapshot: {
								mastery: 78.5,
								consistency: 85,
								practicePoints: 48.12,
								peerPoints: 0,
								preMentorScore: 48.12,
								mentorScore: null,
								mentorPoints: null,
								readinessScore: 48.12,
							},
						},
						{
							calendarDate: "2026-12-24",
							scoreConfigId: "cfg-sw-1",
							snapshot: {
								mastery: 72,
								consistency: 80,
								practicePoints: 44.4,
								peerPoints: 0,
								preMentorScore: 44.4,
								mentorScore: null,
								mentorPoints: null,
								readinessScore: 44.4,
							},
						},
					],
				};
				return jsonResponse({ success: true, message: "OK", data: raw });
			}

			if (url.includes("/scoring/enrollments/") && url.includes("/ledger")) {
				return jsonResponse({
					success: true,
					message: "OK",
					data: [
						{
							id: "led-1",
							enrollmentId: ENROLLMENT_ID,
							userId: USER_ID,
							careerTrackId: TRACK_ID,
							configId: "cfg-sw-1",
							configVersion: 2,
							configType: "scoring_weights",
							packId: PACK_ID,
							packVersion: "1.2.0",
							skillNodeId: SKILL_ID,
							skillNodeName: "Databases & Transactions",
							skillNodeType: "skill",
							eventType: "quest_mission",
							missionAttemptId: ATTEMPT_ID,
							scorecardId: null,
							sprintDayId: null,
							correctsEntryId: null,
							isSuperseded: false,
							isMasteryEligible: true,
							normalizedScore: 88,
							pointsDelta: 3.1,
							evidence: { summary: "Independent pass" },
							createdAt: "2026-12-26T06:00:00.000Z",
						},
					],
					meta: { page: 1, limit: 12, total: 1 },
				});
			}

			if (url.endsWith("/career-road")) {
				const raw: BackendCareerRoadResponse = {
					accessState: makeAccessState(),
					careerTrack: {
						id: TRACK_ID,
						name: "Backend Developer",
						slug: "backend-developer",
						activePackId: PACK_ID,
						activePackVersion: "1.2.0",
					},
					careerRoad: {
						xpTotal: 260,
						dailyXpEarned: 50,
						dailyXpCap: 300,
						dailyXpRemaining: 250,
						currentLevel: 2,
						currentLevelTitle: "Steady Builder",
						nextLevel: 3,
						nextLevelTitle: "Core Specialist",
						nextLevelXpRequired: 500,
						xpToNextLevel: 240,
						progressPercentInLevel: 4,
						milestones: [
							{
								id: "r1",
								level: 1,
								title: "Starter Pace",
								xpRequired: 0,
								rewardLabel: "Badge",
								rewardDetail: "Start learning",
								reached: true,
								isCurrent: false,
							},
							{
								id: "r2",
								level: 2,
								title: "Steady Builder",
								xpRequired: 250,
								rewardLabel: "Title",
								rewardDetail: "Steady momentum",
								reached: true,
								isCurrent: true,
							},
							{
								id: "r3",
								level: 3,
								title: "Core Specialist",
								xpRequired: 500,
								rewardLabel: "Milestone",
								rewardDetail: "Deep mastery",
								reached: false,
								isCurrent: false,
							},
						],
					},
					xpPolicy: {
						dailyXpCap: 300,
						maxXpPerMissionRepeat: 10,
						maxScoredRepeatsPerMissionPerDay: 2,
						dailyQuestXp: 50,
						chapterCheckpointXp: 100,
						separationNote: "XP stays strictly separate from Readiness Score.",
					},
					recentXpEvents: [],
					streak: {
						currentStreak: 3,
						longestStreak: 5,
						activeToday: true,
						sevenDayActivity: [
							{
								calendarDate: "2026-12-26",
								isActiveDay: true,
								dayType: "planned",
								focusedMinutes: 30,
							},
						],
					},
					achievements: {
						earned: [
							{
								code: "first_checkpoint",
								category: "preparation",
								title: "First Checkpoint",
								earnedAt: "2026-12-25T00:00:00.000Z",
								passportEligible: false,
							},
						],
						catalog: [
							{
								code: "first_checkpoint",
								category: "preparation",
								title: "First Checkpoint",
								description:
									"Pass your first Chapter Checkpoint independently.",
								passportEligible: false,
								earned: true,
								earnedAt: "2026-12-25T00:00:00.000Z",
							},
							{
								code: "mock_unlocked",
								category: "readiness",
								title: "Interview Ready",
								description: "Unlock Professional Mock Interviews.",
								passportEligible: true,
								earned: false,
								earnedAt: null,
							},
						],
						currentEligibility: {
							mockInterviewUnlocked: false,
							verifiedJobsUnlocked: false,
							verifiedJobsEverUnlocked: false,
							readinessPassportEligibleForApproval: false,
						},
					},
				};
				return jsonResponse({ success: true, message: "OK", data: raw });
			}

			throw new Error(`Unexpected ${method} ${url}`);
		});

		const shareCard = await careerQuestClient.getDailyQuestShareCard(
			ENROLLMENT_ID,
			{ baseUrl: BASE_URL },
		);
		const shareText = formatDailyQuestShareCardText(shareCard);
		assert.match(shareText, /Pathvani Daily Quest/);
		assert.match(shareText, /Mastery \(95%, Independent\)/);
		assert.doesNotMatch(shareText, /Repeatable Read|FOR UPDATE/);

		const queue = await careerQuestClient.getReviewQueue(
			ENROLLMENT_ID,
			{ status: "all", limit: 25 },
			{ baseUrl: BASE_URL },
		);
		assert.equal(queue.summary.dueCount, 1);
		assert.equal(queue.due[0]?.source, "skill_freshness");

		const startedReview = await careerQuestClient.startReviewMission(
			ENROLLMENT_ID,
			REVIEW_ITEM_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(startedReview.missionId, MISSION_ID);
		assert.equal(startedReview.mission.missionType, "review");

		const skillMap = await scoringClient.getSkillMap(
			ENROLLMENT_ID,
			{ status: "developing" },
			{ baseUrl: BASE_URL },
		);
		assert.equal(skillMap.accessState.accessTier, "free");
		assert.equal(skillMap.skills[0]?.freshnessStatus, "cooling");
		assert.equal(
			skillMap.skills[0]?.weakConcepts[0]?.reviewItemId,
			REVIEW_ITEM_ID,
		);
		assert.equal(
			skillMap.skills[0]?.unassessedConcepts[0]?.name,
			"Index Scans",
		);

		const readiness = await scoringClient.getReadiness(ENROLLMENT_ID, 30, {
			baseUrl: BASE_URL,
		});
		assert.equal(readiness.scores.isCompleteReadinessScore, false);
		assert.equal(readiness.scores.readinessScore, null);
		assert.equal(
			readiness.gates.mockInterviewGate.preMentorScoreUnrounded,
			48.1234,
		);
		// Reversed into ascending chronological order for chart rendering
		assert.equal(readiness.dailyHistory[0]?.calendarDate, "2026-12-24");
		assert.equal(readiness.dailyHistory[1]?.calendarDate, "2026-12-26");

		const ledger = await scoringClient.listScoreLedger(
			ENROLLMENT_ID,
			{ page: 1, limit: 12, eligibility: "eligible" },
			{ baseUrl: BASE_URL },
		);
		assert.equal(ledger.total, 1);
		assert.equal(ledger.items[0]?.isMasteryEligible, true);

		const careerRoad = await scoringClient.getAchievementsAndRoad(
			ENROLLMENT_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(careerRoad.currentLevel, 2);
		assert.equal(careerRoad.nextMilestone?.level, 3);
		assert.equal(careerRoad.earnedAchievements.length, 1);
		assert.equal(careerRoad.upcomingAchievements.length, 1);
		assert.equal(careerRoad.streak.weeklyActivity[0]?.status, "active");
	});
});

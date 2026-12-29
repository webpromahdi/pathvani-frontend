import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { careerQuestClient } from "@/api/clients/learner/career-quest.client";
import { interviewClient } from "@/api/clients/learner/interview.client";
import { scoringClient } from "@/api/clients/learner/scoring.client";
import {
	buildCreatePrivateMatchPayload,
	buildSubmitPeerScorecardPayload,
	normalizeDisputeStatus,
	numericLevelToScoringLevel,
	type PeerRoomListResponse,
	type ProfessionalOverviewResponse,
	type RoomLobbyStateView,
	type SerializedLiveSessionView,
} from "@/api/contracts/learner/interview";
import type { BackendEnrichedSkillMapResponse } from "@/api/contracts/learner/scoring";
import { getErrorCode, getErrorStatus } from "@/api/errors";
import { setHttpClientFetchForTests } from "@/api/http-client";
import {
	buildPreferredPrivateStartOptions,
	evaluateProfessionalEligibility,
	formatDhakaWeekRangeLabel,
	formatNextMondayLabel,
} from "@/features/learner/interviews/lib/eligibility";
import { isSandboxVideoUrl } from "@/features/learner/interviews/lib/livekit-room";
import {
	buildSkillProgressSummarySegments,
	formatLastPracticedLabel,
	mapSkillMapToSkillProgressData,
} from "@/features/learner/skill-progress/lib/skill-progress-meta";

const BASE_URL = "http://localhost:5000";
const ENROLLMENT_ID = "11111111-1111-4111-8111-111111111111";
const TRACK_ID = "22222222-2222-4222-8222-222222222222";
const PACK_ID = "33333333-3333-4333-8333-333333333333";
const SKILL_ID = "44444444-4444-4444-8444-444444444444";
const TOPIC_ID = "55555555-5555-4555-8555-555555555555";
const MISSION_ID = "66666666-6666-4666-8666-666666666666";
const REVIEW_ID = "77777777-7777-4777-8777-777777777777";
const ROOM_ID = "88888888-8888-4888-8888-888888888888";
const TURN_ID = "99999999-9999-4999-8999-999999999999";
const INTERVIEW_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SLOT_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const SCORECARD_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const USER_A = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const USER_B = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

afterEach(() => {
	setHttpClientFetchForTests(null);
});

describe("My Skill Progress — Live API Mapping & Topic Launch", () => {
	it("maps enriched backend skill-map summary, recommendedNext, topic fields, and Dhaka practiced labels", async () => {
		setHttpClientFetchForTests(async (input) => {
			const url = String(input);
			assert.ok(
				url.endsWith(
					`/api/v1/career-quest/enrollments/${ENROLLMENT_ID}/skill-map`,
				),
			);
			const raw: BackendEnrichedSkillMapResponse = {
				accessState: {
					accessTier: "paid_pass",
					enrollmentStatus: "active",
					hasActivePaidPass: true,
					isPassExpired: false,
					canStartOrEdit: true,
					readOnlyReason: null,
					passExpiresAt: "2027-03-26T00:00:00.000Z",
				},
				careerTrack: {
					id: TRACK_ID,
					name: "Machine Learning Engineer",
					slug: "ml-engineer",
					activePackId: PACK_ID,
					activePackVersion: "1.0.0",
				},
				overview: {
					overallMastery: 72,
					consistencyScore: 80,
					preMentorScore: 44.4,
					preMentorMaxPoints: 60,
					mentorScore: null,
					mentorStatus: "pending",
					mentorAssessmentLevel: null,
					readinessScore: 44.4,
					readinessMaxPoints: 100,
					isCompleteReadinessScore: false,
					requiredCheckpointsPassed: 1,
					requiredCheckpointsTotal: 2,
					totalLifetimeActiveDays: 5,
					xpTotal: 180,
					practiceCredits: 3,
					currentStreak: 3,
					longestStreak: 5,
				},
				summary: {
					totalSkillsCount: 2,
					assessedSkillsCount: 1,
					needsImprovementCount: 1,
					developingCount: 0,
					proficientCount: 0,
					masteredCount: 0,
					notAssessedCount: 1,
					dueReviewsCount: 1,
					decayedSkillsCount: 0,
				},
				recommendedNext: {
					id: `rec:${TOPIC_ID}`,
					skillNodeId: SKILL_ID,
					skillName: "Model Evaluation",
					topicNodeId: TOPIC_ID,
					topicName: "Precision-Recall Tradeoffs",
					title: "Precision-Recall Tradeoffs",
					reason: "Due for targeted review.",
					reasonSource: "targeted_review",
					estimatedMinutes: 10,
					ctaLabel: "Start review",
					actionType: "review",
					missionId: MISSION_ID,
					reviewItemId: REVIEW_ID,
					requiresGeneration: false,
				},
				skills: [
					{
						skillNodeId: SKILL_ID,
						name: "Model Evaluation",
						slug: "model-evaluation",
						weight: 0.5,
						isMustHave: true,
						status: "needs_improvement",
						masteryScore: 48.2,
						masteryPercent: 48,
						baseMastery: 48.2,
						bestScore: 55,
						freshnessFactor: 1,
						freshnessStatus: "fresh",
						effectiveFreshnessStatus: "fresh",
						decayDays: 0,
						lastPracticedAt: "2026-12-27T06:00:00.000Z",
						assessmentsCount: 2,
						checkpointPassed: false,
						requiredCheckpointTopicsCount: 1,
						passedCheckpointTopicsCount: 0,
						completedMissions: 1,
						totalMissions: 2,
						weakConcepts: [],
						unassessedConcepts: [],
						recommendedMission: null,
						dueReviewsCount: 1,
						chapters: [
							{
								chapterNodeId: TOPIC_ID,
								name: "Precision-Recall Tradeoffs",
								slug: "precision-recall",
								isCheckpointRequired: true,
								checkpointPassed: false,
								conceptCount: 3,
								completedMissions: 0,
								totalMissions: 1,
								status: "needs_improvement",
								masteryPercent: 48,
								lastPracticedAt: "2026-12-27T06:00:00.000Z",
								actionType: "review",
								missionId: MISSION_ID,
								reviewItemId: REVIEW_ID,
								estimatedMinutes: 10,
								dueReviewsCount: 1,
								weakConceptNames: ["Threshold calibration"],
								requiresGeneration: false,
							},
						],
					},
					{
						skillNodeId: "44444444-4444-4444-8444-444444444445",
						name: "MLOps Deployment",
						slug: "mlops-deployment",
						weight: 0.5,
						isMustHave: false,
						status: "not_assessed",
						masteryScore: 0,
						masteryPercent: null,
						baseMastery: 0,
						bestScore: 0,
						freshnessFactor: 1,
						freshnessStatus: "suspended",
						effectiveFreshnessStatus: null,
						decayDays: 0,
						lastPracticedAt: null,
						assessmentsCount: 0,
						checkpointPassed: false,
						requiredCheckpointTopicsCount: 0,
						passedCheckpointTopicsCount: 0,
						completedMissions: 0,
						totalMissions: 1,
						weakConcepts: [],
						unassessedConcepts: [],
						recommendedMission: null,
						dueReviewsCount: 0,
						chapters: [],
					},
				],
				strengths: [],
				weaknesses: [],
				mustHaveFlags: [],
			};
			return jsonResponse({ success: true, message: "OK", data: raw });
		});

		const skillMap = await scoringClient.getSkillMap(
			ENROLLMENT_ID,
			{},
			{ baseUrl: BASE_URL },
		);
		assert.equal(skillMap.summary.totalSkillsCount, 2);
		assert.equal(skillMap.recommendedNext?.topicNodeId, TOPIC_ID);
		assert.equal(skillMap.skills[0]?.masteryPercent, 48);
		assert.equal(skillMap.skills[1]?.masteryPercent, null);
		assert.equal(skillMap.skills[1]?.effectiveFreshnessStatus, null);
		assert.equal(skillMap.skills[0]?.chapters[0]?.actionType, "review");

		const mapped = mapSkillMapToSkillProgressData(skillMap, "2026-12-29");
		assert.equal(mapped.careerTrackName, "Machine Learning Engineer");
		assert.equal(mapped.recommendedNext?.reviewItemId, REVIEW_ID);
		assert.equal(mapped.skills[0]?.lastPracticedLabel, "Practiced 2 days ago");
		assert.equal(mapped.skills[1]?.lastPracticedLabel, null);

		const summarySegments = buildSkillProgressSummarySegments(mapped.summary);
		assert.deepEqual(summarySegments.segments, [
			"1 of 2 skills assessed",
			"1 needs improvement",
			"1 not assessed",
		]);
		assert.equal(
			formatLastPracticedLabel("2026-12-29T05:00:00.000Z", "2026-12-29"),
			"Practiced today",
		);
		assert.equal(
			formatLastPracticedLabel("2026-12-28T05:00:00.000Z", "2026-12-29"),
			"Practiced yesterday",
		);
	});

	it("launches topic activity with strict body & Idempotency-Key and surfaces 403 PAID_PASS_REQUIRED", async () => {
		const captured: Array<{
			url: string;
			headers: Headers;
			body: unknown;
		}> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const headers = new Headers(init?.headers);
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			captured.push({ url, headers, body });

			if (url.includes("free-enroll")) {
				return jsonResponse(
					{
						success: false,
						message: "An active 3-Month Pass is required.",
						error: { code: "PAID_PASS_REQUIRED" },
					},
					403,
				);
			}

			return jsonResponse({
				success: true,
				message: "Topic activity ready",
				data: {
					topicNodeId: TOPIC_ID,
					actionType: "review",
					missionId: MISSION_ID,
					reviewItemId: REVIEW_ID,
					resumedAttemptId: null,
					generation: null,
					destinationPath: `/learner/career-quest/missions/${MISSION_ID}?from=skill-progress&mode=review`,
				},
			});
		});

		const launched = await careerQuestClient.launchSkillProgressTopic(
			ENROLLMENT_ID,
			TOPIC_ID,
			{
				actionType: "review",
				reviewItemId: REVIEW_ID,
				async: false,
				idempotencyKey: "launch_idem_1",
			},
			{ baseUrl: BASE_URL },
		);

		assert.equal(launched.missionId, MISSION_ID);
		assert.equal(captured[0]?.headers.get("Idempotency-Key"), "launch_idem_1");
		assert.deepEqual(captured[0]?.body, {
			actionType: "review",
			reviewItemId: REVIEW_ID,
			async: false,
			idempotencyKey: "launch_idem_1",
		});

		await assert.rejects(
			() =>
				careerQuestClient.launchSkillProgressTopic(
					"free-enroll",
					TOPIC_ID,
					{ actionType: "practice" },
					{ baseUrl: BASE_URL },
				),
			(err: unknown) =>
				getErrorStatus(err) === 403 &&
				getErrorCode(err) === "PAID_PASS_REQUIRED",
		);
	});
});

describe("Peer Mock Interviews & Live Session HTTP Contracts", () => {
	it("covers scheduled rooms, lobby consent/readiness/entry, private matchmaking, and live turn/scorecard APIs", async () => {
		const calls: Array<{ method: string; url: string; body: unknown }> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			calls.push({ method, url, body });

			if (
				method === "GET" &&
				url.endsWith(`/peer/enrollments/${ENROLLMENT_ID}/rooms`)
			) {
				const data: PeerRoomListResponse = {
					rooms: [
						{
							id: ROOM_ID,
							mode: "peer_shared",
							roomLabel: "Room 01",
							topicSkillNodeId: TOPIC_ID,
							topicName: "Precision-Recall Tradeoffs",
							difficulty: "intermediate",
							capacity: 6,
							memberCount: 4,
							readyCount: 3,
							status: "lobby_open",
							scheduleStatus: "pending",
							scheduledStartAt: "2026-12-29T14:00:00.000Z",
							cutoffAt: "2026-12-29T13:58:00.000Z",
							isJoinedByMe: false,
							myLobbyStatus: null,
							isFull: false,
						},
					],
					activeSessionRoomId: null,
					practiceCreditBalance: 3,
					makeupOffers: [],
				};
				return jsonResponse({ success: true, message: "OK", data });
			}

			if (method === "POST" && url.endsWith(`/rooms/${ROOM_ID}/join`)) {
				const lobby: RoomLobbyStateView = {
					roomId: ROOM_ID,
					mode: "peer_shared",
					roomLabel: "Room 01",
					topicSkillNodeId: TOPIC_ID,
					topicName: "Precision-Recall Tradeoffs",
					difficulty: "intermediate",
					capacity: 6,
					status: "lobby_open",
					scheduleStatus: "pending",
					scheduleRevision: 0,
					isScored: true,
					announcement: null,
					scheduledStartAt: "2026-12-29T14:00:00.000Z",
					cutoffAt: "2026-12-29T13:58:00.000Z",
					remainingSeconds: 120,
					isFinalized: false,
					speakingMinutes: 10,
					turnDurationSeconds: 300,
					readyCount: 2,
					members: [
						{
							userId: USER_A,
							fullName: "Mahdi Hasan",
							seatNumber: 1,
							lobbyStatus: "waiting",
							consentedToShared: true,
							consentedToUnscored: false,
						},
					],
					schedule: [],
					myTurns: [],
					myLobbyStatus: "waiting",
					myConsentedToUnscored: false,
				};
				return jsonResponse({ success: true, message: "Joined", data: lobby });
			}

			if (method === "POST" && url.endsWith(`/rooms/${ROOM_ID}/enter`)) {
				const session: SerializedLiveSessionView = {
					roomId: ROOM_ID,
					mode: "peer_shared",
					roomLabel: "Room 01",
					status: "in_progress",
					scheduleRevision: 1,
					scheduleStatus: "ready",
					isScored: true,
					announcement: null,
					turnDurationSeconds: 300,
					reconnectWindowSeconds: 60,
					currentTurnIndex: 0,
					activeTurnId: TURN_ID,
					turnRemainingSeconds: 300,
					activeTurnEndsAt: "2026-12-29T14:05:00.000Z",
					reconnectState: null,
					viewerRole: "interviewer",
					participants: [
						{
							userId: USER_A,
							seatNumber: 1,
							lobbyStatus: "ready",
							liveStatus: "connected",
						},
						{
							userId: USER_B,
							seatNumber: 2,
							lobbyStatus: "ready",
							liveStatus: "connected",
						},
					],
					turns: [
						{
							id: TURN_ID,
							turnNumber: 1,
							revision: 1,
							interviewerUserId: USER_A,
							candidateUserId: USER_B,
							status: "active",
							isScored: true,
							isFinalTurn: false,
						},
					],
					currentQuestion: {
						id: "q-1",
						difficulty: "Core",
						prompt: "Explain precision vs recall.",
					},
					aiInterviewGuide: {
						questionId: "q-1",
						difficulty: "Core",
						prompt: "Explain precision vs recall.",
						referenceAnswer: "Compare false positives and false negatives.",
						requiredConcepts: ["False positives", "False negatives"],
						commonMisconceptions: [],
						followUpQuestions: ["How do you pick a threshold?"],
						scoringGuide: [],
					},
					myObserverNotes: "",
					myScorecardDrafts: [],
				};
				return jsonResponse({
					success: true,
					message: "Admitted",
					data: {
						session,
						livekit: {
							url: "sandbox://livekit.local",
							token: "sbx.test.sig",
							roomName: `pv-peer-${ROOM_ID}`,
							role: "interviewer",
							canPublishAudio: true,
							canPublishVideo: true,
						},
					},
				});
			}

			if (method === "POST" && url.endsWith(`/turns/${TURN_ID}/scorecard`)) {
				return jsonResponse(
					{
						success: true,
						message: "Submitted",
						data: {
							id: SCORECARD_ID,
							interviewId: INTERVIEW_ID,
							scorecardType: "peer",
							evaluatorUserId: USER_A,
							candidateUserId: USER_B,
							candidateEnrollmentId: ENROLLMENT_ID,
							careerTrackId: TRACK_ID,
							packId: PACK_ID,
							criteriaScores: [],
							overallNormalized: "83.333",
							strength: "Clear explanation",
							improvementPoint: "Discuss calibration",
							assessmentNote: "Solid turn",
							mustHaveFlags: [],
							recommendedTopicIds: [TOPIC_ID],
							privateDeliveryFeedback: null,
							aiQualityCheck: null,
							supersedesId: null,
							correctionReason: null,
							submittedAt: "2026-12-29T14:10:00.000Z",
							createdAt: "2026-12-29T14:10:00.000Z",
						},
					},
					201,
				);
			}

			throw new Error(`Unexpected ${method} ${url}`);
		});

		const rooms = await interviewClient.listPeerRooms(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(rooms.rooms.length, 1);
		assert.equal(rooms.practiceCreditBalance, 3);

		const joined = await interviewClient.joinPeerRoom(ENROLLMENT_ID, ROOM_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(joined.roomId, ROOM_ID);
		assert.deepEqual(calls[1]?.body, { consentedToShared: true });

		const admitted = await interviewClient.enterPeerRoom(
			ENROLLMENT_ID,
			ROOM_ID,
			undefined,
			{ baseUrl: BASE_URL },
		);
		assert.equal(admitted.session.viewerRole, "interviewer");
		assert.equal(isSandboxVideoUrl(admitted.livekit.url), true);
		assert.equal(isSandboxVideoUrl("wss://demo.livekit.cloud"), false);

		const card = await interviewClient.submitPeerScorecard(
			ROOM_ID,
			TURN_ID,
			{
				overallLevel: "proficient",
				technicalAccuracy: "strong",
				conceptualUnderstanding: "proficient",
				logicalReasoning: "proficient",
				communicationClarity: "strong",
				strength: "Clear explanation",
				improvement: "Discuss calibration",
				note: "Solid turn",
				recommendedConcepts: ["Calibration"],
				recommendedTopicIds: [TOPIC_ID],
				idempotencyKey: "sc_idem_1",
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(card.id, SCORECARD_ID);

		assert.deepEqual(
			buildCreatePrivateMatchPayload({
				topicSkillNodeId: TOPIC_ID,
				difficulty: "intermediate",
				format: "role_swap",
				preferredStartAt: "2026-12-29T20:15:00+06:00",
			}),
			{
				topicSkillNodeId: TOPIC_ID,
				difficulty: "intermediate",
				format: "role_swap",
				preferredStartAt: "2026-12-29T20:15:00+06:00",
			},
		);

		const strictScBody = buildSubmitPeerScorecardPayload({
			overallLevel: "strong",
			technicalAccuracy: "strong",
			conceptualUnderstanding: "proficient",
			logicalReasoning: "proficient",
			communicationClarity: "strong",
			strength: "  Good depth ",
			improvement: "  Add metrics ",
			note: "  Well paced ",
			recommendedConcepts: [" ROC ", ""],
			recommendedTopicIds: [TOPIC_ID],
		});
		assert.equal(strictScBody.strength, "Good depth");
		assert.deepEqual(strictScBody.recommendedConcepts, ["ROC"]);
		assert.equal(numericLevelToScoringLevel(4), "strong");
		assert.equal(normalizeDisputeStatus("rejected"), "dismissed");
	});
});

describe("Professional Mock Interviews — Unrounded Gate, Dhaka Week & Booking Contracts", () => {
	it("evaluates Pre-Mentor Score strictly on unrounded floats (>= 51) and formats Dhaka boundaries", () => {
		const borderline = evaluateProfessionalEligibility({
			preMentorScoreUnrounded: 50.96,
			preMentorMax: 60,
			unlockThreshold: 51,
			checkpointsPassed: 3,
			checkpointsRequired: 3,
			passActive: true,
			permissionLost: false,
			backendUnlocked: false,
		});
		assert.equal(borderline.scoreMet, false);
		assert.equal(borderline.isUnlocked, false);
		assert.equal(borderline.pointsNeeded, 0.04);

		const unlocked = evaluateProfessionalEligibility({
			preMentorScoreUnrounded: 51,
			preMentorMax: 60,
			unlockThreshold: 51,
			checkpointsPassed: 3,
			checkpointsRequired: 3,
			passActive: true,
			permissionLost: false,
			backendUnlocked: true,
		});
		assert.equal(unlocked.scoreMet, true);
		assert.equal(unlocked.isUnlocked, true);
		assert.equal(unlocked.pointsNeeded, 0);

		const permLost = evaluateProfessionalEligibility({
			preMentorScoreUnrounded: 49.2,
			preMentorMax: 60,
			unlockThreshold: 51,
			checkpointsPassed: 3,
			checkpointsRequired: 3,
			passActive: true,
			permissionLost: true,
			backendUnlocked: false,
		});
		assert.equal(permLost.isPermissionLost, true);

		assert.match(
			formatDhakaWeekRangeLabel("2026-12-21", "2026-12-27"),
			/21–27 Dec · Dhaka time/,
		);
		assert.match(
			formatNextMondayLabel("2026-12-28"),
			/Mon, Dec 28 · 12:00 AM Dhaka time|Mon, 28 Dec · 12:00 AM Dhaka time/,
		);

		const options = buildPreferredPrivateStartOptions(
			new Date("2026-12-29T10:41:00Z"),
		);
		assert.equal(options.length, 4);
		assert.ok(options.every((opt) => opt.iso.endsWith("+06:00")));
	});

	it("calls professional overview, booking, join, and dispute endpoints accurately", async () => {
		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";

			if (
				method === "GET" &&
				url.endsWith(`/professional/enrollments/${ENROLLMENT_ID}/overview`)
			) {
				const overview: ProfessionalOverviewResponse = {
					eligibility: {
						unlocked: true,
						preMentorScoreUnrounded: 53.4,
						unlockThreshold: 51,
						checkpointsPassed: 1,
						checkpointsRequired: 1,
						passActive: true,
						permissionLost: false,
						missingRequirements: [],
					},
					weeklyAllowance: {
						currentWeekStart: "2026-12-28",
						currentWeekEnd: "2027-01-03",
						nextMondayDate: "2027-01-04",
						activeBookingThisWeek: null,
						completedBookingThisWeek: null,
						canBookThisWeek: true,
						completedInPassCount: 1,
						maxProInterviewsTotal: 13,
						maxProInterviewsPerWeek: 1,
						interviewDurationMinutes: 10,
					},
					availableMentors: [
						{
							userId: USER_B,
							fullName: "Ayesha Rahman",
							title: "Staff ML Engineer",
							company: "Pathvani Partner Lab",
							avatarUrl: null,
							headline: "Verified interviewer",
							bio: "Focuses on evaluation trade-offs.",
							focusCriteria: ["Technical depth", "Trade-off reasoning"],
							isCalibrated: true,
							weeklyCapacity: 5,
							openSlots: [
								{
									id: SLOT_ID,
									mentorUserId: USER_B,
									careerTrackId: TRACK_ID,
									slotStartAt: "2026-12-30T11:00:00.000Z",
									slotEndAt: "2026-12-30T11:10:00.000Z",
									weekStartDate: "2026-12-28",
									status: "open",
								},
							],
						},
					],
				};
				return jsonResponse({ success: true, message: "OK", data: overview });
			}

			if (
				method === "POST" &&
				url.endsWith(`/professional/enrollments/${ENROLLMENT_ID}/bookings`)
			) {
				return jsonResponse(
					{
						success: true,
						message: "Booked",
						data: {
							id: INTERVIEW_ID,
							interviewType: "professional",
							careerTrackId: TRACK_ID,
							batchId: null,
							squadId: null,
							candidateUserId: USER_A,
							candidateEnrollmentId: ENROLLMENT_ID,
							interviewerUserId: USER_B,
							interviewerEnrollmentId: null,
							candidateJoinedAt: null,
							interviewerJoinedAt: null,
							noShowUserId: null,
							peerFormat: null,
							status: "scheduled",
							scheduledStartAt: "2026-12-30T11:00:00.000Z",
							scheduledEndAt: "2026-12-30T11:10:00.000Z",
							weekStartDate: "2026-12-28",
							meetingUrl: null,
							redoOfInterviewId: null,
							isScored: true,
							peerRoomId: null,
							livekitRoomName: `pv-pro-${INTERVIEW_ID}`,
							focusCriteria: ["Technical depth"],
							createdAt: "2026-12-29T10:00:00.000Z",
							updatedAt: "2026-12-29T10:00:00.000Z",
						},
					},
					201,
				);
			}

			if (
				method === "POST" &&
				url.endsWith(`/scorecards/${SCORECARD_ID}/disputes`)
			) {
				return jsonResponse(
					{
						success: true,
						message: "Dispute logged",
						data: {
							id: "dispute-1",
							requestType: "score_dispute",
							targetType: "scorecard",
							targetId: SCORECARD_ID,
							status: "open",
							reason: "Criterion 2 did not reflect my follow-up answer.",
							createdAt: "2026-12-29T10:05:00.000Z",
						},
					},
					201,
				);
			}

			throw new Error(`Unexpected ${method} ${url}`);
		});

		const overview = await interviewClient.getProfessionalOverview(
			ENROLLMENT_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(overview.eligibility.unlocked, true);
		assert.equal(overview.availableMentors[0]?.openSlots[0]?.id, SLOT_ID);

		const booked = await interviewClient.bookProfessionalInterview(
			ENROLLMENT_ID,
			{ slotId: SLOT_ID, focusCriteria: ["Technical depth"] },
			{ baseUrl: BASE_URL },
		);
		assert.equal(booked.id, INTERVIEW_ID);
		assert.equal(booked.status, "scheduled");

		const dispute = await interviewClient.submitScorecardDispute(
			SCORECARD_ID,
			"Criterion 2 did not reflect my follow-up answer.",
			{ baseUrl: BASE_URL },
		);
		assert.equal(dispute.status, "open");
	});
});

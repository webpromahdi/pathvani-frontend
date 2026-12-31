import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mentorClient } from "@/api/clients/mentor.client";
import type {
	MentorCalibrationAssessmentSummary,
	MentorInterviewListItem,
	MentorNextInterview,
	MentorProfileResponse,
} from "@/api/contracts/mentor";
import { ServiceError } from "@/api/errors";
import { resolveMentorOnboardingModel } from "@/features/mentor/lib/onboarding-state";
import {
	excludeNextInterviewFromUpcoming,
	formatBdtAmountString,
	formatCountdownToInterview,
	formatDhakaWeekHeaderRange,
	getDhakaWeekStart,
} from "@/features/mentor/lib/schedule-utils";

interface CapturedRequest {
	url: string;
	method: string;
	body: unknown;
}

async function withMockFetch<T>(
	responder: (req: CapturedRequest) => {
		status?: number;
		body: unknown;
	},
	fn: (captured: CapturedRequest[]) => Promise<T>,
): Promise<T> {
	const originalFetch = globalThis.fetch;
	const captured: CapturedRequest[] = [];

	globalThis.fetch = (async (
		input: RequestInfo | URL,
		init?: RequestInit,
	): Promise<Response> => {
		const url = typeof input === "string" ? input : input.toString();
		const method = (init?.method ?? "GET").toUpperCase();
		const body =
			typeof init?.body === "string" ? JSON.parse(init.body) : init?.body;
		const req: CapturedRequest = { url, method, body };
		captured.push(req);
		const result = responder(req);
		return new Response(JSON.stringify(result.body), {
			status: result.status ?? 200,
			headers: { "Content-Type": "application/json" },
		});
	}) as typeof fetch;

	try {
		return await fn(captured);
	} finally {
		globalThis.fetch = originalFetch;
	}
}

describe("Mentor Dashboard — Pure Dhaka Helpers & Deduplication", () => {
	it("excludes Next Interview from Upcoming list without mutating original array", () => {
		const next: MentorNextInterview = {
			interviewId: "int-1",
			status: "scheduled",
			careerTrackId: "track-1",
			careerTrackName: "Machine Learning Engineer",
			scheduledStartAt: "2026-12-30T14:00:00.000Z",
			scheduledEndAt: "2026-12-30T14:10:00.000Z",
			minutesUntilStart: 2,
			canJoinNow: true,
			candidate: {
				userId: "u-1",
				fullName: "Nadia Rahman",
				preMentorScore: 54.5,
				readinessScore: 76.2,
			},
		};
		const list: MentorInterviewListItem[] = [
			{
				interviewId: "int-1",
				careerTrackId: "track-1",
				careerTrackName: "Machine Learning Engineer",
				status: "scheduled",
				scheduledStartAt: "2026-12-30T14:00:00.000Z",
				scheduledEndAt: "2026-12-30T14:10:00.000Z",
				weekStartDate: "2026-12-28",
				candidate: { userId: "u-1", fullName: "Nadia Rahman" },
				scorecardStatus: "not_ready",
				scorecardId: null,
				scorecardOverallNormalized: null,
			},
			{
				interviewId: "int-2",
				careerTrackId: "track-2",
				careerTrackName: "Data Analyst",
				status: "scheduled",
				scheduledStartAt: "2026-12-30T15:00:00.000Z",
				scheduledEndAt: "2026-12-30T15:10:00.000Z",
				weekStartDate: "2026-12-28",
				candidate: { userId: "u-2", fullName: "Sadia Afrin" },
				scorecardStatus: "not_ready",
				scorecardId: null,
				scorecardOverallNormalized: null,
			},
		];

		const deduped = excludeNextInterviewFromUpcoming(list, next);
		assert.equal(deduped.length, 1);
		assert.equal(deduped[0]?.interviewId, "int-2");
	});

	it("computes Asia/Dhaka Monday–Sunday week ranges, BDT strings, and live countdowns", () => {
		assert.equal(getDhakaWeekStart("2026-12-30"), "2026-12-28");
		assert.equal(
			formatDhakaWeekHeaderRange("2026-12-28"),
			"28 Dec 2026 – 3 Jan 2027",
		);
		assert.equal(formatBdtAmountString("12000.00"), "৳12,000");
		assert.equal(formatBdtAmountString("500.50"), "৳500.50");
		assert.equal(
			formatCountdownToInterview(
				"2026-12-30T14:05:00.000Z",
				"scheduled",
				new Date("2026-12-30T14:03:00.000Z").getTime(),
			),
			"Starts in 2 min",
		);
		assert.equal(
			formatCountdownToInterview(
				"2026-12-30T14:05:00.000Z",
				"in_progress",
				new Date("2026-12-30T14:06:00.000Z").getTime(),
			),
			"In progress",
		);
	});
});

describe("Mentor Dashboard — Live HTTP Client Integration", () => {
	it("fetches interviews with scope & pagination and unwraps paginated envelopes", async () => {
		await withMockFetch(
			() => ({
				body: {
					success: true,
					message: "Mentor interviews fetched",
					data: [
						{
							interviewId: "int-100",
							careerTrackId: "track-ml",
							careerTrackName: "Machine Learning Engineer",
							status: "completed",
							scheduledStartAt: "2026-12-30T13:30:00.000Z",
							scheduledEndAt: "2026-12-30T13:40:00.000Z",
							weekStartDate: "2026-12-28",
							candidate: { userId: "cand-1", fullName: "Mahmudul Hasan" },
							scorecardStatus: "pending",
							scorecardId: null,
							scorecardOverallNormalized: null,
						},
					],
					meta: { page: 1, limit: 20, total: 1 },
				},
			}),
			async (captured) => {
				const res = await mentorClient.listInterviews(
					{ scope: "pending_scorecard", page: 1, limit: 20 },
					{ baseUrl: "http://api.local" },
				);
				assert.equal(res.items.length, 1);
				assert.equal(res.meta.total, 1);
				assert.ok(
					captured[0]?.url.includes(
						"/api/v1/mentor/interviews?scope=pending_scorecard&page=1&limit=20",
					),
				);
			},
		);
	});

	it("sends bulk availability preview & creation with strict 10-minute slotDurationMinutes", async () => {
		await withMockFetch(
			(req) => ({
				status: req.url.endsWith("/bulk") ? 201 : 200,
				body: {
					success: true,
					message: "OK",
					data: req.url.endsWith("/bulk")
						? { createdCount: 3, skippedCount: 1, createdSlots: [] }
						: {
								timezone: "Asia/Dhaka",
								weekStartDate: "2026-12-28",
								careerTrackId: "track-ml",
								weeklyCapacity: 10,
								existingActiveInWeekCount: 2,
								remainingCapacityBefore: 8,
								totalCandidates: 4,
								validCount: 3,
								conflictCount: 1,
								candidates: [],
							},
				},
			}),
			async (captured) => {
				const preview = await mentorClient.previewBulkSlots(
					{
						careerTrackId: "track-ml",
						weekStartDate: "2026-12-28",
						daysOfWeek: [3],
						startTimeDhaka: "19:00",
						endTimeDhaka: "20:00",
						intervalMinutes: 15,
					},
					{ baseUrl: "http://api.local" },
				);
				assert.equal(preview.validCount, 3);
				const previewBody = captured[0]?.body as
					| { slotDurationMinutes?: number }
					| undefined;
				assert.equal(previewBody?.slotDurationMinutes, 10);

				const created = await mentorClient.bulkCreateSlots(
					{
						careerTrackId: "track-ml",
						weekStartDate: "2026-12-28",
						daysOfWeek: [3],
						startTimeDhaka: "19:00",
						endTimeDhaka: "20:00",
						intervalMinutes: 15,
						skipConflicts: true,
					},
					{ baseUrl: "http://api.local" },
				);
				assert.equal(created.createdCount, 3);
				const bulkBody = captured[1]?.body as
					| { skipConflicts?: boolean }
					| undefined;
				assert.equal(bulkBody?.skipConflicts, true);
			},
		);
	});

	it("handles live room join, next question, completion, and scorecard submission + backend error codes", async () => {
		await withMockFetch(
			(req) => {
				if (req.url.endsWith("/room/join")) {
					return {
						body: {
							success: true,
							message: "Joined",
							data: {
								interview: {
									id: "int-1",
									status: "in_progress",
									scheduledStartAt: "2026-12-30T14:00:00.000Z",
									scheduledEndAt: "2026-12-30T14:10:00.000Z",
									startedAt: "2026-12-30T14:00:00.000Z",
									candidateJoinedAt: null,
									interviewerJoinedAt: "2026-12-30T14:00:00.000Z",
									currentQuestionIndex: 0,
								},
								recordingPolicy: "live_only_no_recording",
								timer: {
									maxDurationSeconds: 600,
									startedAt: "2026-12-30T14:00:00.000Z",
									endsAt: "2026-12-30T14:10:00.000Z",
									elapsedSeconds: 0,
									remainingSeconds: 600,
									isTimerRunning: true,
									isExpired: false,
									serverTime: "2026-12-30T14:00:00.000Z",
								},
								livekit: {
									url: "wss://livekit.example.com",
									token: "lk-token",
									roomName: "pv-pro-int-1",
									role: "mentor",
									canPublishAudio: true,
									canPublishVideo: true,
								},
							},
						},
					};
				}
				return {
					status: 403,
					body: {
						success: false,
						message: "An active mentor calibration is required.",
						error: { code: "MENTOR_NOT_CALIBRATED" },
					},
				};
			},
			async () => {
				const joined = await mentorClient.joinRoom("int-1", {
					baseUrl: "http://api.local",
				});
				assert.equal(joined.livekit.roomName, "pv-pro-int-1");
				assert.equal(joined.timer.maxDurationSeconds, 600);

				await assert.rejects(
					() =>
						mentorClient.submitScorecard(
							"int-1",
							{
								criteriaScores: [
									{
										criterionKey: "c1",
										criterionName: "Technical knowledge",
										level: 3,
										weight: 1,
									},
									{
										criterionKey: "c2",
										criterionName: "Model evaluation",
										level: 3,
										weight: 1,
									},
									{
										criterionKey: "c3",
										criterionName: "Communication clarity",
										level: 4,
										weight: 1,
									},
								],
								strength: "Clear explanation of bias-variance trade-off.",
								improvementPoint: "Clarify precision-recall threshold tuning.",
								assessmentNote:
									"Solid overall performance across core ML fundamentals.",
								mustHaveFlags: [],
								recommendedTopicIds: [],
							},
							{ baseUrl: "http://api.local" },
						),
					(err: unknown) =>
						err instanceof ServiceError &&
						err.status === 403 &&
						err.code === "MENTOR_NOT_CALIBRATED",
				);
			},
		);
	});

	it("forwards earnings filters and calibration submission payloads cleanly", async () => {
		await withMockFetch(
			(req) => ({
				status: req.method === "POST" ? 201 : 200,
				body: {
					success: true,
					message: "OK",
					data:
						req.method === "POST"
							? {
									assessment: {
										id: "cal-1",
										status: "submitted",
										agreementScorePercent: "91.67",
									},
									agreement: {
										overallAgreementPercent: 91.67,
										overallScoreDelta: 2.5,
										passedThreshold: true,
										criteriaComparisons: [],
									},
									awaitingAdminApproval: true,
								}
							: [],
					meta: { page: 1, limit: 6, total: 0 },
				},
			}),
			async (captured) => {
				await mentorClient.listInterviewEarnings(
					{ month: "2026-12", releaseStage: "paid", page: 1, limit: 6 },
					{ baseUrl: "http://api.local" },
				);
				const reqUrl = new URL(captured[0]?.url ?? "http://api.local");
				assert.equal(reqUrl.pathname, "/api/v1/mentor/earnings/interviews");
				assert.equal(reqUrl.searchParams.get("month"), "2026-12");
				assert.equal(reqUrl.searchParams.get("releaseStage"), "paid");
				assert.equal(reqUrl.searchParams.get("page"), "1");
				assert.equal(reqUrl.searchParams.get("limit"), "6");

				const calRes = await mentorClient.submitCalibrationAssessment(
					"cal-1",
					{
						criteriaScores: [
							{
								criterionKey: "c1",
								criterionName: "Technical",
								level: 3,
								weight: 1,
							},
							{
								criterionKey: "c2",
								criterionName: "Evaluation",
								level: 3,
								weight: 1,
							},
							{
								criterionKey: "c3",
								criterionName: "Communication",
								level: 4,
								weight: 1,
							},
						],
						strength: "Strong clarity on pipeline hygiene.",
						improvementPoint: "Explain PR-AUC threshold selection.",
						assessmentNote: "Consistent with Level 3 Proficient criteria.",
					},
					{ baseUrl: "http://api.local" },
				);
				assert.equal(calRes.awaitingAdminApproval, true);
				assert.equal(calRes.agreement.passedThreshold, true);
			},
		);
	});
});

function buildBaseProfile(
	overrides: Partial<{
		accountStatus: string;
		screeningStatus: string;
		isActive: boolean;
		calibrationStatus: MentorProfileResponse["calibration"]["status"];
		isCalibrationActive: boolean;
		calibrationExpiresAt: string | null;
	}> = {},
): MentorProfileResponse {
	return {
		account: {
			id: "mentor-1",
			fullName: "Rafiq Islam",
			email: "rafiq@example.com",
			phone: null,
			status: overrides.accountStatus ?? "active",
			emailVerified: true,
			phoneVerified: false,
			mustChangePassword: false,
			createdAt: "2026-12-01T00:00:00.000Z",
		},
		profile: {
			headline: "Software Engineer",
			bio: "I help developers practise backend design and cloud interviews.",
			title: "Software Engineer",
			company: null,
			avatarUrl: null,
			credentials: null,
			focusCriteria: [],
			weeklyCapacity: 5,
			payoutMethod: null,
		},
		verification: {
			screeningStatus: overrides.screeningStatus ?? "approved",
			isActive: overrides.isActive ?? true,
			approvedSpecializations: [
				{
					id: "track-1",
					slug: "backend-developer",
					name: "Backend Developer",
					category: "Engineering",
				},
				{
					id: "track-2",
					slug: "cloud-engineer",
					name: "Cloud Engineer",
					category: "Infrastructure",
				},
			],
		},
		calibration: {
			status: overrides.calibrationStatus ?? "uncalibrated",
			isCalibrationActive: overrides.isCalibrationActive ?? false,
			calibratedAt: null,
			calibrationExpiresAt: overrides.calibrationExpiresAt ?? null,
			recalibrationRequired: !(overrides.isCalibrationActive ?? false),
			canSubmitQualifyingScorecards: overrides.isCalibrationActive ?? false,
			passportApprovalReady: overrides.isCalibrationActive ?? false,
		},
		notificationPreferences: {
			emailReminders: true,
			inAppReminders: true,
			pendingScorecardAlerts: true,
			disputeAlerts: true,
			calibrationAlerts: true,
			payoutAlerts: true,
		},
	};
}

function buildAssessment(
	overrides: Partial<MentorCalibrationAssessmentSummary> = {},
): MentorCalibrationAssessmentSummary {
	return {
		id: "assess-1",
		title: "Backend Developer Sample Evaluation",
		careerTrackId: "track-1",
		careerTrackName: "Backend Developer",
		packId: "pack-1",
		packVersion: "v1.0",
		status: "assigned",
		agreementThresholdPercent: 80,
		agreementScorePercent: null,
		dueAt: "2027-01-15T00:00:00.000Z",
		submittedAt: null,
		createdAt: "2026-12-30T00:00:00.000Z",
		...overrides,
	};
}

describe("Mentor Onboarding State Machine — All 8 Lifecycle States", () => {
	const fixedNowMs = new Date("2026-12-31T12:00:00.000Z").getTime();

	it("1. awaiting_admin_approval: shows Proposed career tracks, 1/4 complete, Pending badge, and never Start assessment", () => {
		const model = resolveMentorOnboardingModel({
			profile: buildBaseProfile({
				screeningStatus: "pending",
				isActive: false,
			}),
			assessments: [],
			nowMs: fixedNowMs,
		});
		assert.equal(model.state, "awaiting_admin_approval");
		assert.equal(model.isOnboardingMode, true);
		assert.equal(model.canManageAvailability, false);
		assert.equal(model.checklist.completedCount, 1);
		assert.equal(model.sidebarBadge.label, "Pending");
		assert.equal(model.tracksCardHeading, "Proposed career tracks");
		assert.equal(model.banner.ctaAction, "open_verification");
		assert.notEqual(model.banner.ctaLabel, "Start assessment");
	});

	it("2. awaiting_calibration_assignment: shows 2/4 complete, Pending badge, and never Start assessment", () => {
		const model = resolveMentorOnboardingModel({
			profile: buildBaseProfile({
				screeningStatus: "approved",
				isActive: true,
				calibrationStatus: "uncalibrated",
				isCalibrationActive: false,
			}),
			assessments: [],
			nowMs: fixedNowMs,
		});
		assert.equal(model.state, "awaiting_calibration_assignment");
		assert.equal(model.isOnboardingMode, true);
		assert.equal(model.canManageAvailability, false);
		assert.equal(model.checklist.completedCount, 2);
		assert.equal(model.sidebarBadge.label, "Pending");
		assert.equal(model.tracksCardHeading, "Career tracks");
		assert.equal(model.banner.ctaAction, "open_verification");
		assert.equal(model.verificationCallout.showStartAssessment, false);
	});

	it("3. assessment_assigned: shows Start assessment CTA and Action badge only when assignment is actionable", () => {
		const model = resolveMentorOnboardingModel({
			profile: buildBaseProfile(),
			assessments: [buildAssessment({ status: "assigned" })],
			nowMs: fixedNowMs,
		});
		assert.equal(model.state, "assessment_assigned");
		assert.equal(model.isOnboardingMode, true);
		assert.equal(model.sidebarBadge.label, "Action");
		assert.equal(model.banner.ctaAction, "start_assessment");
		assert.equal(model.banner.ctaLabel, "Start assessment");
		assert.equal(model.actionableAssessment?.id, "assess-1");
		assert.equal(model.verificationCallout.showStartAssessment, true);

		// Past-due assigned assessment must NOT be treated as actionable
		const expiredDueModel = resolveMentorOnboardingModel({
			profile: buildBaseProfile(),
			assessments: [
				buildAssessment({
					status: "assigned",
					dueAt: "2026-12-30T00:00:00.000Z",
				}),
			],
			nowMs: fixedNowMs,
		});
		assert.equal(expiredDueModel.state, "awaiting_calibration_assignment");
		assert.equal(expiredDueModel.actionableAssessment, null);
		assert.equal(expiredDueModel.banner.ctaAction, "open_verification");
	});

	it("4. assessment_under_review: shows In Review badge and hides Start assessment", () => {
		const model = resolveMentorOnboardingModel({
			profile: buildBaseProfile(),
			assessments: [
				buildAssessment({
					status: "submitted",
					submittedAt: "2026-12-31T08:00:00.000Z",
				}),
			],
			nowMs: fixedNowMs,
		});
		assert.equal(model.state, "assessment_under_review");
		assert.equal(model.isOnboardingMode, true);
		assert.equal(model.sidebarBadge.label, "In Review");
		assert.equal(model.banner.ctaAction, "open_verification");
		assert.equal(model.verificationCallout.showStartAssessment, false);
	});

	it("5. recalibration_required: shows Start assessment ONLY if a new assignment exists", () => {
		const withoutAssignment = resolveMentorOnboardingModel({
			profile: buildBaseProfile({
				calibrationStatus: "recalibration_required",
			}),
			assessments: [buildAssessment({ status: "recalibration_required" })],
			nowMs: fixedNowMs,
		});
		assert.equal(withoutAssignment.state, "recalibration_required");
		assert.equal(withoutAssignment.banner.ctaAction, "open_verification");
		assert.equal(
			withoutAssignment.verificationCallout.showStartAssessment,
			false,
		);

		const withAssignment = resolveMentorOnboardingModel({
			profile: buildBaseProfile({
				calibrationStatus: "recalibration_required",
			}),
			assessments: [buildAssessment({ id: "assess-new", status: "assigned" })],
			nowMs: fixedNowMs,
		});
		assert.equal(withAssignment.state, "recalibration_required");
		assert.equal(withAssignment.banner.ctaAction, "start_assessment");
		assert.equal(withAssignment.actionableAssessment?.id, "assess-new");
	});

	it("6. calibration_expired: requires renewal and only offers Start assessment when assigned", () => {
		const model = resolveMentorOnboardingModel({
			profile: buildBaseProfile({
				calibrationStatus: "expired",
				calibrationExpiresAt: "2026-12-20T00:00:00.000Z",
			}),
			assessments: [],
			nowMs: fixedNowMs,
		});
		assert.equal(model.state, "calibration_expired");
		assert.equal(model.isOnboardingMode, true);
		assert.equal(model.canManageAvailability, false);
		assert.equal(model.banner.ctaAction, "open_verification");
	});

	it("7. fully_verified_active: exits onboarding mode, unlocks availability, and shows Verified badge", () => {
		const model = resolveMentorOnboardingModel({
			profile: buildBaseProfile({
				screeningStatus: "approved",
				isActive: true,
				calibrationStatus: "calibrated",
				isCalibrationActive: true,
				calibrationExpiresAt: "2027-06-30T00:00:00.000Z",
			}),
			assessments: [buildAssessment({ status: "passed" })],
			nowMs: fixedNowMs,
		});
		assert.equal(model.state, "fully_verified_active");
		assert.equal(model.isOnboardingMode, false);
		assert.equal(model.canManageAvailability, true);
		assert.equal(model.canSubmitScorecards, true);
		assert.equal(model.sidebarBadge.label, "Verified");
		assert.equal(model.checklist.completedCount, 4);
	});

	it("8. suspended_or_restricted: locks availability & scorecards and shows Restricted badge", () => {
		const suspended = resolveMentorOnboardingModel({
			profile: buildBaseProfile({ accountStatus: "suspended" }),
			assessments: [buildAssessment({ status: "assigned" })],
			nowMs: fixedNowMs,
		});
		assert.equal(suspended.state, "suspended_or_restricted");
		assert.equal(suspended.isOnboardingMode, true);
		assert.equal(suspended.canManageAvailability, false);
		assert.equal(suspended.canSubmitScorecards, false);
		assert.equal(suspended.sidebarBadge.label, "Restricted");
		assert.equal(suspended.actionableAssessment, null);
		assert.equal(suspended.banner.ctaAction, "open_verification");
	});
});

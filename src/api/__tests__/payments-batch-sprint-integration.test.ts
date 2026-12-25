import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { paymentClient } from "@/api/clients/learner/payment.client";
import { sprintClient } from "@/api/clients/learner/sprint.client";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	BackendEnrollmentSubscriptionStatus,
	BackendSanitizedPaymentRecord,
} from "@/api/contracts/learner/subscription";
import { mapBackendSubscriptionStatus } from "@/api/contracts/learner/subscription";
import { getErrorCode, getErrorStatus, getFieldErrors } from "@/api/errors";
import { setHttpClientFetchForTests } from "@/api/http-client";
import {
	getActivityActionLabel,
	getPauseLifecycleLabel,
	getTaskTypeLabel,
	mapSprintGenerationStageToIndex,
} from "@/features/learner/sprint/lib/sprint-labels";
import {
	computePausePreview,
	computeWeeklyCommitment,
	normalizeSetupPreparationGoal,
	validateScheduleDraft,
} from "@/features/learner/sprint/lib/sprint-schedule";
import { getPaymentStatusLabel } from "@/features/learner/subscription/lib/payment-labels";
import {
	evaluateCheckoutEligibility,
	resolveCheckoutPaymentState,
	resolveSubscriptionDisplayMode,
} from "@/features/learner/subscription/lib/subscription-selectors";

const BASE_URL = "http://localhost:5000";
const ENROLLMENT_ID = "77777777-7777-4777-8777-777777777777";
const USER_ID = "88888888-8888-4888-8888-888888888888";
const TRACK_ID = "11111111-1111-4111-8111-111111111111";
const PAYMENT_ID = "99999999-9999-4999-8999-999999999999";
const BATCH_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const GENERATION_ID = "gggggggg-gggg-4ggg-8ggg-gggggggggggg";
const PAUSE_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const REVIEW_REQ_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function makeBackendPayment(
	overrides: Partial<BackendSanitizedPaymentRecord> = {},
): BackendSanitizedPaymentRecord {
	return {
		id: PAYMENT_ID,
		userId: USER_ID,
		enrollmentId: ENROLLMENT_ID,
		paymentType: "pass_purchase",
		provider: "sslcommerz",
		paymentGateway: "SSLCommerz",
		paymentMethod: null,
		providerRef: "PVN-20261221-ABCD12",
		amountPoisha: 149900,
		amountBdt: "1499.00",
		currency: "BDT",
		status: "pending",
		settledAt: null,
		activatedAt: null,
		expiresAt: null,
		cancelledByUser: false,
		riskReviewRequired: false,
		riskTitle: null,
		createdAt: "2026-12-21T09:00:00.000Z",
		updatedAt: "2026-12-21T09:00:00.000Z",
		gatewayDriver: "sslcommerz",
		gatewayUrl: "https://sandbox.sslcommerz.com/EasyCheckOut/testsession123",
		planSnapshot: {
			configId: "cfg_plans_v1",
			configVersion: 1,
			durationMonths: 3,
			durationDays: 90,
			pricePoisha: 149900,
			currency: "BDT",
			maxProInterviewsTotal: 13,
			maxProInterviewsPerWeek: 1,
			interviewDurationMinutes: 10,
			refundCutoffCompletedProInterviews: 3,
			autoRenewal: false,
			isIllustrative: true,
		},
		batchPlacement: null,
		refundRequest: null,
		failureReason: null,
		careerTrack: {
			id: TRACK_ID,
			slug: "backend-developer",
			name: "Backend Developer",
		},
		...overrides,
	};
}

function makeBackendSprintWeek(overrides: Record<string, unknown> = {}) {
	return {
		enrollmentId: ENROLLMENT_ID,
		userId: USER_ID,
		careerTrackId: TRACK_ID,
		careerTrackSlug: "backend-developer",
		careerTrackName: "Backend Developer",
		timezone: "Asia/Dhaka",
		todayDate: "2026-12-23",
		hasGeneratedPlan: true,
		setupCompleted: true,
		hasPersistedDaysInWeek: true,
		isReadOnly: false,
		availableWeekNumbers: [1, 2],
		maxNavigableWeek: 2,
		week: {
			sprintWeekNumber: 2,
			weekStartDate: "2026-12-21",
			weekEndDate: "2026-12-27",
			isCurrentWeek: true,
		},
		schedulePreferences: {
			weeklyStudyDays: 5,
			preferredStudyDays: [1, 2, 3, 4, 6],
			restDays: [5, 7],
			dailyMinutes: 45,
			dailyMinuteOverrides: { "6": 60 },
			totalWeeklyMinutes: 240,
			preferredPace: "standard",
			preparationGoal: "balanced",
			upcomingInterviewDate: null,
			targetRole: "Backend Developer",
			goals: "Master SQL transactions",
		},
		pendingNextWeekSchedule: null,
		accessState: {
			accessTier: "paid_pass",
			status: "active",
			hasActivePaidPass: true,
			isPassExpired: false,
			passStartedAt: "2026-12-14T00:00:00.000Z",
			passExpiresAt: "2027-03-14T00:00:00.000Z",
			mockInterviewUnlocked: false,
			diagnosticCompleted: true,
		},
		streak: {
			currentStreak: 3,
			longestStreak: 5,
			activeToday: false,
			lastActiveDate: "2026-12-22",
			effectiveAsOfDate: "2026-12-23",
		},
		activeDayMinMinutes: 10,
		metrics: {
			totalDays: 7,
			plannedDaysCount: 5,
			restDaysCount: 2,
			pausedDaysCount: 0,
			pendingPauseDaysCount: 0,
			activeDaysCount: 2,
			totalPlannedMinutes: 240,
			totalFocusedMinutes: 90,
			totalTasksCount: 4,
			completedTasksCount: 2,
			taskCompletionRatePercent: 50,
		},
		scoringSummary: {
			sprintTaskCompletionPercent: 50,
			activePreparationDaysCount: 2,
			currentStreak: 3,
			longestStreak: 5,
			consistencyPercent: 82.5,
			masteryPercent: 71.2,
			xpTotal: 150,
			preMentorScore: { value: 42.1, max: 60 },
			readinessScore: null,
			decaySuspendedByPassExpiry: false,
		},
		recommendedNextActivity: {
			id: "task-diag-review-1",
			taskType: "diagnostic_review",
			title: "Review Initial Skill Map",
			skillName: "Databases",
			estimatedMinutes: 15,
			completed: false,
			status: "ready",
			actionHint: "Inspect your Initial Skill Map to confirm your focus areas.",
			destinationRef: "/learner/diagnose/report?tab=skill-map",
			availableInCurrentPhase: true,
		},
		days: [
			{
				id: null,
				calendarDate: "2026-12-21",
				dayOfWeek: 1,
				dayName: "Monday",
				sprintWeekNumber: 2,
				dayType: "rest",
				pauseStatus: "none",
				pauseReviewRequestId: null,
				excludedFromConsistency: true,
				suspendsFreshnessDecay: false,
				plannedTasks: [],
				completedTasksCount: 0,
				totalTasksCount: 0,
				plannedMinutes: 0,
				plannedBudgetMinutes: 0,
				focusedMinutes: 0,
				isActiveDay: false,
				persisted: false,
				daySummary: "Before setup",
				dayVisualState: "past_unenrolled",
				hasConfirmedAppointment: false,
			},
			{
				id: "day-2026-12-23",
				calendarDate: "2026-12-23",
				dayOfWeek: 3,
				dayName: "Wednesday",
				sprintWeekNumber: 2,
				dayType: "planned",
				pauseStatus: "none",
				pauseReviewRequestId: null,
				excludedFromConsistency: false,
				suspendsFreshnessDecay: false,
				plannedTasks: [
					{
						id: "task-diag-review-1",
						taskType: "diagnostic_review",
						title: "Review Initial Skill Map",
						skillName: "Databases",
						estimatedMinutes: 15,
						completed: false,
						status: "ready",
						destinationRef: "/learner/diagnose/report?tab=skill-map",
						availableInCurrentPhase: true,
					},
				],
				completedTasksCount: 0,
				totalTasksCount: 1,
				plannedMinutes: 15,
				plannedBudgetMinutes: 45,
				focusedMinutes: 0,
				isActiveDay: false,
				persisted: true,
				daySummary: "Databases",
				dayVisualState: "today",
				hasConfirmedAppointment: false,
			},
		],
		pauseQuotas: {
			todayDate: "2026-12-23",
			config: {
				id: "cfg_pause_v1",
				version: 1,
				limits: {
					maxSelfDeclaredRestDaysPerWeek: 2,
					maxSelfDeclaredExamPauseDaysPerPass: 14,
					maxSelfDeclaredHolidayPauseDaysPerPass: 7,
					requireAdminApprovalAboveDays: 7,
				},
			},
			passWindow: {
				passStartedAt: "2026-12-14T00:00:00.000Z",
				passExpiresAt: "2027-03-14T00:00:00.000Z",
				passStartDate: "2026-12-14",
				passExpiryDate: "2027-03-14",
				hasActivePaidPass: true,
				pausesExtendPassExpiry: false,
			},
			currentWeek: {
				weekStartDate: "2026-12-21",
				weekEndDate: "2026-12-27",
				selfDeclaredRestDaysUsed: 0,
				selfDeclaredRestDaysRemaining: 2,
				scheduledRestDaysCount: 2,
			},
			currentPass: {
				selfDeclaredExamPauseDaysUsed: 0,
				selfDeclaredExamPauseDaysRemaining: 14,
				selfDeclaredHolidayPauseDaysUsed: 0,
				selfDeclaredHolidayPauseDaysRemaining: 7,
				approvedExtendedPauseDaysUsed: 0,
				pendingExtendedPauseDaysCount: 0,
			},
			upcomingAndActivePauses: [],
		},
		pauseOverview: {
			activePause: null,
			scheduledPauses: [],
			pendingApprovalPauses: [],
			recentPauses: [],
		},
		whyThisSprint: null,
		interviewEligibility: {
			canIncludePeerInterview: false,
			canIncludeProInterview: false,
			preMentorScoreUnrounded: 42.1,
			requiredPreMentorScore: 51,
			requiredCheckpointsPassed: 0,
			requiredCheckpointsTotal: 4,
			proInterviewBookedThisWeek: false,
		},
		confirmedAppointments: [],
		latestGeneration: null,
		nextAvailablePreparationDate: "2026-12-23",
		...overrides,
	};
}

afterEach(() => {
	setHttpClientFetchForTests(null);
});

describe("Task 11 — SSLCommerz Hosted Checkout, Callback Verification, Pending Recovery & Risk Hold", () => {
	it("initiates checkout via POST /api/v1/payments/checkout and verifies via strict POST /api/v1/payments/:id/verify", async () => {
		const calls: Array<{ url: string; method: string; body: unknown }> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			calls.push({ url, method, body });

			if (url.endsWith("/api/v1/payments/checkout")) {
				return jsonResponse(
					{
						success: true,
						message: "Checkout initiated",
						data: {
							payment: makeBackendPayment(),
							checkout: {
								gatewayDriver: "sslcommerz",
								paymentGateway: "SSLCommerz",
								environment: "sandbox",
								gatewaySessionKey: "sess_abc",
								gatewayUrl:
									"https://sandbox.sslcommerz.com/EasyCheckOut/testsession123",
								providerRef: "PVN-20261221-ABCD12",
								amountPoisha: 149900,
								amountBdt: "1499.00",
								currency: "BDT",
								reusedExistingPending: false,
							},
							planTerms: {
								configId: "cfg_plans_v1",
								configVersion: 1,
								durationMonths: 3,
								durationDays: 90,
								autoRenewal: false,
								isIllustrative: true,
								refundCutoffCompletedProInterviews: 3,
								refundPolicyDisclosure: "Refundable below 3 pro interviews.",
							},
						},
					},
					201,
				);
			}

			if (url.endsWith(`/api/v1/payments/${PAYMENT_ID}/verify`)) {
				if (body && body.valId === "RISK_VAL_ID") {
					return jsonResponse({
						success: true,
						message: "Payment held for manual risk review.",
						data: {
							payment: makeBackendPayment({
								status: "pending",
								riskReviewRequired: true,
								riskTitle: "High risk transaction flagged",
							}),
							alreadySettled: false,
							outcome: "under_review",
							passActivated: false,
							riskReviewRequestId: REVIEW_REQ_ID,
							enrollment: null,
							batchPlacement: null,
						},
					});
				}
				return jsonResponse({
					success: true,
					message: "Payment verified and pass activated.",
					data: {
						payment: makeBackendPayment({
							status: "completed",
							paymentMethod: "bKash",
							settledAt: "2026-12-21T09:05:00.000Z",
							activatedAt: "2026-12-21T09:05:00.000Z",
							expiresAt: "2027-03-21T09:05:00.000Z",
							batchPlacement: {
								batchId: BATCH_ID,
								batchCode: "AUTO-BACKEND-202612-AA1",
								batchName: "Backend Developer Cohort 1",
								autoCreatedBatch: true,
								alreadyPlaced: false,
							},
						}),
						alreadySettled: false,
						outcome: "completed",
						passActivated: true,
						enrollment: {
							id: ENROLLMENT_ID,
							accessTier: "paid_pass",
							status: "active",
							passStartedAt: "2026-12-21T09:05:00.000Z",
							passExpiresAt: "2027-03-21T09:05:00.000Z",
							batchId: BATCH_ID,
							mockInterviewUnlocked: false,
							verifiedJobsUnlocked: false,
						},
						batchPlacement: {
							batch: {
								id: BATCH_ID,
								code: "AUTO-BACKEND-202612-AA1",
								name: "Backend Developer Cohort 1",
								status: "open",
								startDate: "2026-12-21",
								endDate: "2027-03-21",
								capacity: 60,
								enrolledCount: 1,
								remainingCapacity: 59,
							},
							autoCreatedBatch: true,
							alreadyPlaced: false,
						},
					},
				});
			}

			throw new Error(`Unexpected URL: ${url}`);
		});

		const initiated = await paymentClient.initiatePassCheckout(
			{
				enrollmentId: ENROLLMENT_ID,
				acknowledgedTerms: true,
				idempotencyKey: "sslc_key_12345678",
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(calls[0]?.method, "POST");
		assert.equal(calls[0]?.url, `${BASE_URL}/api/v1/payments/checkout`);
		assert.deepEqual(calls[0]?.body, {
			enrollmentId: ENROLLMENT_ID,
			acknowledgedTerms: true,
			idempotencyKey: "sslc_key_12345678",
		});
		assert.equal(
			initiated.checkout.gatewayUrl,
			"https://sandbox.sslcommerz.com/EasyCheckOut/testsession123",
		);

		// Verify risk-hold outcome ("under_review") and ensure strict payload strips unknown keys
		const riskHeld = await paymentClient.verifyPayment(
			PAYMENT_ID,
			{
				providerRef: "PVN-20261221-ABCD12",
				valId: "RISK_VAL_ID",
			},
			{ baseUrl: BASE_URL },
		);
		assert.deepEqual(calls[1]?.body, {
			providerRef: "PVN-20261221-ABCD12",
			valId: "RISK_VAL_ID",
		});
		assert.equal(riskHeld.outcome, "under_review");
		assert.equal(riskHeld.passActivated, false);
		assert.equal(riskHeld.payment.riskReviewRequired, true);
		assert.equal(riskHeld.riskReviewRequestId, REVIEW_REQ_ID);
		assert.equal(getPaymentStatusLabel("pending", false, true), "Under review");

		// Check pending status sends empty object `{}` and maps settled batchPlacement
		const settled = await paymentClient.checkPaymentStatus(PAYMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.deepEqual(calls[2]?.body, {});
		assert.equal(settled.outcome, "completed");
		assert.equal(settled.passActivated, true);
		assert.equal(settled.payment.paymentMethod, "bKash");
		assert.equal(settled.batchPlacement?.batch.code, "AUTO-BACKEND-202612-AA1");
	});

	it("persists under_review risk-hold and blocks duplicate checkout in selectors", () => {
		const rawStatus: BackendEnrollmentSubscriptionStatus = {
			enrollmentId: ENROLLMENT_ID,
			careerTrack: {
				id: TRACK_ID,
				name: "Backend Developer",
				slug: "backend-developer",
				category: "Software Engineering",
			},
			batch: null,
			accessTier: "free",
			enrollmentStatus: "active",
			subscriptionState: "free",
			hasActivePaidPass: false,
			isPassExpired: false,
			passStartedAt: null,
			passExpiresAt: null,
			daysRemaining: 0,
			autoRenewal: false,
			canPurchaseNewPass: false,
			canRepurchasePass: false,
			professionalInterviewUsage: {
				completedInCurrentPass: 0,
				maxAllowedInPass: 13,
				remainingInPass: 13,
				maxPerWeek: 1,
				interviewDurationMinutes: 10,
				unusedWeeksCarryForward: false,
			},
			scorePreservation: {
				scoreDecaySuspended: false,
				scoreHistoryPreserved: true,
				achievementsPreserved: true,
				achievementsCount: 0,
				activeReadinessPassportsCount: 0,
				readinessPassportRetained: false,
				verifiedJobsUnlocked: false,
				verifiedJobsEverUnlocked: false,
				verifiedJobsRequiresActivePass: false,
				mockInterviewUnlocked: false,
				currentPreMentorScore: 0,
				currentMentorScore: null,
				currentReadinessScore: 0,
			},
			preservedOnExpiry: {
				diagnosticResultsAvailable: true,
				scoreHistoryPreserved: true,
				validPassportsPreserved: false,
				verifiedJobsEligible: false,
			},
			activePlanOffer: {
				configId: "cfg_plans_v1",
				configVersion: 1,
				planName: "3-Month Pass",
				durationMonths: 3,
				durationDays: 90,
				pricePoisha: 149900,
				priceBdt: "1499.00",
				currency: "BDT",
				paymentGateway: "SSLCommerz",
				isIllustrative: true,
				isTestMode: true,
				benefits: [{ id: "sprint", label: "Weekly Sprint" }],
				refundCutoffCompletedProInterviews: 3,
			},
			serviceConditions: ["One-time payment"],
			refundPolicyDisclosure: "Refundable below 3 pro interviews.",
			refundEligibility: {
				paymentId: null,
				eligible: false,
				canRequestServiceFailureReview: false,
				completedProInterviewsInPass: 0,
				refundCutoffCompletedProInterviews: 3,
				reason: "No completed payment.",
				existingRefundRequestStatus: null,
			},
			pendingPayment: makeBackendPayment({
				status: "pending",
				riskReviewRequired: true,
				riskTitle: "Velocity check",
			}),
			latestCompletedPayment: null,
			latestPassPayment: makeBackendPayment({
				status: "pending",
				riskReviewRequired: true,
				riskTitle: "Velocity check",
			}),
		};

		const mapped = mapBackendSubscriptionStatus(rawStatus);
		const enrollment: Enrollment = {
			id: ENROLLMENT_ID,
			learnerId: USER_ID,
			careerTrackSlug: "backend-developer",
			accessTier: "free",
			status: "active",
			enrolledAt: "2026-12-20T00:00:00.000Z",
			onboarding: {
				careerTrackSelectedAt: "2026-12-20T00:00:00.000Z",
				profileCompletedAt: "2026-12-20T00:05:00.000Z",
				cvUploadedAt: "2026-12-20T00:10:00.000Z",
			},
			intakeProfile: null,
			intakeDraft: null,
			cv: null,
			passStartedAt: null,
			passExpiresAt: null,
		};

		const resolved = resolveCheckoutPaymentState({
			localFlowState: "idle",
			subscription: mapped,
			dismissedTerminalPaymentId: null,
		});
		assert.equal(resolved.effectiveState, "under_review");
		assert.equal(resolved.activePayment?.riskTitle, "Velocity check");

		const eligibility = evaluateCheckoutEligibility({
			enrollment,
			subscription: mapped,
			flowState: resolved.effectiveState,
		});
		assert.equal(eligibility.eligible, false);
		assert.match(eligibility.reason ?? "", /risk review/i);

		assert.equal(
			resolveSubscriptionDisplayMode({
				enrollment,
				subscription: mapped,
				flowState: "under_review",
				verifiedPayment: null,
				isRepurchasing: false,
			}),
			"checkout",
		);
	});
});

describe("Task 12 — Payment History Pagination, Receipts, Refund Requests & Batch Unwrapping", () => {
	it("fetches paginated payment history, payment detail, submits refund request, and unwraps { batch }", async () => {
		const requests: Array<{ url: string; method: string; body: unknown }> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			requests.push({ url, method, body });

			if (url.includes("/api/v1/payments/me")) {
				return jsonResponse({
					success: true,
					message: "Payment history fetched",
					data: [
						makeBackendPayment({
							status: "completed",
							paymentMethod: "Nagad",
							settledAt: "2026-12-21T09:05:00.000Z",
						}),
					],
					meta: { page: 2, limit: 10, total: 11 },
				});
			}

			if (url.endsWith(`/api/v1/payments/${PAYMENT_ID}/refund-request`)) {
				return jsonResponse({
					success: true,
					message: "Refund requested",
					data: {
						payment: makeBackendPayment({
							status: "completed",
							refundRequest: {
								status: "pending",
								requestedAt: "2026-12-21T10:00:00.000Z",
								requestedByUserId: USER_ID,
								reason: "Schedule conflict before using interviews",
								serviceFailureClaim: false,
								completedProInterviewsAtRequest: 0,
								refundCutoff: 3,
								eligibleUnderStandardPolicy: true,
							},
						}),
						refundEligibility: {
							paymentId: PAYMENT_ID,
							eligible: false,
							canRequestServiceFailureReview: false,
							completedProInterviewsInPass: 0,
							refundCutoffCompletedProInterviews: 3,
							reason: "Refund request submitted.",
							existingRefundRequestStatus: "pending",
						},
					},
				});
			}

			if (url.endsWith(`/api/v1/payments/${PAYMENT_ID}`)) {
				return jsonResponse({
					success: true,
					message: "Payment detail fetched",
					data: {
						payment: makeBackendPayment({
							status: "completed",
							paymentMethod: "Nagad",
						}),
						refundEligibility: {
							paymentId: PAYMENT_ID,
							eligible: true,
							canRequestServiceFailureReview: true,
							completedProInterviewsInPass: 1,
							refundCutoffCompletedProInterviews: 3,
							reason: "Eligible under standard policy (1/3 used).",
							existingRefundRequestStatus: null,
						},
					},
				});
			}

			if (url.endsWith(`/api/v1/batches/enrollments/${ENROLLMENT_ID}`)) {
				return jsonResponse({
					success: true,
					message: "Batch fetched",
					data: {
						batch: {
							id: BATCH_ID,
							code: "AUTO-BACKEND-202612-001",
							name: "Backend Developer Dec 2026",
							careerTrackSlug: "backend-developer",
							careerTrackName: "Backend Developer",
							status: "open",
							capacity: 60,
							enrolledCount: 12,
							remainingCapacity: 48,
							startDate: "2026-12-21",
							endDate: "2027-03-21",
							joinedAt: "2026-12-21T09:05:00.000Z",
							cycleDurationDays: 90,
							squadRoomAvailable: false,
						},
					},
				});
			}

			if (url.endsWith("/api/v1/batches/me")) {
				return jsonResponse({
					success: true,
					message: "No batch",
					data: { batch: null },
				});
			}

			throw new Error(`Unexpected URL: ${url}`);
		});

		const history = await paymentClient.listMyPayments(
			{ page: 2, limit: 10, status: "completed" },
			{ baseUrl: BASE_URL },
		);
		assert.ok(requests[0]?.url.includes("page=2"));
		assert.ok(requests[0]?.url.includes("limit=10"));
		assert.ok(requests[0]?.url.includes("status=completed"));
		assert.deepEqual(history.meta, { page: 2, limit: 10, total: 11 });
		assert.equal(history.items[0]?.paymentMethod, "Nagad");

		const detail = await paymentClient.getPaymentById(PAYMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(detail.payment.id, PAYMENT_ID);
		assert.equal(detail.refundEligibility?.eligible, true);

		const refund = await paymentClient.requestRefund(
			PAYMENT_ID,
			{
				reason: "  Schedule conflict before using interviews  ",
				serviceFailureClaim: false,
			},
			{ baseUrl: BASE_URL },
		);
		assert.deepEqual(requests[2]?.body, {
			reason: "Schedule conflict before using interviews",
			serviceFailureClaim: false,
		});
		assert.equal(refund.payment.refundRequest?.status, "pending");

		const batch = await paymentClient.getMyBatch(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(batch?.code, "AUTO-BACKEND-202612-001");
		assert.equal(batch?.remainingCapacity, 48);

		const emptyBatch = await paymentClient.getMyBatch(undefined, {
			baseUrl: BASE_URL,
		});
		assert.equal(emptyBatch, null);
	});
});

describe("Task 13 — Sprint Setup Preferences & Persisted Generation Recovery", () => {
	it("fetches/saves strict preferences, strips non-schema generate fields, handles 409 in-progress, and polls generation status", async () => {
		const requests: Array<{ url: string; method: string; body: unknown }> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			requests.push({ url, method, body });

			if (url.endsWith(`/enrollments/${ENROLLMENT_ID}/preferences`)) {
				return jsonResponse({
					success: true,
					message: "Preferences saved",
					data: {
						preferences: {
							enrollmentId: ENROLLMENT_ID,
							preferredStudyDays: [1, 3, 5],
							restDays: [2, 4, 6, 7],
							weeklyStudyDays: 3,
							dailyMinutes: 45,
							dailyMinuteOverrides: { "5": 60 },
							totalWeeklyMinutes: 150,
							preferredPace: "standard",
							preparationGoal: "balanced",
							upcomingInterviewDate: null,
							setupCompleted: false,
						},
					},
				});
			}

			if (url.endsWith(`/enrollments/${ENROLLMENT_ID}/generate`)) {
				if (body?.idempotencyKey === "conflict-key") {
					return jsonResponse(
						{
							success: false,
							message: "A Sprint generation is already in progress.",
							error: {
								code: "SPRINT_GENERATION_IN_PROGRESS",
								details: [{ path: "generationId", message: GENERATION_ID }],
							},
						},
						409,
					);
				}
				return jsonResponse(
					{
						success: true,
						message: "Sprint generated",
						data: makeBackendSprintWeek({
							generationMeta: {
								createdDaysCount: 5,
								updatedDaysCount: 0,
								preservedDaysCount: 2,
								skippedPastDaysCount: 2,
								skippedPostExpiryDaysCount: 0,
								regenerated: false,
							},
						}),
					},
					201,
				);
			}

			if (
				url.endsWith(`/enrollments/${ENROLLMENT_ID}/generations/latest`) ||
				url.endsWith(
					`/enrollments/${ENROLLMENT_ID}/generations/${GENERATION_ID}`,
				)
			) {
				return jsonResponse({
					success: true,
					message: "Generation fetched",
					data: {
						generation: {
							id: GENERATION_ID,
							enrollmentId: ENROLLMENT_ID,
							weekStartDate: "2026-12-21",
							weekEndDate: "2026-12-27",
							sprintWeekNumber: 2,
							triggerSource: "manual_setup",
							status: "processing",
							stage: "matching_tasks",
							packId: null,
							packVersion: null,
							aiWorkflow: "sprint_plan",
							aiProvider: "gemini",
							aiModel: "gemini-2.5-flash",
							promptVersion: "v1",
							generatorMode: "hybrid_ai",
							whyThisSprint: null,
							errorCode: null,
							errorMessage: null,
							startedAt: "2026-12-23T09:00:00.000Z",
							completedAt: null,
						},
					},
				});
			}

			throw new Error(`Unexpected URL: ${url}`);
		});

		// Preferences PUT filters overrides strictly to selected preferredStudyDays
		const savedPrefs = await sprintClient.upsertPreferences(
			ENROLLMENT_ID,
			{
				preferredStudyDays: [5, 1, 3],
				dailyMinutes: 45,
				dailyMinuteOverrides: { 5: 60, 7: 90 }, // 7 is not selected -> must be stripped!
				preferredPace: "standard",
				preparationGoal: "balanced",
				upcomingInterviewDate: null,
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(requests[0]?.method, "PUT");
		assert.deepEqual(requests[0]?.body, {
			preferredStudyDays: [1, 3, 5],
			dailyMinutes: 45,
			dailyMinuteOverrides: { "5": 60 },
			preferredPace: "standard",
			preparationGoal: "balanced",
			upcomingInterviewDate: null,
		});
		assert.deepEqual(savedPrefs.dailyMinuteOverrides, { 5: 60 });

		// Generate POST strips non-schema mock fields (weeklyHours, preferredSchedule, preparationPreferences, goals)
		const generated = await sprintClient.generateWeeklySprint(
			ENROLLMENT_ID,
			{
				preferredStudyDays: [1, 3, 5],
				dailyMinutes: 45,
				dailyMinuteOverrides: { 5: 60 },
				preferredPace: "standard",
				weeklyHours: "10_15",
				preferredSchedule: "flexible",
				preparationPreferences: ["practice"],
				preparationGoal: "balanced",
				goals: "ignored by generate strict schema",
				regenerate: false,
				idempotencyKey: "gen_key_001",
			},
			{ baseUrl: BASE_URL },
		);
		assert.deepEqual(requests[1]?.body, {
			preferredStudyDays: [1, 3, 5],
			dailyMinutes: 45,
			dailyMinuteOverrides: { "5": 60 },
			preferredPace: "standard",
			preparationGoal: "balanced",
			regenerate: false,
			idempotencyKey: "gen_key_001",
		});
		assert.equal(generated.hasGeneratedPlan, true);

		// 409 SPRINT_GENERATION_IN_PROGRESS preserves generationId detail for polling recovery
		await assert.rejects(
			() =>
				sprintClient.generateWeeklySprint(
					ENROLLMENT_ID,
					{ idempotencyKey: "conflict-key" },
					{ baseUrl: BASE_URL },
				),
			(err: unknown) => {
				assert.equal(getErrorStatus(err), 409);
				assert.equal(getErrorCode(err), "SPRINT_GENERATION_IN_PROGRESS");
				assert.equal(getFieldErrors(err).generationId, GENERATION_ID);
				return true;
			},
		);

		const latestGen = await sprintClient.getLatestGeneration(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(latestGen?.stage, "matching_tasks");
		assert.equal(mapSprintGenerationStageToIndex(latestGen?.stage), 1);

		const byIdGen = await sprintClient.getGenerationById(
			ENROLLMENT_ID,
			GENERATION_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(byIdGen?.id, GENERATION_ID);
		assert.equal(mapSprintGenerationStageToIndex("preparing_schedule"), 2);
	});
});

describe("Task 14 & 15 — Weekly Sprint, Rollover Navigation, Activity & PATCH Schedule Rebalancing", () => {
	it("loads current/specific weeks, handles diagnostic_review & past_unenrolled, blocks deferred activity 409, and sends PATCH schedule", async () => {
		const requests: Array<{ url: string; method: string; body: unknown }> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			requests.push({ url, method, body });

			if (url.endsWith(`/enrollments/${ENROLLMENT_ID}/current`)) {
				return jsonResponse({
					success: true,
					message: "Current Sprint fetched",
					data: makeBackendSprintWeek(),
				});
			}

			if (url.endsWith(`/enrollments/${ENROLLMENT_ID}/weeks/1`)) {
				return jsonResponse({
					success: true,
					message: "Week 1 fetched",
					data: makeBackendSprintWeek({
						week: {
							sprintWeekNumber: 1,
							weekStartDate: "2026-12-14",
							weekEndDate: "2026-12-20",
							isCurrentWeek: false,
						},
					}),
				});
			}

			if (url.endsWith(`/enrollments/${ENROLLMENT_ID}/activity`)) {
				return jsonResponse(
					{
						success: false,
						message: "This activity launches in an upcoming milestone.",
						error: { code: "ACTIVITY_MODULE_NOT_AVAILABLE" },
					},
					409,
				);
			}

			if (url.endsWith(`/enrollments/${ENROLLMENT_ID}/schedule`)) {
				return jsonResponse({
					success: true,
					message: "Next week schedule updated",
					data: {
						enrollmentId: ENROLLMENT_ID,
						scopeApplied: "next_week",
						intakeProfile: {},
						mandatoryAssessmentsPreserved: true,
						passExpiresAtUnchanged: true,
						currentWeekUpdated: false,
						nextWeekUpdated: true,
						pendingNextWeekSchedule: {
							effectiveWeekStartDate: "2026-12-28",
							preferredStudyDays: [1, 2, 4, 6],
							dailyMinutes: 60,
							dailyMinuteOverrides: { "6": 90 },
							preferredPace: "intensive",
							preparationGoal: "upcoming_interview",
							upcomingInterviewDate: "2027-01-15",
							totalWeeklyMinutes: 270,
							updatedAt: "2026-12-23T10:00:00.000Z",
						},
						conflicts: [
							{
								interviewId: "int-1",
								interviewType: "professional",
								calendarDate: "2026-12-30",
								scheduledDate: "2026-12-30",
								title: "Professional Mock Interview (10 min)",
								scheduledTimeRange: "8:00 PM – 8:10 PM (Asia/Dhaka)",
								scheduledTimeLabel: "8:00 PM – 8:10 PM (Asia/Dhaka)",
								reason: "DAY_MARKED_REST",
								message: "Confirmed interview stays booked on 2026-12-30.",
							},
						],
						currentWeekSprint: makeBackendSprintWeek(),
					},
				});
			}

			throw new Error(`Unexpected URL: ${url}`);
		});

		const current = await sprintClient.getCurrentWeekSprint(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(current.whyThisSprint, null);
		assert.deepEqual(current.availableWeekNumbers, [1, 2]);
		assert.equal(current.days[0]?.dayVisualState, "past_unenrolled");
		assert.equal(
			current.recommendedNextActivity?.destinationRef,
			"/learner/diagnose/report?tab=skill-map",
		);
		assert.ok(current.recommendedNextActivity);
		assert.equal(getTaskTypeLabel("diagnostic_review"), "Diagnostic review");
		assert.equal(
			getActivityActionLabel(current.recommendedNextActivity),
			"Review Skill Map",
		);

		const week1 = await sprintClient.getSprintWeek(ENROLLMENT_ID, 1, {
			baseUrl: BASE_URL,
		});
		assert.equal(week1.week.sprintWeekNumber, 1);
		assert.equal(week1.week.isCurrentWeek, false);

		// Activity POST strips idempotencyKey/source and propagates 409 ACTIVITY_MODULE_NOT_AVAILABLE
		await assert.rejects(
			() =>
				sprintClient.recordPreparationActivity(
					ENROLLMENT_ID,
					{
						idempotencyKey: "client-only-key",
						source: "quest_mission",
						completedTaskType: "quest_mission",
						focusedMinutesDelta: 20,
					},
					{ baseUrl: BASE_URL },
				),
			(err: unknown) => {
				assert.equal(getErrorStatus(err), 409);
				assert.equal(getErrorCode(err), "ACTIVITY_MODULE_NOT_AVAILABLE");
				return true;
			},
		);
		assert.deepEqual(requests[2]?.body, {
			focusedMinutesDelta: 20,
			completedTaskType: "quest_mission",
		});

		// Schedule edit uses PATCH (not PUT) with strict payload and maps conflicts + pendingNextWeekSchedule
		const scheduleRes = await sprintClient.updateSprintSchedule(
			ENROLLMENT_ID,
			{
				weeklyStudyDays: 4,
				preferredStudyDays: [1, 2, 4, 6],
				dailyMinutes: 60,
				dailyMinuteOverrides: { 6: 90 },
				preferredPace: "intensive",
				weeklyHours: "15_plus", // must be stripped
				preferredSchedule: "flexible", // must be stripped
				preparationPreferences: ["practice"], // must be stripped
				preparationGoal: "upcoming_interview",
				upcomingInterviewDate: "2027-01-15",
				applyToCurrentWeek: false,
				applyToNextWeek: true,
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(requests[3]?.method, "PATCH");
		assert.deepEqual(requests[3]?.body, {
			preferredStudyDays: [1, 2, 4, 6],
			weeklyStudyDays: 4,
			dailyMinutes: 60,
			dailyMinuteOverrides: { "6": 90 },
			preferredPace: "intensive",
			preparationGoal: "upcoming_interview",
			upcomingInterviewDate: "2027-01-15",
			applyToCurrentWeek: false,
			applyToNextWeek: true,
		});
		assert.equal(scheduleRes.scopeApplied, "next_week");
		assert.deepEqual(
			scheduleRes.pendingNextWeekSchedule?.dailyMinuteOverrides,
			{
				6: 90,
			},
		);
		assert.equal(scheduleRes.conflicts[0]?.reason, "DAY_MARKED_REST");
	});
});

describe("Task 16 — Preparation Pause, Extended Pause Approval & Early Resumption", () => {
	it("calls enrollment-scoped pause/extended-pause/resume endpoints with strict payloads and maps canCancel", async () => {
		const requests: Array<{ url: string; method: string; body: unknown }> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const body = init?.body ? JSON.parse(String(init.body)) : undefined;
			requests.push({ url, method, body });

			if (url.endsWith(`/enrollments/${ENROLLMENT_ID}/pauses`)) {
				return jsonResponse({
					success: true,
					message: "Self pause recorded",
					data: {
						enrollmentId: ENROLLMENT_ID,
						dayType: "exam_pause",
						pauseStatus: "self_declared",
						startDate: "2026-12-24",
						endDate: "2026-12-26",
						resumeDate: "2026-12-27",
						calendarDays: 3,
						preparationDays: 2,
						affectedDates: ["2026-12-24", "2026-12-25", "2026-12-26"],
						passExpiresAtUnchanged: true,
						passExpiresAt: "2027-03-14T00:00:00.000Z",
						streak: {
							currentStreak: 3,
							longestStreak: 5,
							activeToday: false,
							lastActiveDate: "2026-12-22",
							effectiveAsOfDate: "2026-12-23",
						},
						pauseQuotas: makeBackendSprintWeek().pauseQuotas,
						days: [],
						pauseRecord: {
							id: PAUSE_ID,
							reasonType: "examination",
							reasonLabel: "Examination pause",
							startDate: "2026-12-24",
							endDate: "2026-12-26",
							resumeDate: "2026-12-27",
							calendarDays: 3,
							preparationDays: 2,
							lifecycleState: "scheduled",
							requiresApproval: false,
							reviewRequestId: null,
							note: null,
							resolutionNote: null,
							canResumeEarly: true,
							canCancel: true,
							resumedAt: null,
							createdAt: "2026-12-23T09:00:00.000Z",
						},
					},
				});
			}

			if (url.endsWith(`/enrollments/${ENROLLMENT_ID}/pauses/2026-12-24`)) {
				return jsonResponse({
					success: true,
					message: "Self pause cancelled",
					data: {
						enrollmentId: ENROLLMENT_ID,
						calendarDate: "2026-12-24",
						previousDayType: "exam_pause",
						day: makeBackendSprintWeek().days[1],
						streak: makeBackendSprintWeek().streak,
						pauseQuotas: makeBackendSprintWeek().pauseQuotas,
					},
				});
			}

			if (
				url.endsWith(`/enrollments/${ENROLLMENT_ID}/extended-pauses`) &&
				method === "POST"
			) {
				return jsonResponse(
					{
						success: true,
						message: "Extended pause submitted",
						data: {
							reviewRequest: {
								id: REVIEW_REQ_ID,
								requestType: "extended_pause",
								status: "open",
								enrollmentId: ENROLLMENT_ID,
								submittedByUserId: USER_ID,
								reason: "Family holiday travel for 10 days.",
								pauseCategory: "holiday",
								startDate: "2026-12-28",
								endDate: "2027-01-06",
								requestedDays: 10,
								calendarDates: ["2026-12-28"],
								doesNotExtendPassExpiry: true,
								resolutionNote: null,
								resolvedAt: null,
								createdAt: "2026-12-23T10:00:00.000Z",
								updatedAt: "2026-12-23T10:00:00.000Z",
							},
							affectedDays: [],
							pauseRecord: {
								id: PAUSE_ID,
								reasonType: "extended",
								reasonLabel: "Extended pause",
								startDate: "2026-12-28",
								endDate: "2027-01-06",
								resumeDate: "2027-01-07",
								calendarDays: 10,
								preparationDays: 7,
								lifecycleState: "approval_pending",
								requiresApproval: true,
								reviewRequestId: REVIEW_REQ_ID,
								note: "Family holiday travel for 10 days.",
								resolutionNote: null,
								canResumeEarly: false,
								canCancel: true,
								resumedAt: null,
								createdAt: "2026-12-23T10:00:00.000Z",
							},
							passExpiresAtUnchanged: true,
							passExpiresAt: "2027-03-14T00:00:00.000Z",
							policyNotice: "Pending Platform Admin review.",
						},
					},
					201,
				);
			}

			if (
				url.endsWith(`/enrollments/${ENROLLMENT_ID}/extended-pauses`) &&
				method === "GET"
			) {
				return jsonResponse({
					success: true,
					message: "Extended pauses listed",
					data: [],
					meta: { page: 1, limit: 20, total: 0 },
				});
			}

			if (
				url.endsWith(
					`/enrollments/${ENROLLMENT_ID}/pauses/${PAUSE_ID}/resume`,
				) ||
				url.endsWith(`/enrollments/${ENROLLMENT_ID}/pauses/resume`)
			) {
				return jsonResponse({
					success: true,
					message: "Pause cancelled",
					data: {
						enrollmentId: ENROLLMENT_ID,
						resumedOnDate: "2026-12-23",
						restoredDates: ["2026-12-28"],
						pauseRecord: {
							id: PAUSE_ID,
							reasonType: "extended",
							reasonLabel: "Extended pause",
							startDate: "2026-12-28",
							endDate: "2027-01-06",
							resumeDate: "2027-01-07",
							calendarDays: 10,
							preparationDays: 7,
							lifecycleState: "cancelled",
							requiresApproval: true,
							reviewRequestId: REVIEW_REQ_ID,
							note: null,
							resolutionNote: null,
							canResumeEarly: false,
							canCancel: false,
							resumedAt: "2026-12-23T10:05:00.000Z",
							createdAt: "2026-12-23T10:00:00.000Z",
						},
						passExpiresAtUnchanged: true,
						passExpiresAt: "2027-03-14T00:00:00.000Z",
					},
				});
			}

			throw new Error(`Unexpected URL: ${url}`);
		});

		const selfPause = await sprintClient.declareSelfPause(
			ENROLLMENT_ID,
			{
				dayType: "exam_pause",
				startDate: "2026-12-24",
				endDate: "2026-12-26",
				note: " ", // blank note must be omitted to satisfy min(2)
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(
			requests[0]?.url,
			`${BASE_URL}/api/v1/sprints/enrollments/${ENROLLMENT_ID}/pauses`,
		);
		assert.deepEqual(requests[0]?.body, {
			dayType: "exam_pause",
			startDate: "2026-12-24",
			endDate: "2026-12-26",
		});
		assert.equal(selfPause.pauseRecord.canCancel, true);

		const cancelledDay = await sprintClient.cancelSelfPause(
			ENROLLMENT_ID,
			"2026-12-24",
			{ baseUrl: BASE_URL },
		);
		assert.equal(requests[1]?.method, "DELETE");
		assert.equal(cancelledDay.calendarDate, "2026-12-24");

		const extended = await sprintClient.submitExtendedPauseRequest(
			ENROLLMENT_ID,
			{
				startDate: "2026-12-28",
				endDate: "2027-01-06",
				pauseCategory: "holiday",
				reason: "Family holiday travel for 10 days.",
			},
			{ baseUrl: BASE_URL },
		);
		assert.deepEqual(requests[2]?.body, {
			startDate: "2026-12-28",
			endDate: "2027-01-06",
			pauseCategory: "holiday",
			reason: "Family holiday travel for 10 days.",
		});
		assert.equal(extended.pauseRecord.canCancel, true);
		assert.equal(extended.pauseRecord.canResumeEarly, false);

		const listed = await sprintClient.listExtendedPauseRequests(
			ENROLLMENT_ID,
			undefined,
			{ baseUrl: BASE_URL },
		);
		assert.deepEqual(listed.items, []);

		// Resume by pauseId hits `/pauses/:pauseId/resume` with strictly `{}` body (NO pauseId in body!)
		const resumedById = await sprintClient.resumePreparation(
			ENROLLMENT_ID,
			PAUSE_ID,
			undefined,
			{ baseUrl: BASE_URL },
		);
		assert.equal(
			requests[4]?.url,
			`${BASE_URL}/api/v1/sprints/enrollments/${ENROLLMENT_ID}/pauses/${PAUSE_ID}/resume`,
		);
		assert.deepEqual(requests[4]?.body, {});
		assert.equal(resumedById.pauseRecord?.lifecycleState, "cancelled");
		assert.equal(getPauseLifecycleLabel("cancelled"), "Cancelled");

		// Resume without pauseId hits `/pauses/resume` with optional note
		await sprintClient.resumePreparation(
			ENROLLMENT_ID,
			undefined,
			"Ready to continue early",
			{ baseUrl: BASE_URL },
		);
		assert.equal(
			requests[5]?.url,
			`${BASE_URL}/api/v1/sprints/enrollments/${ENROLLMENT_ID}/pauses/resume`,
		);
		assert.deepEqual(requests[5]?.body, { note: "Ready to continue early" });

		// Verify pause preview policy check (>7 consecutive days triggers approval requirement)
		const week = makeBackendSprintWeek();
		const preview = computePausePreview({
			reasonType: "holiday",
			startDate: "2026-12-24",
			endDate: "2027-01-02",
			todayDate: "2026-12-23",
			preferredStudyDays: [1, 2, 3, 4, 6],
			sprintDays: [],
			pauseQuotas: week.pauseQuotas as never,
			confirmedAppointments: [],
		});
		assert.equal(preview.valid, true);
		assert.equal(preview.calendarDays, 10);
		assert.equal(preview.requiresApproval, true);
	});

	it("computes live weekly commitment, dynamic 7-day bar durations, custom overrides, and 2x2 goal normalization", () => {
		const draft = {
			preferredStudyDays: [1, 2, 3, 4, 5],
			dailyMinutes: 45,
			isCustomDailyMinutes: false,
			customDailyMinutesText: "",
			dayOverrideInputs: { 2: "60", 6: "90" }, // 6 is unselected rest day -> must not count!
			preferredPace: "standard" as const,
			preparationGoal: "weak_areas" as const,
			upcomingInterviewDate: "",
		};
		const validation = validateScheduleDraft(draft, "2026-12-23");
		assert.equal(validation.valid, true);
		assert.deepEqual(validation.resolvedOverrides, { 2: 60 });

		const commitment = computeWeeklyCommitment(draft, validation);
		assert.equal(commitment.totalMinutes, 4 * 45 + 60);
		assert.equal(commitment.formattedTotal, "4h");
		assert.equal(commitment.activeDaysCount, 5);
		assert.equal(commitment.restDaysCount, 2);
		assert.equal(
			commitment.studyRestSummaryLabel,
			"5 study days · 2 rest days",
		);
		assert.deepEqual(commitment.restDayShorts, ["Sat", "Sun"]);
		assert.equal(commitment.paceLabel, "Standard");
		assert.equal(commitment.focusLabel, "Improve weak areas");
		assert.equal(commitment.maxDayMinutes, 60);
		assert.equal(commitment.weeklyBarDays.length, 7);
		assert.deepEqual(
			commitment.weeklyBarDays.map((d) => ({
				short: d.short,
				minutes: d.minutes,
				isRest: d.isRest,
				durationLabel: d.durationLabel,
			})),
			[
				{ short: "Mon", minutes: 45, isRest: false, durationLabel: "45m" },
				{ short: "Tue", minutes: 60, isRest: false, durationLabel: "60m" },
				{ short: "Wed", minutes: 45, isRest: false, durationLabel: "45m" },
				{ short: "Thu", minutes: 45, isRest: false, durationLabel: "45m" },
				{ short: "Fri", minutes: 45, isRest: false, durationLabel: "45m" },
				{ short: "Sat", minutes: 0, isRest: true, durationLabel: "Rest" },
				{ short: "Sun", minutes: 0, isRest: true, durationLabel: "Rest" },
			],
		);

		// Legacy goal normalization maps cleanly to the 2x2 options
		assert.equal(normalizeSetupPreparationGoal("fundamentals"), "weak_areas");
		assert.equal(
			normalizeSetupPreparationGoal("upcoming_interview"),
			"interview_performance",
		);
		assert.equal(
			normalizeSetupPreparationGoal("problem_solving"),
			"problem_solving",
		);
	});
});

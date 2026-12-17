import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	CheckoutInitiationResult,
	EnrollmentSubscriptionStatus,
	InitiatePassCheckoutInput,
	PassPlanDisclosure,
	PassPlanSnapshot,
	PaymentProviderName,
	PaymentSettlementResult,
	PaymentStatus,
	RefundEligibilityEvaluation,
	RefundRequestMetadata,
	RequestRefundInput,
	SanitizedPaymentRecord,
	VerifyPaymentInput,
} from "@/api/contracts/learner/subscription";
import { formatBdtFromPoisha } from "@/lib/dhaka-date";
import { hasActivePaidPass, isPassExpired } from "@/lib/learner-stage";
import { subscriptionPlanConfig } from "@/mocks/config/policy-defaults";
import { findTrack, requireEnrollment } from "@/mocks/engines/shared";
import { apiFail, mockApi } from "@/mocks/runtime";
import { batchStore } from "@/mocks/stores/batch-store";
import {
	type LearnerRecord,
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildPassPlanSnapshot(): PassPlanSnapshot {
	return {
		configId: subscriptionPlanConfig.configId,
		configVersion: subscriptionPlanConfig.configVersion,
		durationDays: subscriptionPlanConfig.durationDays,
		pricePoisha: subscriptionPlanConfig.pricePoisha,
		currency: subscriptionPlanConfig.currency,
		maxProInterviewsTotal: subscriptionPlanConfig.maxProInterviewsTotal,
		maxProInterviewsPerWeek: subscriptionPlanConfig.maxProInterviewsPerWeek,
		interviewDurationMinutes: subscriptionPlanConfig.interviewDurationMinutes,
		refundCutoffCompletedProInterviews:
			subscriptionPlanConfig.refundCutoffCompletedProInterviews,
		autoRenewal: false,
		isIllustrative: subscriptionPlanConfig.isIllustrative,
	};
}

export function buildServiceConditions(): string[] {
	return [
		`One-time payment of ৳${subscriptionPlanConfig.priceBdt.toLocaleString("en-US")} BDT (illustrative price) for ${subscriptionPlanConfig.durationDays} days of structured Career Track preparation access.`,
		"No automatic renewal or recurring monthly billing. Purchasing a new pass is optional after expiry.",
		"Successful payment verification automatically assigns you to an eligible open Batch for your selected Career Track.",
		`Includes up to ${subscriptionPlanConfig.maxProInterviewsTotal} Professional Mock Interviews (${subscriptionPlanConfig.maxProInterviewsPerWeek} per eligible week, ${subscriptionPlanConfig.interviewDurationMinutes} minutes each). Unused weeks do not carry forward.`,
		"Purchasing a pass does not automatically unlock Professional Mock Interviews, Readiness Passport, or Verified Jobs — those require meeting independent assessment and eligibility thresholds.",
		"When a pass expires, your Skill-Gap Report, historical Sprints, score history, achievements, valid Readiness Passports, and eligible Verified Jobs access remain preserved, and freshness decay is suspended.",
	];
}

export function buildRefundPolicyDisclosure(): string {
	return `Standard refund requests are eligible before completing ${subscriptionPlanConfig.refundCutoffCompletedProInterviews} Professional Mock Interviews under the active 3-Month Pass. Once ${subscriptionPlanConfig.refundCutoffCompletedProInterviews} or more Professional Mock Interviews are completed, standard refunds are unavailable except for verified Pathvani service-delivery failure cases reviewed by Platform Admin.`;
}

function generateProviderRef(): string {
	const ts = Date.now().toString(36).toUpperCase();
	const rand = Math.random()
		.toString(16)
		.slice(2, 8)
		.toUpperCase()
		.padEnd(6, "0");
	return `PVN-${ts}-${rand}`;
}

function generateSandboxToken(): string {
	return `sbx_tok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function evaluateRefundEligibility(
	payment: SanitizedPaymentRecord | null,
	enrollment: Enrollment | null,
): RefundEligibilityEvaluation {
	const fallbackCutoff =
		subscriptionPlanConfig.refundCutoffCompletedProInterviews;

	if (!payment) {
		return {
			paymentId: null,
			eligible: false,
			canRequestServiceFailureReview: false,
			completedProInterviewsInPass: 0,
			refundCutoffCompletedProInterviews: fallbackCutoff,
			reason: "No completed 3-Month Pass purchase found for this enrollment.",
			existingRefundRequestStatus: null,
		};
	}

	const cutoff =
		payment.planSnapshot?.refundCutoffCompletedProInterviews ?? fallbackCutoff;
	const completedCount = enrollment?.completedProInterviewsInPass ?? 0;
	const existingStatus = payment.refundRequest?.status ?? null;

	if (payment.paymentType !== "pass_purchase") {
		return {
			paymentId: payment.id,
			eligible: false,
			canRequestServiceFailureReview: false,
			completedProInterviewsInPass: completedCount,
			refundCutoffCompletedProInterviews: cutoff,
			reason: "Only 3-Month Pass purchases are eligible for pass refunds.",
			existingRefundRequestStatus: existingStatus,
		};
	}

	if (payment.status === "refunded") {
		return {
			paymentId: payment.id,
			eligible: false,
			canRequestServiceFailureReview: false,
			completedProInterviewsInPass: completedCount,
			refundCutoffCompletedProInterviews: cutoff,
			reason: "This payment has already been refunded.",
			existingRefundRequestStatus: existingStatus,
		};
	}

	if (payment.status !== "completed") {
		return {
			paymentId: payment.id,
			eligible: false,
			canRequestServiceFailureReview: false,
			completedProInterviewsInPass: completedCount,
			refundCutoffCompletedProInterviews: cutoff,
			reason: "Only settled (completed) payments can be refunded.",
			existingRefundRequestStatus: existingStatus,
		};
	}

	if (existingStatus === "pending") {
		return {
			paymentId: payment.id,
			eligible: false,
			canRequestServiceFailureReview: false,
			completedProInterviewsInPass: completedCount,
			refundCutoffCompletedProInterviews: cutoff,
			reason: "A refund request for this payment is already pending review.",
			existingRefundRequestStatus: existingStatus,
		};
	}

	if (completedCount >= cutoff) {
		return {
			paymentId: payment.id,
			eligible: false,
			canRequestServiceFailureReview: true,
			completedProInterviewsInPass: completedCount,
			refundCutoffCompletedProInterviews: cutoff,
			reason: `Standard refund cutoff reached (${completedCount}/${cutoff} Professional Mock Interviews completed). Only verified Pathvani service-failure claims may be submitted for Platform Admin review.`,
			existingRefundRequestStatus: existingStatus,
		};
	}

	return {
		paymentId: payment.id,
		eligible: true,
		canRequestServiceFailureReview: true,
		completedProInterviewsInPass: completedCount,
		refundCutoffCompletedProInterviews: cutoff,
		reason: `Eligible under standard refund policy (${completedCount}/${cutoff} Professional Mock Interviews completed).`,
		existingRefundRequestStatus: existingStatus,
	};
}

export function buildEnrollmentSubscriptionStatus(
	record: LearnerRecord,
	asOfDate: Date = new Date(),
): EnrollmentSubscriptionStatus | null {
	const enrollment = record.enrollment;
	if (!enrollment) return null;

	const track = findTrack(enrollment.careerTrackSlug);
	const activePaidPass = hasActivePaidPass(enrollment, asOfDate);
	const passExpired = isPassExpired(enrollment, asOfDate);
	const subscriptionState: EnrollmentSubscriptionStatus["subscriptionState"] =
		enrollment.accessTier === "free"
			? "free"
			: activePaidPass
				? "active_paid_pass"
				: "expired_paid_pass";

	const daysRemaining =
		activePaidPass && enrollment.passExpiresAt
			? Math.max(
					0,
					Math.ceil(
						(new Date(enrollment.passExpiresAt).getTime() -
							asOfDate.getTime()) /
							DAY_MS,
					),
				)
			: 0;

	const passPayments = [...record.payments]
		.filter(
			(p) =>
				p.enrollmentId === enrollment.id && p.paymentType === "pass_purchase",
		)
		.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

	const latestCompleted =
		passPayments.find((p) => p.status === "completed") ?? null;
	const pendingPayment = !activePaidPass
		? (passPayments.find((p) => p.status === "pending") ?? null)
		: null;
	const latestAny = passPayments[0] ?? null;

	const snapshot = latestCompleted?.planSnapshot ?? buildPassPlanSnapshot();
	const completedInPass = enrollment.completedProInterviewsInPass ?? 0;
	const refundEligibility = evaluateRefundEligibility(
		latestCompleted ?? latestAny,
		enrollment,
	);
	const batch = batchStore.getLearnerBatchView(
		enrollment.batchId,
		enrollment.batchJoinedAt ?? enrollment.passStartedAt,
	);

	const activePassportsCount = enrollment.activeReadinessPassportsCount ?? 0;

	return {
		enrollmentId: enrollment.id,
		careerTrack: { slug: track.slug, name: track.title },
		batch,
		accessTier: enrollment.accessTier,
		enrollmentStatus: passExpired ? "expired" : enrollment.status,
		subscriptionState,
		hasActivePaidPass: activePaidPass,
		isPassExpired: passExpired,
		passStartedAt: enrollment.passStartedAt,
		passExpiresAt: enrollment.passExpiresAt,
		daysRemaining,
		autoRenewal: false,
		canPurchaseNewPass: !activePaidPass,
		pendingPayment,
		professionalInterviewUsage: {
			completedInCurrentPass: completedInPass,
			maxAllowedInPass: snapshot.maxProInterviewsTotal,
			remainingInPass: Math.max(
				0,
				snapshot.maxProInterviewsTotal - completedInPass,
			),
			maxPerWeek: snapshot.maxProInterviewsPerWeek,
			interviewDurationMinutes: snapshot.interviewDurationMinutes,
			unusedWeeksCarryForward: false,
		},
		scorePreservation: {
			scoreDecaySuspended: passExpired,
			scoreHistoryPreserved: true,
			achievementsPreserved: true,
			achievementsCount: enrollment.achievementsCount ?? 0,
			activeReadinessPassportsCount: activePassportsCount,
			readinessPassportRetained: activePassportsCount > 0,
			verifiedJobsUnlocked: Boolean(enrollment.verifiedJobsUnlocked),
			verifiedJobsEverUnlocked: Boolean(enrollment.verifiedJobsEverUnlocked),
			verifiedJobsRequiresActivePass: false,
			mockInterviewUnlocked:
				activePaidPass && Boolean(enrollment.mockInterviewUnlocked),
			currentPreMentorScore: enrollment.preMentorScore ?? 0,
			currentMentorScore: enrollment.mentorScore ?? null,
			currentReadinessScore: enrollment.readinessScore ?? 0,
		},
		activePlanOffer: {
			configId: subscriptionPlanConfig.configId,
			configVersion: subscriptionPlanConfig.configVersion,
			durationDays: subscriptionPlanConfig.durationDays,
			pricePoisha: subscriptionPlanConfig.pricePoisha,
			priceBdt: formatBdtFromPoisha(subscriptionPlanConfig.pricePoisha),
			currency: subscriptionPlanConfig.currency,
			isIllustrative: subscriptionPlanConfig.isIllustrative,
			refundCutoffCompletedProInterviews:
				subscriptionPlanConfig.refundCutoffCompletedProInterviews,
		},
		refundEligibility,
		latestPassPayment: latestAny,
		serviceConditions: buildServiceConditions(),
		refundPolicyDisclosure: buildRefundPolicyDisclosure(),
	};
}

export interface ListMyPaymentsFilters {
	status?: PaymentStatus;
	provider?: PaymentProviderName;
}

export const paymentService = {
	getPassPlans(
		careerTrackSlug?: string,
	): Promise<import("@/api/contracts/api").ApiResponse<PassPlanDisclosure>> {
		return mockApi(
			() => ({
				configId: subscriptionPlanConfig.configId,
				configVersion: subscriptionPlanConfig.configVersion,
				careerTrackSlug: careerTrackSlug ?? null,
				planName: subscriptionPlanConfig.planName,
				durationDays: subscriptionPlanConfig.durationDays,
				pricePoisha: subscriptionPlanConfig.pricePoisha,
				priceBdt: formatBdtFromPoisha(subscriptionPlanConfig.pricePoisha),
				currency: subscriptionPlanConfig.currency,
				autoRenewal: false,
				isIllustrative: subscriptionPlanConfig.isIllustrative,
				maxProInterviewsTotal: subscriptionPlanConfig.maxProInterviewsTotal,
				maxProInterviewsPerWeek: subscriptionPlanConfig.maxProInterviewsPerWeek,
				interviewDurationMinutes:
					subscriptionPlanConfig.interviewDurationMinutes,
				refundCutoffCompletedProInterviews:
					subscriptionPlanConfig.refundCutoffCompletedProInterviews,
				supportedProviders: subscriptionPlanConfig.supportedProviders,
				serviceConditions: buildServiceConditions(),
				refundPolicyDisclosure: buildRefundPolicyDisclosure(),
			}),
			"Active 3-Month Pass plan and terms fetched successfully.",
			200,
		);
	},

	getSubscriptionStatus() {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const status = buildEnrollmentSubscriptionStatus(record);
				if (!status) {
					apiFail(
						"ENROLLMENT_NOT_FOUND",
						"Select a Career Track before viewing subscription details.",
					);
				}
				return status;
			},
			"Enrollment subscription status fetched successfully.",
			220,
		);
	},

	initiatePassCheckout(input: InitiatePassCheckoutInput) {
		return mockApi(
			(): CheckoutInitiationResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);

				if (enrollment.id !== input.enrollmentId) {
					apiFail(
						"ENROLLMENT_ACCESS_DENIED",
						"You do not have permission to purchase a pass for this enrollment.",
					);
				}

				if (!input.acknowledgedTerms) {
					apiFail(
						"TERMS_NOT_ACKNOWLEDGED",
						"You must acknowledge the 3-Month Pass service conditions and refund policy before checkout.",
					);
				}

				const now = new Date();
				if (hasActivePaidPass(enrollment, now)) {
					apiFail(
						"ACTIVE_PASS_ALREADY_EXISTS",
						"This enrollment already has an active 3-Month Pass. Passes do not auto-renew; manage your pass from Account and Pass.",
					);
				}

				const track = findTrack(enrollment.careerTrackSlug);
				const planSnapshot = buildPassPlanSnapshot();

				// Idempotent checkout reuse within reuse window
				if (input.idempotencyKey) {
					const reusable = record.payments.find(
						(row) =>
							row.enrollmentId === enrollment.id &&
							row.paymentType === "pass_purchase" &&
							row.status === "pending" &&
							row.idempotencyKey === input.idempotencyKey &&
							row.provider === input.provider &&
							now.getTime() - new Date(row.createdAt).getTime() <=
								subscriptionPlanConfig.idempotencyReuseWindowMs,
					);
					if (reusable) {
						return {
							payment: reusable,
							checkout: {
								gatewayDriver: "sandbox",
								environment: "sandbox",
								providerRef: reusable.providerRef,
								amountPoisha: reusable.amountPoisha,
								amountBdt: reusable.amountBdt,
								currency: "BDT",
								reusedExistingPending: true,
								sandboxVerificationToken:
									reusable.sandboxVerificationToken ?? generateSandboxToken(),
							},
							planTerms: {
								configId: planSnapshot.configId,
								configVersion: planSnapshot.configVersion,
								durationDays: planSnapshot.durationDays,
								autoRenewal: false,
								isIllustrative: planSnapshot.isIllustrative,
								refundCutoffCompletedProInterviews:
									planSnapshot.refundCutoffCompletedProInterviews,
								refundPolicyDisclosure: buildRefundPolicyDisclosure(),
							},
						};
					}
				}

				const nowIso = now.toISOString();
				const providerRef = generateProviderRef();
				const sandboxVerificationToken = generateSandboxToken();

				const newPayment: SanitizedPaymentRecord = {
					id: `pay_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
					userId: user.id,
					enrollmentId: enrollment.id,
					paymentType: "pass_purchase",
					provider: input.provider,
					providerRef,
					amountPoisha: planSnapshot.pricePoisha,
					amountBdt: formatBdtFromPoisha(planSnapshot.pricePoisha),
					currency: "BDT",
					status: "pending",
					settledAt: null,
					createdAt: nowIso,
					updatedAt: nowIso,
					gatewayDriver: "sandbox",
					idempotencyKey: input.idempotencyKey,
					acknowledgedTermsAt: nowIso,
					sandboxVerificationToken,
					planSnapshot,
					batchPlacement: null,
					refundRequest: null,
					failureReason: null,
					cancelledByUser: false,
					careerTrack: { slug: track.slug, name: track.title },
				};

				learnerStore.write(user.id, {
					...record,
					payments: [newPayment, ...record.payments],
				});

				return {
					payment: newPayment,
					checkout: {
						gatewayDriver: "sandbox",
						environment: "sandbox",
						providerRef: newPayment.providerRef,
						amountPoisha: newPayment.amountPoisha,
						amountBdt: newPayment.amountBdt,
						currency: "BDT",
						reusedExistingPending: false,
						sandboxVerificationToken,
					},
					planTerms: {
						configId: planSnapshot.configId,
						configVersion: planSnapshot.configVersion,
						durationDays: planSnapshot.durationDays,
						autoRenewal: false,
						isIllustrative: planSnapshot.isIllustrative,
						refundCutoffCompletedProInterviews:
							planSnapshot.refundCutoffCompletedProInterviews,
						refundPolicyDisclosure: buildRefundPolicyDisclosure(),
					},
				};
			},
			"3-Month Pass checkout initiated.",
			400,
		);
	},

	verifyPayment(paymentId: string, input: VerifyPaymentInput) {
		return mockApi(
			(): PaymentSettlementResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const paymentIndex = record.payments.findIndex(
					(p) => p.id === paymentId,
				);
				if (paymentIndex === -1) {
					apiFail("PAYMENT_NOT_FOUND", "Payment transaction not found.");
				}

				const payment = record.payments[paymentIndex]!;
				if (payment.userId !== user.id) {
					apiFail(
						"PAYMENT_ACCESS_DENIED",
						"You do not have permission to verify this payment.",
					);
				}

				if (input.providerRef && input.providerRef !== payment.providerRef) {
					apiFail(
						"PAYMENT_REFERENCE_MISMATCH",
						"Payment reference does not match this transaction.",
					);
				}

				if (payment.status === "refunded") {
					apiFail(
						"PAYMENT_ALREADY_REFUNDED",
						"This payment has already been refunded.",
					);
				}

				const enrollment = record.enrollment;

				// Idempotent replay protection: already completed payment returns existing state without duplicating activation or Batch membership
				if (payment.status === "completed") {
					const batchView = batchStore.getLearnerBatchView(
						enrollment?.batchId ?? payment.batchPlacement?.batchId,
						enrollment?.batchJoinedAt ?? payment.settledAt,
					);
					return {
						payment,
						alreadySettled: true,
						outcome: "completed",
						passActivated: Boolean(enrollment?.accessTier === "paid_pass"),
						enrollment: enrollment
							? {
									id: enrollment.id,
									accessTier: enrollment.accessTier,
									status: enrollment.status,
									passStartedAt: enrollment.passStartedAt,
									passExpiresAt: enrollment.passExpiresAt,
									batchId: enrollment.batchId ?? null,
									mockInterviewUnlocked: Boolean(
										enrollment.mockInterviewUnlocked,
									),
									verifiedJobsUnlocked: Boolean(
										enrollment.verifiedJobsUnlocked,
									),
								}
							: null,
						batchPlacement: batchView
							? {
									batch: batchView,
									autoCreatedBatch:
										payment.batchPlacement?.autoCreatedBatch ?? false,
									alreadyPlaced: true,
								}
							: null,
					};
				}

				if (
					input.sandboxToken &&
					payment.sandboxVerificationToken &&
					input.sandboxToken !== payment.sandboxVerificationToken
				) {
					apiFail(
						"INVALID_SANDBOX_TOKEN",
						"Sandbox verification token does not match this checkout session.",
					);
				}

				const now = new Date();
				const nowIso = now.toISOString();

				// Pending outcome keeps payment pending without activating paid access
				if (input.outcome === "pending") {
					const updatedPayment: SanitizedPaymentRecord = {
						...payment,
						updatedAt: nowIso,
					};
					const nextPayments = [...record.payments];
					nextPayments[paymentIndex] = updatedPayment;
					learnerStore.write(user.id, { ...record, payments: nextPayments });

					return {
						payment: updatedPayment,
						alreadySettled: false,
						outcome: "pending",
						passActivated: false,
						enrollment: null,
						batchPlacement: null,
					};
				}

				// Failed or cancelled outcome settles transaction as failed without activating pass
				if (input.outcome === "failed" || input.outcome === "cancelled") {
					const updatedPayment: SanitizedPaymentRecord = {
						...payment,
						status: "failed",
						updatedAt: nowIso,
						cancelledByUser: input.outcome === "cancelled",
						failureReason:
							input.outcome === "cancelled"
								? "Sandbox payment was cancelled before completion."
								: "Sandbox payment authorization failed. No pass was activated.",
					};
					const nextPayments = [...record.payments];
					nextPayments[paymentIndex] = updatedPayment;
					learnerStore.write(user.id, { ...record, payments: nextPayments });

					return {
						payment: updatedPayment,
						alreadySettled: false,
						outcome: input.outcome,
						passActivated: false,
						enrollment: null,
						batchPlacement: null,
					};
				}

				// Verified completion path
				if (payment.status === "failed") {
					apiFail(
						"PAYMENT_ALREADY_FAILED",
						"This payment attempt already failed. Please start a new checkout.",
					);
				}

				if (!enrollment || payment.enrollmentId !== enrollment.id) {
					apiFail(
						"ENROLLMENT_NOT_LINKED",
						"Payment record is not linked to an active enrollment.",
					);
				}

				if (hasActivePaidPass(enrollment, now)) {
					apiFail(
						"ACTIVE_PASS_ALREADY_EXISTS",
						"This enrollment already has an active 3-Month Pass.",
					);
				}

				const track = findTrack(enrollment.careerTrackSlug);
				const durationDays =
					payment.planSnapshot?.durationDays ??
					subscriptionPlanConfig.durationDays;
				const passStartedAt = nowIso;
				const passExpiresAt = new Date(
					now.getTime() + durationDays * DAY_MS,
				).toISOString();

				// Automatic open Batch assignment (with auto-Batch creation fallback & duplicate protection)
				const placement = batchStore.placeEnrollmentInOpenBatch({
					enrollmentId: enrollment.id,
					careerTrackSlug: track.slug,
					careerTrackName: track.title,
					currentBatchId: enrollment.batchId,
					joinedAt: nowIso,
					now,
				});

				const updatedEnrollment: Enrollment = {
					...enrollment,
					accessTier: "paid_pass",
					status: "active",
					passStartedAt,
					passExpiresAt,
					batchId: placement.batch.id,
					batchJoinedAt: enrollment.batchJoinedAt ?? nowIso,
					// Purchasing a pass NEVER automatically unlocks professional interviews or Verified Jobs
					mockInterviewUnlocked: Boolean(enrollment.mockInterviewUnlocked),
					verifiedJobsUnlocked: Boolean(enrollment.verifiedJobsUnlocked),
					completedProInterviewsInPass: 0,
				};

				const settledPayment: SanitizedPaymentRecord = {
					...payment,
					status: "completed",
					settledAt: nowIso,
					updatedAt: nowIso,
					failureReason: null,
					cancelledByUser: false,
					batchPlacement: {
						batchId: placement.batch.id,
						batchCode: placement.batch.code,
						batchName: placement.batch.name,
						autoCreatedBatch: placement.autoCreatedBatch,
						alreadyPlaced: placement.alreadyPlaced,
					},
				};

				const nextPayments = [...record.payments];
				nextPayments[paymentIndex] = settledPayment;

				learnerStore.write(user.id, {
					...record,
					enrollment: updatedEnrollment,
					payments: nextPayments,
				});

				return {
					payment: settledPayment,
					alreadySettled: false,
					outcome: "completed",
					passActivated: true,
					enrollment: {
						id: updatedEnrollment.id,
						accessTier: updatedEnrollment.accessTier,
						status: updatedEnrollment.status,
						passStartedAt: updatedEnrollment.passStartedAt,
						passExpiresAt: updatedEnrollment.passExpiresAt,
						batchId: updatedEnrollment.batchId ?? null,
						mockInterviewUnlocked: Boolean(
							updatedEnrollment.mockInterviewUnlocked,
						),
						verifiedJobsUnlocked: Boolean(
							updatedEnrollment.verifiedJobsUnlocked,
						),
					},
					batchPlacement: placement,
				};
			},
			"Payment verification completed.",
			500,
		);
	},

	listMyPayments(filters: ListMyPaymentsFilters = {}) {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);

				if (record.devFlags.failNextPaymentHistory) {
					learnerStore.write(user.id, {
						...record,
						devFlags: { ...record.devFlags, failNextPaymentHistory: false },
					});
					apiFail(
						"PAYMENT_HISTORY_UNAVAILABLE",
						"Simulated network error loading payment history. Try again.",
					);
				}

				const items = [...record.payments]
					.filter((payment) => {
						if (filters.status && payment.status !== filters.status)
							return false;
						if (filters.provider && payment.provider !== filters.provider)
							return false;
						return true;
					})
					.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

				return {
					items,
					total: items.length,
				};
			},
			"Payment history fetched successfully.",
			260,
		);
	},

	getPaymentById(paymentId: string) {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const payment = record.payments.find((p) => p.id === paymentId);
				if (!payment) {
					apiFail("PAYMENT_NOT_FOUND", "Payment transaction not found.");
				}
				const refundEligibility = evaluateRefundEligibility(
					payment,
					record.enrollment,
				);
				return { payment, refundEligibility };
			},
			"Payment details fetched successfully.",
			200,
		);
	},

	requestRefund(paymentId: string, input: RequestRefundInput) {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const idx = record.payments.findIndex((p) => p.id === paymentId);
				if (idx === -1) {
					apiFail("PAYMENT_NOT_FOUND", "Payment transaction not found.");
				}
				const payment = record.payments[idx]!;
				if (payment.paymentType !== "pass_purchase") {
					apiFail(
						"PAYMENT_NOT_REFUNDABLE",
						"Only 3-Month Pass purchase payments can be refunded.",
					);
				}
				if (payment.status === "refunded") {
					apiFail(
						"PAYMENT_ALREADY_REFUNDED",
						"This payment has already been refunded.",
					);
				}
				if (payment.status !== "completed") {
					apiFail(
						"PAYMENT_NOT_REFUNDABLE",
						"Only completed payments are eligible for refund requests.",
					);
				}
				if (payment.refundRequest?.status === "pending") {
					apiFail(
						"REFUND_REQUEST_ALREADY_PENDING",
						"A refund request for this payment is already pending review.",
					);
				}

				const trimmedReason = input.reason.trim();
				if (trimmedReason.length < 10) {
					apiFail(
						"VALIDATION_ERROR",
						"Please provide a clear refund reason (at least 10 characters).",
					);
				}

				const eligibility = evaluateRefundEligibility(
					payment,
					record.enrollment,
				);
				if (!eligibility.eligible && !input.serviceFailureClaim) {
					apiFail("REFUND_CUTOFF_EXCEEDED", eligibility.reason);
				}

				const nowIso = new Date().toISOString();
				const refundRequest: RefundRequestMetadata = {
					status: "pending",
					requestedAt: nowIso,
					requestedByUserId: user.id,
					reason: trimmedReason,
					serviceFailureClaim: input.serviceFailureClaim,
					completedProInterviewsAtRequest:
						eligibility.completedProInterviewsInPass,
					refundCutoff: eligibility.refundCutoffCompletedProInterviews,
					eligibleUnderStandardPolicy: eligibility.eligible,
				};

				const updatedPayment: SanitizedPaymentRecord = {
					...payment,
					updatedAt: nowIso,
					refundRequest,
				};

				const nextPayments = [...record.payments];
				nextPayments[idx] = updatedPayment;
				learnerStore.write(user.id, { ...record, payments: nextPayments });

				return {
					payment: updatedPayment,
					refundEligibility: {
						...eligibility,
						eligible: false,
						existingRefundRequestStatus: "pending" as const,
						reason:
							"Refund request submitted and awaiting Platform Admin review.",
					},
				};
			},
			"Refund request submitted for Platform Admin review.",
			400,
		);
	},

	getMyBatch() {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = record.enrollment;
				if (!enrollment) return null;
				return batchStore.getLearnerBatchView(
					enrollment.batchId,
					enrollment.batchJoinedAt ?? enrollment.passStartedAt,
				);
			},
			"Batch membership fetched successfully.",
			200,
		);
	},
};

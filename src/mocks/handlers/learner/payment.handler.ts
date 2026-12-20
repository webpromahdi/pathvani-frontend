import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	CheckoutInitiationResult,
	EnrollmentSubscriptionStatus,
	GatewayHandoffResult,
	InitiatePassCheckoutInput,
	PassPlanDisclosure,
	PassPlanSnapshot,
	PaymentProviderName,
	PaymentSettlementResult,
	PaymentStatus,
	PaymentVerificationOutcome,
	RefundEligibilityEvaluation,
	RefundRequestMetadata,
	RequestRefundInput,
	SanitizedPaymentRecord,
	VerifyPaymentInput,
} from "@/api/contracts/learner/subscription";
import {
	addCalendarMonthsInDhaka,
	computeRemainingDaysInDhaka,
	formatBdtFromPoisha,
	toDhakaDateString,
} from "@/lib/dhaka-date";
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

export function buildPassPlanSnapshot(): PassPlanSnapshot {
	return {
		configId: subscriptionPlanConfig.configId,
		configVersion: subscriptionPlanConfig.configVersion,
		durationMonths: subscriptionPlanConfig.durationMonths,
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
		`One-time payment of ৳${subscriptionPlanConfig.priceBdt.toLocaleString("en-US")} BDT for ${subscriptionPlanConfig.durationMonths} months of structured Career Track preparation access.`,
		"No automatic renewal or recurring monthly billing. Purchasing another pass is optional after expiry.",
		"Successful payment verification automatically assigns you to an eligible open Batch for your selected Career Track.",
		`Includes up to ${subscriptionPlanConfig.maxProInterviewsTotal} Professional Mock Interviews (${subscriptionPlanConfig.maxProInterviewsPerWeek} per eligible week, ${subscriptionPlanConfig.interviewDurationMinutes} minutes each). Unused weeks do not carry forward.`,
		"Purchasing a pass does not automatically unlock Professional Mock Interviews, Readiness Passport, or Verified Jobs — those require meeting independent assessment and eligibility thresholds.",
		"When a pass expires, your Skill-Gap Report, historical Sprints, score history, achievements, valid Readiness Passports, and eligible Verified Jobs access remain preserved, and freshness decay is suspended.",
	];
}

export function buildRefundPolicyDisclosure(): string {
	return `Refund eligibility and service conditions follow Pathvani's current policy: standard refund requests are reviewed prior to completing ${subscriptionPlanConfig.refundCutoffCompletedProInterviews} Professional Mock Interviews under the active 3-Month Pass, and verified Pathvani service-delivery failures remain eligible for review. Final commercial refund conditions will be confirmed prior to public launch.`;
}

/** Generates a dynamic Pathvani transaction reference in Asia/Dhaka format `PV-YYMMDD-XXXX`. */
export function generateTransactionId(now: Date = new Date()): string {
	const dhakaDate = toDhakaDateString(now);
	const compactDate = `${dhakaDate.slice(2, 4)}${dhakaDate.slice(5, 7)}${dhakaDate.slice(8, 10)}`;
	const randomDigits = String(1000 + Math.floor(Math.random() * 9000));
	return `PV-${compactDate}-${randomDigits}`;
}

function generateGatewaySessionKey(): string {
	return `sslc_sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function generateVerificationToken(): string {
	return `sslc_val_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function mapChannelToProvider(channel: string | null): PaymentProviderName {
	if (!channel) return "sslcommerz";
	const normalized = channel.trim().toLowerCase();
	if (normalized.includes("bkash")) return "bkash";
	if (normalized.includes("nagad")) return "nagad";
	if (
		normalized.includes("visa") ||
		normalized.includes("master") ||
		normalized.includes("amex") ||
		normalized.includes("card")
	) {
		return "card";
	}
	return "sslcommerz";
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

	const daysRemaining = activePaidPass
		? computeRemainingDaysInDhaka(enrollment.passExpiresAt, asOfDate)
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
		careerTrack: {
			slug: track.slug,
			name: track.title,
			category: track.category,
		},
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
		canPurchaseNewPass: !activePaidPass && !pendingPayment,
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
			planName: subscriptionPlanConfig.planName,
			durationMonths: subscriptionPlanConfig.durationMonths,
			durationDays: subscriptionPlanConfig.durationDays,
			pricePoisha: subscriptionPlanConfig.pricePoisha,
			priceBdt: formatBdtFromPoisha(subscriptionPlanConfig.pricePoisha),
			currency: subscriptionPlanConfig.currency,
			paymentGateway: subscriptionPlanConfig.paymentGateway,
			isIllustrative: subscriptionPlanConfig.isIllustrative,
			isTestMode: subscriptionPlanConfig.isTestMode,
			refundCutoffCompletedProInterviews:
				subscriptionPlanConfig.refundCutoffCompletedProInterviews,
		},
		refundEligibility,
		latestPassPayment: latestAny,
		latestCompletedPayment: latestCompleted,
		serviceConditions: buildServiceConditions(),
		refundPolicyDisclosure: buildRefundPolicyDisclosure(),
		devViewHint: record.devFlags.subscriptionViewHint ?? null,
	};
}

/**
 * Internal verified settlement logic shared by `verifyPayment` and `checkPaymentStatus`.
 * Strictly requires a matching verification token or authoritative server-side check.
 */
function settlePaymentRecord(params: {
	userId: string;
	record: LearnerRecord;
	paymentIndex: number;
	outcome: PaymentVerificationOutcome;
	paymentChannel?: string | null;
	failureReason?: string | null;
	now?: Date;
}): PaymentSettlementResult {
	const {
		userId,
		record,
		paymentIndex,
		outcome,
		paymentChannel,
		failureReason,
		now = new Date(),
	} = params;

	const payment = record.payments[paymentIndex];
	if (!payment) {
		apiFail("PAYMENT_NOT_FOUND", "Payment transaction not found.");
	}
	const enrollment = record.enrollment;
	const nowIso = now.toISOString();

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
						mockInterviewUnlocked: Boolean(enrollment.mockInterviewUnlocked),
						verifiedJobsUnlocked: Boolean(enrollment.verifiedJobsUnlocked),
					}
				: null,
			batchPlacement: batchView
				? {
						batch: batchView,
						autoCreatedBatch: payment.batchPlacement?.autoCreatedBatch ?? false,
						alreadyPlaced: true,
					}
				: null,
		};
	}

	// Pending outcome keeps payment pending without activating paid access
	if (outcome === "pending") {
		const updatedPayment: SanitizedPaymentRecord = {
			...payment,
			updatedAt: nowIso,
		};
		const nextPayments = [...record.payments];
		nextPayments[paymentIndex] = updatedPayment;
		learnerStore.write(userId, {
			...record,
			payments: nextPayments,
			devFlags: {
				...record.devFlags,
				subscriptionViewHint: null,
			},
		});

		return {
			payment: updatedPayment,
			alreadySettled: false,
			outcome: "pending",
			passActivated: false,
			enrollment: null,
			batchPlacement: null,
		};
	}

	// Failed or cancelled outcome settles transaction as terminal failed without activating pass
	if (outcome === "failed" || outcome === "cancelled") {
		const updatedPayment: SanitizedPaymentRecord = {
			...payment,
			status: "failed",
			paymentMethod: null,
			updatedAt: nowIso,
			cancelledByUser: outcome === "cancelled",
			failureReason:
				failureReason ??
				(outcome === "cancelled"
					? "Payment was cancelled on SSLCommerz before completion. No money was charged."
					: "SSLCommerz could not authorize this payment. No pass was activated."),
		};
		const nextPayments = [...record.payments];
		nextPayments[paymentIndex] = updatedPayment;
		learnerStore.write(userId, {
			...record,
			payments: nextPayments,
			devFlags: {
				...record.devFlags,
				subscriptionViewHint: null,
			},
		});

		return {
			payment: updatedPayment,
			alreadySettled: false,
			outcome,
			passActivated: false,
			enrollment: null,
			batchPlacement: null,
		};
	}

	// Verified completion path
	if (payment.status === "failed") {
		apiFail(
			"PAYMENT_ALREADY_FAILED",
			"This payment attempt already ended without settlement. Please start a new payment attempt.",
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
	const durationMonths =
		payment.planSnapshot?.durationMonths ??
		subscriptionPlanConfig.durationMonths;
	const activatedAt = nowIso;
	const expiresAt = addCalendarMonthsInDhaka(now, durationMonths);

	// Automatic open Batch assignment (with auto-Batch creation fallback & duplicate protection)
	const placement = batchStore.placeEnrollmentInOpenBatch({
		enrollmentId: enrollment.id,
		careerTrackSlug: track.slug,
		careerTrackName: track.title,
		currentBatchId: enrollment.batchId,
		joinedAt: activatedAt,
		now,
	});

	const resolvedChannel =
		typeof paymentChannel === "string" && paymentChannel.trim().length > 0
			? paymentChannel.trim()
			: null;

	const updatedEnrollment: Enrollment = {
		...enrollment,
		accessTier: "paid_pass",
		status: "active",
		passStartedAt: activatedAt,
		passExpiresAt: expiresAt,
		batchId: placement.batch.id,
		batchJoinedAt: enrollment.batchJoinedAt ?? activatedAt,
		// Purchasing a pass NEVER automatically unlocks Professional Mock Interviews or Verified Jobs
		mockInterviewUnlocked: Boolean(enrollment.mockInterviewUnlocked),
		verifiedJobsUnlocked: Boolean(enrollment.verifiedJobsUnlocked),
		completedProInterviewsInPass: 0,
	};

	const settledPayment: SanitizedPaymentRecord = {
		...payment,
		status: "completed",
		provider: mapChannelToProvider(resolvedChannel),
		paymentGateway: subscriptionPlanConfig.paymentGateway,
		paymentMethod: resolvedChannel,
		settledAt: activatedAt,
		activatedAt,
		expiresAt,
		updatedAt: activatedAt,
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

	learnerStore.write(userId, {
		...record,
		enrollment: updatedEnrollment,
		payments: nextPayments,
		devFlags: {
			...record.devFlags,
			subscriptionViewHint: null,
		},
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
			mockInterviewUnlocked: Boolean(updatedEnrollment.mockInterviewUnlocked),
			verifiedJobsUnlocked: Boolean(updatedEnrollment.verifiedJobsUnlocked),
		},
		batchPlacement: placement,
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
				durationMonths: subscriptionPlanConfig.durationMonths,
				durationDays: subscriptionPlanConfig.durationDays,
				pricePoisha: subscriptionPlanConfig.pricePoisha,
				priceBdt: formatBdtFromPoisha(subscriptionPlanConfig.pricePoisha),
				currency: subscriptionPlanConfig.currency,
				paymentGateway: subscriptionPlanConfig.paymentGateway,
				autoRenewal: false,
				isIllustrative: subscriptionPlanConfig.isIllustrative,
				isTestMode: subscriptionPlanConfig.isTestMode,
				maxProInterviewsTotal: subscriptionPlanConfig.maxProInterviewsTotal,
				maxProInterviewsPerWeek: subscriptionPlanConfig.maxProInterviewsPerWeek,
				interviewDurationMinutes:
					subscriptionPlanConfig.interviewDurationMinutes,
				refundCutoffCompletedProInterviews:
					subscriptionPlanConfig.refundCutoffCompletedProInterviews,
				serviceConditions: buildServiceConditions(),
				refundPolicyDisclosure: buildRefundPolicyDisclosure(),
			}),
			"Active 3-Month Pass plan and terms fetched successfully.",
			180,
		);
	},

	getSubscriptionStatus() {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const asOf = record.mockReferenceNowIso
					? new Date(record.mockReferenceNowIso)
					: new Date();
				const status = buildEnrollmentSubscriptionStatus(record, asOf);
				if (!status) {
					apiFail(
						"ENROLLMENT_NOT_FOUND",
						"Select a Career Track before viewing subscription details.",
					);
				}
				return status;
			},
			"Enrollment subscription status fetched successfully.",
			180,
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
						"You must accept the Terms & Conditions before continuing to SSLCommerz.",
					);
				}

				const now = new Date();
				if (hasActivePaidPass(enrollment, now)) {
					apiFail(
						"ACTIVE_PASS_ALREADY_EXISTS",
						"This enrollment already has an active 3-Month Pass. Additional purchases are disabled while active.",
					);
				}

				const track = findTrack(enrollment.careerTrackSlug);
				const planSnapshot = buildPassPlanSnapshot();

				// Check for any existing unresolved pending transaction for this enrollment
				const existingPending = record.payments.find(
					(row) =>
						row.enrollmentId === enrollment.id &&
						row.paymentType === "pass_purchase" &&
						row.status === "pending",
				);

				if (existingPending) {
					const sameIdempotencyKey =
						Boolean(input.idempotencyKey) &&
						existingPending.idempotencyKey === input.idempotencyKey &&
						now.getTime() - new Date(existingPending.createdAt).getTime() <=
							subscriptionPlanConfig.idempotencyReuseWindowMs;

					if (sameIdempotencyKey) {
						const sessionKey =
							existingPending.gatewaySessionKey ?? generateGatewaySessionKey();
						const verificationToken =
							existingPending.sandboxVerificationToken ??
							generateVerificationToken();
						return {
							payment: existingPending,
							checkout: {
								gatewayDriver: "sslcommerz",
								paymentGateway: subscriptionPlanConfig.paymentGateway,
								environment: "sandbox",
								gatewaySessionKey: sessionKey,
								gatewayUrl: `/learner/subscription?session=${encodeURIComponent(sessionKey)}`,
								providerRef: existingPending.providerRef,
								amountPoisha: existingPending.amountPoisha,
								amountBdt: existingPending.amountBdt,
								currency: "BDT",
								reusedExistingPending: true,
								verificationToken,
							},
							planTerms: {
								configId: planSnapshot.configId,
								configVersion: planSnapshot.configVersion,
								durationMonths: planSnapshot.durationMonths,
								durationDays: planSnapshot.durationDays,
								autoRenewal: false,
								isIllustrative: planSnapshot.isIllustrative,
								refundCutoffCompletedProInterviews:
									planSnapshot.refundCutoffCompletedProInterviews,
								refundPolicyDisclosure: buildRefundPolicyDisclosure(),
							},
						};
					}

					apiFail(
						"PENDING_PAYMENT_EXISTS",
						`Transaction ${existingPending.providerRef} is still awaiting verification. Check its status before starting another payment attempt.`,
					);
				}

				const nowIso = now.toISOString();
				const providerRef = generateTransactionId(now);
				const gatewaySessionKey = generateGatewaySessionKey();
				const verificationToken = generateVerificationToken();

				const newPayment: SanitizedPaymentRecord = {
					id: `pay_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
					userId: user.id,
					enrollmentId: enrollment.id,
					paymentType: "pass_purchase",
					provider: "sslcommerz",
					paymentGateway: subscriptionPlanConfig.paymentGateway,
					paymentMethod: null,
					providerRef,
					amountPoisha: planSnapshot.pricePoisha,
					amountBdt: formatBdtFromPoisha(planSnapshot.pricePoisha),
					currency: "BDT",
					status: "pending",
					settledAt: null,
					activatedAt: null,
					expiresAt: null,
					createdAt: nowIso,
					updatedAt: nowIso,
					gatewayDriver: "sslcommerz",
					gatewaySessionKey,
					idempotencyKey: input.idempotencyKey,
					acknowledgedTermsAt: nowIso,
					sandboxVerificationToken: verificationToken,
					planSnapshot,
					batchPlacement: null,
					refundRequest: null,
					failureReason: null,
					cancelledByUser: false,
					careerTrack: {
						slug: track.slug,
						name: track.title,
						category: track.category,
					},
				};

				learnerStore.write(user.id, {
					...record,
					payments: [newPayment, ...record.payments],
					devFlags: {
						...record.devFlags,
						subscriptionViewHint: null,
					},
				});

				return {
					payment: newPayment,
					checkout: {
						gatewayDriver: "sslcommerz",
						paymentGateway: subscriptionPlanConfig.paymentGateway,
						environment: "sandbox",
						gatewaySessionKey,
						gatewayUrl: `/learner/subscription?session=${encodeURIComponent(gatewaySessionKey)}`,
						providerRef: newPayment.providerRef,
						amountPoisha: newPayment.amountPoisha,
						amountBdt: newPayment.amountBdt,
						currency: "BDT",
						reusedExistingPending: false,
						verificationToken,
					},
					planTerms: {
						configId: planSnapshot.configId,
						configVersion: planSnapshot.configVersion,
						durationMonths: planSnapshot.durationMonths,
						durationDays: planSnapshot.durationDays,
						autoRenewal: false,
						isIllustrative: planSnapshot.isIllustrative,
						refundCutoffCompletedProInterviews:
							planSnapshot.refundCutoffCompletedProInterviews,
						refundPolicyDisclosure: buildRefundPolicyDisclosure(),
					},
				};
			},
			"SSLCommerz checkout session initialized.",
			260,
		);
	},

	/**
	 * Mock-only simulation of the SSLCommerz hosted checkout handoff and gateway return.
	 * Never activates paid access; only returns a simulated gateway callback payload to verify.
	 */
	simulateGatewayHandoff(paymentId: string) {
		return mockApi(
			(): GatewayHandoffResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const payment = record.payments.find((p) => p.id === paymentId);
				if (!payment) {
					apiFail("PAYMENT_NOT_FOUND", "Payment transaction not found.");
				}
				if (payment.userId !== user.id) {
					apiFail(
						"PAYMENT_ACCESS_DENIED",
						"You do not have permission to continue this checkout session.",
					);
				}
				if (payment.status !== "pending") {
					apiFail(
						"PAYMENT_SESSION_CLOSED",
						"This payment session has already reached a final status.",
					);
				}

				const configuredOutcome =
					record.devFlags.nextPaymentOutcome ?? "completed";
				const configuredChannel =
					"mockPaymentChannel" in record.devFlags
						? (record.devFlags.mockPaymentChannel ?? null)
						: "bKash";

				// Single-shot simulation outcomes reset back to default after firing so deliberate retries succeed cleanly
				if (configuredOutcome !== "completed") {
					learnerStore.write(user.id, {
						...record,
						devFlags: {
							...record.devFlags,
							nextPaymentOutcome: "completed",
						},
					});
				}

				if (configuredOutcome === "network_timeout") {
					apiFail(
						"GATEWAY_TIMEOUT",
						"Connection to SSLCommerz timed out before confirmation returned. Your transaction is preserved as pending verification.",
					);
				}

				const failureReason =
					configuredOutcome === "failed"
						? "Payment authorization was declined by the payment provider. No money was charged."
						: configuredOutcome === "cancelled"
							? "You cancelled the checkout session on SSLCommerz before completing payment."
							: null;

				return {
					paymentId: payment.id,
					providerRef: payment.providerRef,
					gatewaySessionKey:
						payment.gatewaySessionKey ?? generateGatewaySessionKey(),
					outcome: configuredOutcome,
					validationToken: payment.sandboxVerificationToken ?? "",
					paymentChannel:
						configuredOutcome === "completed" ? configuredChannel : null,
					failureReason,
				};
			},
			"Simulated SSLCommerz gateway return received.",
			550,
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

				const payment = record.payments[paymentIndex];
				if (!payment) {
					apiFail("PAYMENT_NOT_FOUND", "Payment transaction not found.");
				}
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

				// Idempotent replay protection before checking token on already-completed record
				if (payment.status === "completed") {
					return settlePaymentRecord({
						userId: user.id,
						record,
						paymentIndex,
						outcome: "completed",
					});
				}

				// Strict verification gate: unverified return / missing or mismatched token NEVER activates paid access
				const suppliedToken = input.validationToken ?? input.sandboxToken;
				if (
					!payment.sandboxVerificationToken ||
					!suppliedToken ||
					suppliedToken !== payment.sandboxVerificationToken
				) {
					apiFail(
						"INVALID_VERIFICATION_TOKEN",
						"Unverified payment return cannot activate your 3-Month Pass. Please check your transaction status.",
					);
				}

				const outcome: PaymentVerificationOutcome = input.outcome ?? "pending";
				return settlePaymentRecord({
					userId: user.id,
					record,
					paymentIndex,
					outcome,
					paymentChannel: input.paymentChannel,
				});
			},
			"Payment verification completed.",
			420,
		);
	},

	/**
	 * Reconciles the persisted status of an existing transaction without creating a new attempt.
	 * Safe across browser refreshes and transient network errors.
	 */
	checkPaymentStatus(paymentId: string) {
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

				const payment = record.payments[paymentIndex];
				if (!payment) {
					apiFail("PAYMENT_NOT_FOUND", "Payment transaction not found.");
				}
				if (payment.userId !== user.id) {
					apiFail(
						"PAYMENT_ACCESS_DENIED",
						"You do not have permission to inspect this payment.",
					);
				}

				if (record.devFlags.failNextStatusCheck) {
					learnerStore.write(user.id, {
						...record,
						devFlags: { ...record.devFlags, failNextStatusCheck: false },
					});
					apiFail(
						"PAYMENT_STATUS_CHECK_FAILED",
						"Could not reach SSLCommerz verification right now. Your pending transaction is safely preserved — please try again.",
					);
				}

				if (payment.status === "completed") {
					return settlePaymentRecord({
						userId: user.id,
						record,
						paymentIndex,
						outcome: "completed",
					});
				}

				if (payment.status === "failed") {
					return {
						payment,
						alreadySettled: true,
						outcome: payment.cancelledByUser ? "cancelled" : "failed",
						passActivated: false,
						enrollment: null,
						batchPlacement: null,
					};
				}

				const resolutionOutcome =
					record.devFlags.pendingResolutionOutcome ?? "pending";
				const resolvedChannel =
					"mockPaymentChannel" in record.devFlags
						? (record.devFlags.mockPaymentChannel ?? null)
						: "bKash";

				return settlePaymentRecord({
					userId: user.id,
					record,
					paymentIndex,
					outcome: resolutionOutcome,
					paymentChannel:
						resolutionOutcome === "completed" ? resolvedChannel : null,
				});
			},
			"Payment status checked.",
			380,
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
			220,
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
			180,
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
				const payment = record.payments[idx];
				if (!payment) {
					apiFail("PAYMENT_NOT_FOUND", "Payment transaction not found.");
				}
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
			320,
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
			180,
		);
	},
};

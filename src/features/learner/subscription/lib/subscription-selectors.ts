import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	EnrollmentSubscriptionStatus,
	PassPlanBenefit,
	PassPlanDisclosure,
	PaymentFlowState,
	SanitizedPaymentRecord,
} from "@/api/contracts/learner/subscription";

export type PassBenefitIconId =
	| "sprint"
	| "career_quest"
	| "ai_coach"
	| "peer_interviews"
	| "cv_studio"
	| "pro_interviews"
	| "readiness_passport";

export type PassIncludedBenefit = PassPlanBenefit;

/**
 * Resolves the 3-Month Pass benefit list directly from live backend plan / subscription
 * payloads (`GET /api/v1/payments/plans` or `GET /api/v1/payments/enrollments/:id/subscription`).
 */
export function resolvePassBenefits(
	plan?: Pick<PassPlanDisclosure, "benefits"> | null,
	subscription?: Pick<EnrollmentSubscriptionStatus, "activePlanOffer"> | null,
): PassPlanBenefit[] {
	if (plan?.benefits && plan.benefits.length > 0) {
		return plan.benefits;
	}
	if (
		subscription?.activePlanOffer?.benefits &&
		subscription.activePlanOffer.benefits.length > 0
	) {
		return subscription.activePlanOffer.benefits;
	}
	return [];
}

export interface CheckoutEligibilityResult {
	eligible: boolean;
	reason: string | null;
}

/**
 * Pure selector evaluating whether the learner can initiate a new SSLCommerz checkout attempt.
 * Prevents duplicate attempts while a pass is active, a transaction is pending, or a request is in flight.
 */
export function evaluateCheckoutEligibility(params: {
	enrollment: Enrollment | null;
	subscription: EnrollmentSubscriptionStatus | null;
	flowState: PaymentFlowState;
}): CheckoutEligibilityResult {
	const { enrollment, subscription, flowState } = params;

	if (!enrollment || !subscription) {
		return {
			eligible: false,
			reason: "Select a Career Track before purchasing the 3-Month Pass.",
		};
	}

	if (subscription.hasActivePaidPass) {
		return {
			eligible: false,
			reason: "Your 3-Month Pass is already active.",
		};
	}

	if (subscription.pendingPayment?.riskReviewRequired) {
		return {
			eligible: false,
			reason:
				"A payment for this enrollment is currently under manual risk review by Pathvani. Check its status instead of starting another attempt.",
		};
	}

	if (subscription.pendingPayment) {
		return {
			eligible: false,
			reason:
				"An existing payment transaction is awaiting verification. Check its status before starting another attempt.",
		};
	}

	if (subscription.isPassExpired && subscription.canRepurchasePass === false) {
		return {
			eligible: false,
			reason:
				"Repurchasing the 3-Month Pass is currently unavailable for this enrollment.",
		};
	}

	if (
		flowState === "initiating" ||
		flowState === "processing" ||
		flowState === "verifying" ||
		flowState === "pending" ||
		flowState === "under_review"
	) {
		return {
			eligible: false,
			reason: "A payment attempt is already in progress.",
		};
	}

	return { eligible: true, reason: null };
}

export type SubscriptionScreenMode =
	| "no_track"
	| "payment_success"
	| "active_subscription"
	| "expired_subscription"
	| "checkout";

export interface ResolveSubscriptionModeParams {
	enrollment: Enrollment | null;
	subscription: EnrollmentSubscriptionStatus | null;
	flowState: PaymentFlowState;
	verifiedPayment: SanitizedPaymentRecord | null;
	isRepurchasing: boolean;
}

/**
 * Pure selector resolving which conditional view renders inside `/learner/subscription`.
 * Never reads or trusts URL query parameters for payment activation.
 */
export function resolveSubscriptionDisplayMode(
	params: ResolveSubscriptionModeParams,
): SubscriptionScreenMode {
	const {
		enrollment,
		subscription,
		flowState,
		verifiedPayment,
		isRepurchasing,
	} = params;

	if (!enrollment || !subscription) {
		return "no_track";
	}

	// Verified success screen immediately after server-verified checkout settlement
	if (
		subscription.hasActivePaidPass &&
		flowState === "successful" &&
		verifiedPayment !== null
	) {
		return "payment_success";
	}

	// Active subscription revisit (blocks additional purchases)
	if (subscription.hasActivePaidPass) {
		return "active_subscription";
	}

	// Expired subscription defaults to expired summary unless learner clicked Purchase Again
	// or already has an unresolved renewal payment / active checkout flow
	if (subscription.isPassExpired) {
		const hasActiveRenewalFlow =
			isRepurchasing ||
			Boolean(subscription.pendingPayment) ||
			flowState === "initiating" ||
			flowState === "processing" ||
			flowState === "verifying" ||
			flowState === "pending" ||
			flowState === "under_review" ||
			flowState === "failed" ||
			flowState === "cancelled";
		return hasActiveRenewalFlow ? "checkout" : "expired_subscription";
	}

	return "checkout";
}

/**
 * Determines the effective inline payment state on the checkout view,
 * reconciling local in-flight state with persisted mock/backend transaction state across refreshes.
 */
export function resolveCheckoutPaymentState(params: {
	localFlowState: PaymentFlowState;
	subscription: EnrollmentSubscriptionStatus;
	dismissedTerminalPaymentId: string | null;
}): {
	effectiveState: PaymentFlowState;
	activePayment: SanitizedPaymentRecord | null;
} {
	const { localFlowState, subscription, dismissedTerminalPaymentId } = params;

	// Live in-flight transitions always take precedence
	if (
		localFlowState === "initiating" ||
		localFlowState === "processing" ||
		localFlowState === "verifying"
	) {
		return {
			effectiveState: localFlowState,
			activePayment: subscription.pendingPayment,
		};
	}

	// Persisted risk-held or pending payment survives browser refresh and blocks new payment attempts
	if (subscription.pendingPayment) {
		if (subscription.pendingPayment.riskReviewRequired) {
			return {
				effectiveState: "under_review",
				activePayment: subscription.pendingPayment,
			};
		}
		return {
			effectiveState: "pending",
			activePayment: subscription.pendingPayment,
		};
	}

	if (localFlowState === "under_review") {
		return {
			effectiveState: "under_review",
			activePayment:
				subscription.pendingPayment ?? subscription.latestPassPayment,
		};
	}

	// Local terminal failure / cancellation from the current session
	if (localFlowState === "failed" || localFlowState === "cancelled") {
		return {
			effectiveState: localFlowState,
			activePayment: subscription.latestPassPayment,
		};
	}

	// Persisted terminal failure / cancellation (e.g., from dev scenario or reload before Try Again)
	const latest = subscription.latestPassPayment;
	if (
		latest &&
		latest.status === "failed" &&
		latest.id !== dismissedTerminalPaymentId
	) {
		return {
			effectiveState: latest.cancelledByUser ? "cancelled" : "failed",
			activePayment: latest,
		};
	}

	return {
		effectiveState: "idle",
		activePayment: null,
	};
}

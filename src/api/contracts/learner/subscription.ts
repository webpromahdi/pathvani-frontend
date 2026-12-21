import type {
	AccessTier,
	EnrollmentStatus,
} from "@/api/contracts/learner/enrollment";

export type PaymentGatewayName = "SSLCommerz";
export type PaymentProviderName =
	| "sslcommerz"
	| "bkash"
	| "nagad"
	| "card"
	| "manual_sandbox";
export type PaymentStatus = "pending" | "completed" | "failed" | "refunded";
export type PaymentType =
	| "pass_purchase"
	| "pass_refund"
	| "mentor_payout"
	| "recruiter_fee";
export type PaymentGatewayDriver = "sslcommerz" | "sandbox";
export type PaymentVerificationOutcome =
	| "completed"
	| "pending"
	| "failed"
	| "cancelled"
	| "under_review";

export type PaymentFlowState =
	| "idle"
	| "initiating"
	| "processing"
	| "verifying"
	| "pending"
	| "under_review"
	| "successful"
	| "failed"
	| "cancelled";

export type SubscriptionState =
	| "free"
	| "active_paid_pass"
	| "expired_paid_pass";

export type RefundRequestStatus = "pending" | "approved" | "rejected";

export type BatchStatus = "open" | "full" | "active" | "completed" | "archived";

export interface PassPlanSnapshot {
	configId: string;
	configVersion: number;
	durationMonths: number;
	durationDays: number;
	pricePoisha: number;
	currency: "BDT";
	maxProInterviewsTotal: number;
	maxProInterviewsPerWeek: number;
	interviewDurationMinutes: number;
	refundCutoffCompletedProInterviews: number;
	autoRenewal: false;
	isIllustrative: boolean;
}

export interface PassPlanBenefit {
	id: string;
	label: string;
}

export interface PreservedOnExpirySummary {
	diagnosticResultsAvailable: boolean;
	scoreHistoryPreserved: true;
	validPassportsPreserved: boolean;
	verifiedJobsEligible: boolean;
}

export interface PassPlanDisclosure {
	configId: string;
	configVersion: number;
	careerTrackId?: string | null;
	careerTrackSlug: string | null;
	planName: string;
	durationMonths: number;
	durationDays: number;
	pricePoisha: number;
	priceBdt: string;
	currency: "BDT";
	paymentGateway: PaymentGatewayName;
	autoRenewal: false;
	isIllustrative: boolean;
	isTestMode: boolean;
	maxProInterviewsTotal: number;
	maxProInterviewsPerWeek: number;
	interviewDurationMinutes: number;
	refundCutoffCompletedProInterviews: number;
	benefits?: PassPlanBenefit[];
	serviceConditions: string[];
	refundPolicyDisclosure: string;
}

export interface RefundRequestMetadata {
	status: RefundRequestStatus;
	requestedAt: string;
	requestedByUserId: string;
	reason: string;
	serviceFailureClaim: boolean;
	completedProInterviewsAtRequest: number;
	refundCutoff: number;
	eligibleUnderStandardPolicy: boolean;
	reviewedAt?: string;
	resolutionNote?: string;
}

export interface BatchPlacementMetadata {
	batchId: string;
	batchCode: string;
	batchName: string;
	autoCreatedBatch: boolean;
	alreadyPlaced: boolean;
}

export interface SanitizedPaymentRecord {
	id: string;
	userId: string;
	enrollmentId: string | null;
	paymentType: PaymentType;
	provider: PaymentProviderName;
	/** Hosted payment gateway name (SSLCommerz). */
	paymentGateway: PaymentGatewayName;
	/**
	 * Specific channel returned by the gateway only after verified settlement
	 * (e.g., "bKash", "Nagad", "Visa"). Nullable until verified.
	 */
	paymentMethod: string | null;
	providerRef: string;
	amountPoisha: number;
	amountBdt: string;
	currency: "BDT";
	status: PaymentStatus;
	settledAt: string | null;
	activatedAt: string | null;
	expiresAt: string | null;
	createdAt: string;
	updatedAt: string;
	gatewayDriver: PaymentGatewayDriver | null;
	gatewaySessionKey?: string | null;
	gatewayUrl?: string | null;
	idempotencyKey?: string;
	acknowledgedTermsAt?: string;
	sandboxVerificationToken?: string;
	riskReviewRequired?: boolean;
	riskTitle?: string | null;
	planSnapshot: PassPlanSnapshot | null;
	batchPlacement: BatchPlacementMetadata | null;
	refundRequest: RefundRequestMetadata | null;
	failureReason: string | null;
	cancelledByUser?: boolean;
	careerTrack: {
		id?: string;
		slug: string;
		name: string;
		category?: string;
	} | null;
}

export interface RefundEligibilityEvaluation {
	paymentId: string | null;
	eligible: boolean;
	canRequestServiceFailureReview: boolean;
	completedProInterviewsInPass: number;
	refundCutoffCompletedProInterviews: number;
	reason: string;
	existingRefundRequestStatus: RefundRequestStatus | null;
}

export interface LearnerBatchView {
	id: string;
	code: string;
	name: string;
	careerTrackSlug: string;
	careerTrackName: string;
	status: BatchStatus;
	capacity: number;
	enrolledCount: number;
	remainingCapacity: number;
	startDate: string;
	endDate: string | null;
	joinedAt: string | null;
	cycleDurationDays: number;
}

export interface EnrollmentSubscriptionStatus {
	enrollmentId: string;
	careerTrack: {
		slug: string;
		name: string;
		category: string;
	} | null;
	batch: LearnerBatchView | null;
	accessTier: AccessTier;
	enrollmentStatus: EnrollmentStatus;
	subscriptionState: SubscriptionState;
	hasActivePaidPass: boolean;
	isPassExpired: boolean;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	daysRemaining: number;
	autoRenewal: false;
	canPurchaseNewPass: boolean;
	canRepurchasePass?: boolean;
	pendingPayment: SanitizedPaymentRecord | null;
	professionalInterviewUsage: {
		completedInCurrentPass: number;
		maxAllowedInPass: number;
		remainingInPass: number;
		maxPerWeek: number;
		interviewDurationMinutes: number;
		unusedWeeksCarryForward: false;
	};
	scorePreservation: {
		scoreDecaySuspended: boolean;
		scoreHistoryPreserved: true;
		achievementsPreserved: true;
		achievementsCount: number;
		activeReadinessPassportsCount: number;
		readinessPassportRetained: boolean;
		verifiedJobsUnlocked: boolean;
		verifiedJobsEverUnlocked: boolean;
		verifiedJobsRequiresActivePass: false;
		mockInterviewUnlocked: boolean;
		currentPreMentorScore: number;
		currentMentorScore: number | null;
		currentReadinessScore: number;
	};
	preservedOnExpiry?: PreservedOnExpirySummary;
	activePlanOffer: {
		configId: string;
		configVersion: number;
		planName: string;
		durationMonths: number;
		durationDays: number;
		pricePoisha: number;
		priceBdt: string;
		currency: "BDT";
		paymentGateway: PaymentGatewayName;
		isIllustrative: boolean;
		isTestMode: boolean;
		benefits?: PassPlanBenefit[];
		refundCutoffCompletedProInterviews: number;
	};
	refundEligibility: RefundEligibilityEvaluation;
	latestPassPayment: SanitizedPaymentRecord | null;
	latestCompletedPayment: SanitizedPaymentRecord | null;
	serviceConditions: string[];
	refundPolicyDisclosure: string;
}

export interface InitiatePassCheckoutInput {
	enrollmentId: string;
	acknowledgedTerms: true;
	provider?: PaymentProviderName;
	idempotencyKey?: string;
	restrictChannel?: boolean;
	customerPhone?: string;
}

export interface CheckoutInitiationResult {
	payment: SanitizedPaymentRecord;
	checkout: {
		gatewayDriver: PaymentGatewayDriver;
		paymentGateway: PaymentGatewayName;
		environment: "sandbox" | "live";
		gatewaySessionKey: string | null;
		gatewayUrl: string;
		providerRef: string;
		amountPoisha: number;
		amountBdt: string;
		currency: "BDT";
		reusedExistingPending: boolean;
		sandboxVerificationToken?: string;
	};
	planTerms: {
		configId: string;
		configVersion: number;
		durationMonths: number;
		durationDays: number;
		autoRenewal: false;
		isIllustrative: boolean;
		refundCutoffCompletedProInterviews: number;
		refundPolicyDisclosure: string;
	};
}

export interface VerifyPaymentInput {
	providerRef?: string;
	valId?: string;
	sandboxToken?: string;
	outcome?: "completed" | "failed" | "cancelled" | "risk_hold";
}

export interface ListMyPaymentsFilters {
	page?: number;
	limit?: number;
	enrollmentId?: string;
	status?: PaymentStatus;
	paymentType?: PaymentType;
	provider?: PaymentProviderName;
}

export interface PaymentHistoryPayload {
	items: SanitizedPaymentRecord[];
	meta: {
		page: number;
		limit: number;
		total: number;
	};
}

export interface PaymentDetailPayload {
	payment: SanitizedPaymentRecord;
	refundEligibility: RefundEligibilityEvaluation | null;
}

export interface RefundRequestPayload {
	payment: SanitizedPaymentRecord;
	refundEligibility: RefundEligibilityEvaluation;
}

export interface PaymentSettlementResult {
	payment: SanitizedPaymentRecord;
	alreadySettled: boolean;
	outcome: PaymentVerificationOutcome;
	passActivated: boolean;
	riskReviewRequestId?: string | null;
	enrollment: {
		id: string;
		accessTier: AccessTier;
		status: EnrollmentStatus;
		passStartedAt: string | null;
		passExpiresAt: string | null;
		batchId: string | null;
		mockInterviewUnlocked: boolean;
		verifiedJobsUnlocked: boolean;
	} | null;
	batchPlacement: {
		batch: LearnerBatchView;
		autoCreatedBatch: boolean;
		alreadyPlaced: boolean;
	} | null;
}

export interface RequestRefundInput {
	reason: string;
	serviceFailureClaim: boolean;
}

/* -------------------------------------------------------------------------- */
/* Backend REST DTOs & mappers (Groups 16 & 21)                               */
/* -------------------------------------------------------------------------- */

export interface BackendEnrollmentBatchSummary {
	id: string;
	name: string;
	code: string;
	status: BatchStatus;
	startDate: string;
	endDate: string | null;
	careerTrackId?: string;
	careerTrackSlug?: string;
	careerTrackName?: string;
	capacity?: number;
	enrolledCount?: number;
	remainingCapacity?: number;
	joinedAt?: string | null;
	cycleDurationDays?: number;
	squadRoomAvailable?: false;
}

export interface BackendSanitizedPaymentRecord {
	id: string;
	userId: string;
	enrollmentId: string | null;
	paymentType: PaymentType;
	provider: PaymentProviderName;
	paymentGateway: PaymentGatewayName;
	paymentMethod: string | null;
	providerRef: string;
	amountPoisha: number;
	amountBdt: string;
	currency: string;
	status: PaymentStatus;
	settledAt: string | null;
	activatedAt: string | null;
	expiresAt: string | null;
	cancelledByUser?: boolean;
	riskReviewRequired?: boolean;
	riskTitle?: string | null;
	createdAt: string;
	updatedAt: string;
	gatewayDriver: PaymentGatewayDriver | null;
	gatewayUrl?: string | null;
	planSnapshot: PassPlanSnapshot | null;
	batchPlacement: {
		batchId: string;
		batchCode: string;
		batchName?: string;
		autoCreatedBatch: boolean;
		alreadyPlaced: boolean;
	} | null;
	refundRequest: RefundRequestMetadata | null;
	failureReason: string | null;
	careerTrack?: {
		id: string;
		name: string;
		slug: string;
	} | null;
}

export interface BackendEnrollmentSubscriptionStatus {
	enrollmentId: string;
	careerTrack: {
		id: string;
		name: string;
		slug: string;
		category?: string;
	} | null;
	batch: BackendEnrollmentBatchSummary | null;
	accessTier: AccessTier;
	enrollmentStatus: EnrollmentStatus;
	subscriptionState: SubscriptionState;
	hasActivePaidPass: boolean;
	isPassExpired: boolean;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	daysRemaining: number;
	autoRenewal: false;
	canPurchaseNewPass: boolean;
	canRepurchasePass: boolean;
	professionalInterviewUsage: EnrollmentSubscriptionStatus["professionalInterviewUsage"];
	scorePreservation: EnrollmentSubscriptionStatus["scorePreservation"];
	preservedOnExpiry: PreservedOnExpirySummary;
	activePlanOffer: {
		configId: string;
		configVersion: number;
		planName: string;
		durationMonths: number;
		durationDays: number;
		pricePoisha: number;
		priceBdt: string;
		currency: "BDT";
		paymentGateway: PaymentGatewayName;
		isIllustrative: boolean;
		isTestMode: boolean;
		benefits: PassPlanBenefit[];
		refundCutoffCompletedProInterviews: number;
	};
	serviceConditions: string[];
	refundPolicyDisclosure: string;
	refundEligibility: RefundEligibilityEvaluation;
	pendingPayment: BackendSanitizedPaymentRecord | null;
	latestCompletedPayment: BackendSanitizedPaymentRecord | null;
	latestPassPayment: BackendSanitizedPaymentRecord | null;
}

export interface BackendCheckoutInitiationResult {
	payment: BackendSanitizedPaymentRecord;
	checkout: {
		gatewayDriver: PaymentGatewayDriver;
		paymentGateway: PaymentGatewayName;
		environment: "sandbox" | "live";
		gatewaySessionKey: string | null;
		gatewayUrl: string;
		providerRef: string;
		amountPoisha: number;
		amountBdt: string;
		currency: "BDT";
		reusedExistingPending: boolean;
		sandboxVerificationToken?: string;
	};
	planTerms: {
		configId: string;
		configVersion: number;
		durationMonths: number;
		durationDays: number;
		autoRenewal: false;
		isIllustrative: boolean;
		refundCutoffCompletedProInterviews: number;
		refundPolicyDisclosure: string;
	};
}

export interface BackendPaymentSettlementResult {
	payment: BackendSanitizedPaymentRecord;
	alreadySettled: boolean;
	outcome: PaymentVerificationOutcome;
	passActivated: boolean;
	riskReviewRequestId?: string | null;
	enrollment: {
		id: string;
		accessTier: AccessTier;
		status: EnrollmentStatus;
		passStartedAt: string | null;
		passExpiresAt: string | null;
		batchId: string | null;
		mockInterviewUnlocked: boolean;
		verifiedJobsUnlocked: boolean;
	} | null;
	batchPlacement: {
		batch: BackendEnrollmentBatchSummary;
		autoCreatedBatch: boolean;
		alreadyPlaced: boolean;
	} | null;
}

export interface BackendPaymentDetailResult {
	payment: BackendSanitizedPaymentRecord;
	refundEligibility: RefundEligibilityEvaluation | null;
}

export interface BackendRefundRequestResult {
	payment: BackendSanitizedPaymentRecord;
	refundEligibility: RefundEligibilityEvaluation;
}

export interface BackendBatchWrapper {
	batch: BackendEnrollmentBatchSummary | null;
}

export function buildInitiatePassCheckoutPayload(
	input: InitiatePassCheckoutInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {
		enrollmentId: input.enrollmentId,
		acknowledgedTerms: true,
	};
	if (input.provider) {
		body.provider = input.provider;
	}
	const trimmedKey = input.idempotencyKey?.trim();
	if (trimmedKey && trimmedKey.length >= 8) {
		body.idempotencyKey = trimmedKey;
	}
	if (input.restrictChannel !== undefined) {
		body.restrictChannel = input.restrictChannel;
	}
	const trimmedPhone = input.customerPhone?.trim();
	if (trimmedPhone && trimmedPhone.length >= 6) {
		body.customerPhone = trimmedPhone;
	}
	return body;
}

export function buildVerifyPaymentPayload(
	input?: VerifyPaymentInput,
): Record<string, unknown> {
	if (!input) return {};
	const body: Record<string, unknown> = {};
	const providerRef = input.providerRef?.trim();
	if (providerRef) {
		body.providerRef = providerRef;
	}
	const valId = input.valId?.trim();
	if (valId) {
		body.valId = valId;
	}
	const sandboxToken = input.sandboxToken?.trim();
	if (sandboxToken) {
		body.sandboxToken = sandboxToken;
	}
	if (
		input.outcome === "completed" ||
		input.outcome === "failed" ||
		input.outcome === "cancelled" ||
		input.outcome === "risk_hold"
	) {
		body.outcome = input.outcome;
	}
	return body;
}

export function buildRequestRefundPayload(
	input: RequestRefundInput,
): RequestRefundInput {
	return {
		reason: input.reason.trim(),
		serviceFailureClaim: Boolean(input.serviceFailureClaim),
	};
}

export function mapBackendBatchSummary(
	raw: BackendEnrollmentBatchSummary | null | undefined,
	fallbackTrack?: { slug?: string; name?: string } | null,
): LearnerBatchView | null {
	if (!raw) return null;
	return {
		id: raw.id,
		code: raw.code,
		name: raw.name,
		careerTrackSlug: raw.careerTrackSlug ?? fallbackTrack?.slug ?? "",
		careerTrackName: raw.careerTrackName ?? fallbackTrack?.name ?? "",
		status: raw.status,
		capacity: raw.capacity ?? 60,
		enrolledCount: raw.enrolledCount ?? 0,
		remainingCapacity: raw.remainingCapacity ?? 0,
		startDate: raw.startDate,
		endDate: raw.endDate ?? null,
		joinedAt: raw.joinedAt ?? null,
		cycleDurationDays: raw.cycleDurationDays ?? 90,
	};
}

export function mapBackendPaymentRecord(
	raw: BackendSanitizedPaymentRecord | null | undefined,
): SanitizedPaymentRecord | null {
	if (!raw) return null;
	return {
		id: raw.id,
		userId: raw.userId,
		enrollmentId: raw.enrollmentId,
		paymentType: raw.paymentType,
		provider: raw.provider,
		paymentGateway: raw.paymentGateway ?? "SSLCommerz",
		paymentMethod: raw.paymentMethod ?? null,
		providerRef: raw.providerRef,
		amountPoisha: raw.amountPoisha,
		amountBdt: raw.amountBdt,
		currency: "BDT",
		status: raw.status,
		settledAt: raw.settledAt ?? null,
		activatedAt: raw.activatedAt ?? null,
		expiresAt: raw.expiresAt ?? null,
		createdAt: raw.createdAt,
		updatedAt: raw.updatedAt,
		gatewayDriver: raw.gatewayDriver ?? null,
		gatewayUrl: raw.gatewayUrl ?? null,
		cancelledByUser: raw.cancelledByUser === true,
		riskReviewRequired: raw.riskReviewRequired === true,
		riskTitle: raw.riskTitle ?? null,
		planSnapshot: raw.planSnapshot ?? null,
		batchPlacement: raw.batchPlacement
			? {
					batchId: raw.batchPlacement.batchId,
					batchCode: raw.batchPlacement.batchCode,
					batchName:
						raw.batchPlacement.batchName ?? raw.batchPlacement.batchCode,
					autoCreatedBatch: raw.batchPlacement.autoCreatedBatch,
					alreadyPlaced: raw.batchPlacement.alreadyPlaced,
				}
			: null,
		refundRequest: raw.refundRequest ?? null,
		failureReason: raw.failureReason ?? null,
		careerTrack: raw.careerTrack
			? {
					id: raw.careerTrack.id,
					slug: raw.careerTrack.slug,
					name: raw.careerTrack.name,
				}
			: null,
	};
}

export function mapBackendCheckoutInitiationResult(
	raw: BackendCheckoutInitiationResult,
): CheckoutInitiationResult {
	const payment = mapBackendPaymentRecord(raw.payment);
	if (!payment) {
		throw new Error("Missing payment record in checkout response.");
	}
	return {
		payment,
		checkout: {
			gatewayDriver: raw.checkout.gatewayDriver,
			paymentGateway: raw.checkout.paymentGateway ?? "SSLCommerz",
			environment: raw.checkout.environment,
			gatewaySessionKey: raw.checkout.gatewaySessionKey ?? null,
			gatewayUrl: raw.checkout.gatewayUrl,
			providerRef: raw.checkout.providerRef,
			amountPoisha: raw.checkout.amountPoisha,
			amountBdt: raw.checkout.amountBdt,
			currency: "BDT",
			reusedExistingPending: raw.checkout.reusedExistingPending === true,
			sandboxVerificationToken: raw.checkout.sandboxVerificationToken,
		},
		planTerms: {
			configId: raw.planTerms.configId,
			configVersion: raw.planTerms.configVersion,
			durationMonths: raw.planTerms.durationMonths,
			durationDays: raw.planTerms.durationDays,
			autoRenewal: false,
			isIllustrative: raw.planTerms.isIllustrative === true,
			refundCutoffCompletedProInterviews:
				raw.planTerms.refundCutoffCompletedProInterviews,
			refundPolicyDisclosure: raw.planTerms.refundPolicyDisclosure ?? "",
		},
	};
}

export function mapBackendPaymentSettlementResult(
	raw: BackendPaymentSettlementResult,
): PaymentSettlementResult {
	const payment = mapBackendPaymentRecord(raw.payment);
	if (!payment) {
		throw new Error("Missing payment record in settlement response.");
	}
	const mappedBatch = raw.batchPlacement
		? mapBackendBatchSummary(raw.batchPlacement.batch, payment.careerTrack)
		: null;

	return {
		payment,
		alreadySettled: raw.alreadySettled === true,
		outcome: raw.outcome,
		passActivated: raw.passActivated === true,
		riskReviewRequestId: raw.riskReviewRequestId ?? null,
		enrollment: raw.enrollment
			? {
					id: raw.enrollment.id,
					accessTier: raw.enrollment.accessTier,
					status: raw.enrollment.status,
					passStartedAt: raw.enrollment.passStartedAt ?? null,
					passExpiresAt: raw.enrollment.passExpiresAt ?? null,
					batchId: raw.enrollment.batchId ?? null,
					mockInterviewUnlocked: raw.enrollment.mockInterviewUnlocked === true,
					verifiedJobsUnlocked: raw.enrollment.verifiedJobsUnlocked === true,
				}
			: null,
		batchPlacement:
			raw.batchPlacement && mappedBatch
				? {
						batch: mappedBatch,
						autoCreatedBatch: raw.batchPlacement.autoCreatedBatch === true,
						alreadyPlaced: raw.batchPlacement.alreadyPlaced === true,
					}
				: null,
	};
}

export function mapBackendPaymentDetail(
	raw: BackendPaymentDetailResult,
): PaymentDetailPayload {
	const payment = mapBackendPaymentRecord(raw.payment);
	if (!payment) {
		throw new Error("Missing payment record in payment detail response.");
	}
	return {
		payment,
		refundEligibility: raw.refundEligibility ?? null,
	};
}

export function mapBackendRefundRequestResult(
	raw: BackendRefundRequestResult,
): RefundRequestPayload {
	const payment = mapBackendPaymentRecord(raw.payment);
	if (!payment) {
		throw new Error("Missing payment record in refund request response.");
	}
	return {
		payment,
		refundEligibility: raw.refundEligibility,
	};
}

export function mapBackendSubscriptionStatus(
	raw: BackendEnrollmentSubscriptionStatus,
): EnrollmentSubscriptionStatus {
	const batch = mapBackendBatchSummary(raw.batch, raw.careerTrack);

	return {
		enrollmentId: raw.enrollmentId,
		careerTrack: raw.careerTrack
			? {
					slug: raw.careerTrack.slug,
					name: raw.careerTrack.name,
					category: raw.careerTrack.category ?? "Technology",
				}
			: null,
		batch,
		accessTier: raw.accessTier,
		enrollmentStatus: raw.enrollmentStatus,
		subscriptionState: raw.subscriptionState,
		hasActivePaidPass: raw.hasActivePaidPass,
		isPassExpired: raw.isPassExpired,
		passStartedAt: raw.passStartedAt ?? null,
		passExpiresAt: raw.passExpiresAt ?? null,
		daysRemaining: raw.daysRemaining ?? 0,
		autoRenewal: false,
		canPurchaseNewPass: raw.canPurchaseNewPass,
		canRepurchasePass: raw.canRepurchasePass,
		pendingPayment: mapBackendPaymentRecord(raw.pendingPayment),
		professionalInterviewUsage: raw.professionalInterviewUsage,
		scorePreservation: raw.scorePreservation,
		preservedOnExpiry: raw.preservedOnExpiry,
		activePlanOffer: {
			...raw.activePlanOffer,
			benefits: Array.isArray(raw.activePlanOffer.benefits)
				? raw.activePlanOffer.benefits
				: [],
		},
		refundEligibility: raw.refundEligibility,
		latestPassPayment: mapBackendPaymentRecord(raw.latestPassPayment),
		latestCompletedPayment: mapBackendPaymentRecord(raw.latestCompletedPayment),
		serviceConditions: Array.isArray(raw.serviceConditions)
			? raw.serviceConditions
			: [],
		refundPolicyDisclosure: raw.refundPolicyDisclosure ?? "",
	};
}

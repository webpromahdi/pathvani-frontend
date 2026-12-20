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
	| "cancelled";

export type PaymentFlowState =
	| "idle"
	| "initiating"
	| "processing"
	| "verifying"
	| "pending"
	| "successful"
	| "failed"
	| "cancelled";

export type MockCheckoutOutcome =
	| "completed"
	| "pending"
	| "failed"
	| "cancelled"
	| "network_timeout";

export type SubscriptionDevViewHint =
	| "payment_processing"
	| "verified_payment_success";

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

export interface PassPlanDisclosure {
	configId: string;
	configVersion: number;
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
	idempotencyKey?: string;
	acknowledgedTermsAt?: string;
	sandboxVerificationToken?: string;
	planSnapshot: PassPlanSnapshot | null;
	batchPlacement: BatchPlacementMetadata | null;
	refundRequest: RefundRequestMetadata | null;
	failureReason: string | null;
	cancelledByUser?: boolean;
	careerTrack: {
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

/** Platform-managed Batch record. Never exposes other learners' private details or rankings. */
export interface BatchRecord {
	id: string;
	careerTrackSlug: string;
	careerTrackName: string;
	code: string;
	name: string;
	status: BatchStatus;
	capacity: number;
	/** Count of seeded members excluding dynamic mock learners tracked via memberEnrollmentIds. */
	baseMemberCount: number;
	memberEnrollmentIds: string[];
	startDate: string;
	endDate: string | null;
	createdAt: string;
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
		refundCutoffCompletedProInterviews: number;
	};
	refundEligibility: RefundEligibilityEvaluation;
	latestPassPayment: SanitizedPaymentRecord | null;
	latestCompletedPayment: SanitizedPaymentRecord | null;
	serviceConditions: string[];
	refundPolicyDisclosure: string;
	/** Mock/dev-only view override set exclusively from /dev/scenarios. */
	devViewHint?: SubscriptionDevViewHint | null;
}

export interface InitiatePassCheckoutInput {
	enrollmentId: string;
	acknowledgedTerms: true;
	idempotencyKey?: string;
}

export interface CheckoutInitiationResult {
	payment: SanitizedPaymentRecord;
	checkout: {
		gatewayDriver: PaymentGatewayDriver;
		paymentGateway: PaymentGatewayName;
		environment: "sandbox" | "live";
		gatewaySessionKey: string;
		gatewayUrl: string;
		providerRef: string;
		amountPoisha: number;
		amountBdt: string;
		currency: "BDT";
		reusedExistingPending: boolean;
		verificationToken: string;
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

export interface GatewayHandoffResult {
	paymentId: string;
	providerRef: string;
	gatewaySessionKey: string;
	outcome: PaymentVerificationOutcome;
	validationToken: string;
	paymentChannel: string | null;
	failureReason: string | null;
}

export interface VerifyPaymentInput {
	providerRef?: string;
	validationToken?: string;
	sandboxToken?: string;
	outcome?: PaymentVerificationOutcome;
	paymentChannel?: string | null;
}

export interface PaymentSettlementResult {
	payment: SanitizedPaymentRecord;
	alreadySettled: boolean;
	outcome: PaymentVerificationOutcome;
	passActivated: boolean;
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

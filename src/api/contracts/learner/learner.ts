import {
	type CareerTrackAssessmentArea,
	type CareerTrackIcon,
	type CareerTrackSummary,
	normalizeAssessmentAreaIcon,
	normalizeCareerTrackIcon,
} from "@/api/contracts/career-track";
import type {
	DiagnosticLifecycleStatus,
	DiagnosticStatusSummary,
	FreeDiagnosticEntitlement,
} from "@/api/contracts/learner/diagnostic";
import {
	type AccessTier,
	type BackendIntakeProfile,
	type Enrollment,
	type EnrollmentStatus,
	mapBackendEnrollment,
} from "@/api/contracts/learner/enrollment";
import type {
	PlannedTaskType,
	PreparationScoringSummary,
	SprintWeekResponse,
	SprintWeekSummaryMetrics,
	StreakComputationResult,
} from "@/api/contracts/learner/sprint";
import type {
	BatchStatus,
	EnrollmentSubscriptionStatus,
	LearnerBatchView,
	SanitizedPaymentRecord,
} from "@/api/contracts/learner/subscription";

export interface LearnerPersonalInfo {
	phone?: string;
	city?: string;
}

export interface Learner {
	id: string;
	fullName: string;
	email: string;
	emailVerified: boolean;
	provider: "password" | "google";
	personal: LearnerPersonalInfo;
}

export type LearnerStage =
	| "select_track"
	| "profile"
	| "cv"
	| "diagnostic_ready"
	| "diagnostic_in_progress"
	| "diagnostic_processing"
	| "diagnostic_failed"
	| "diagnosed"
	| "paid_new"
	| "paid_active"
	| "paid_expired";

export interface SprintTaskPreview {
	id: string;
	title: string;
	kind: PlannedTaskType;
	skill: string;
	estimatedMinutes: number;
	referenceId?: string;
	completed: boolean;
	availableInCurrentPhase: boolean;
}

export interface UpcomingActivityPreview {
	id: string;
	title: string;
	detail: string;
	when: string;
}

/** Paid-learner progress evidence derived from Sprint, Activity, and Scoring services. */
export interface LearnerProgress {
	sprintWeek: number;
	xp: number;
	currentStreakDays: number;
	longestStreakDays: number;
	activeDaysCount: number;
	preMentorScore: { value: number; max: 60; evidence: string } | null;
	/** Final Readiness Score stays null until required professional assessments are completed. */
	readinessScore: number | null;
	weeklyMetrics: SprintWeekSummaryMetrics | null;
	streak: StreakComputationResult | null;
	scoringSummary: PreparationScoringSummary | null;
	todayStatusLabel: string | null;
	todaysSprint: SprintTaskPreview[];
	upcoming: UpcomingActivityPreview[];
	nextMilestone?: {
		label: string;
		detail: string;
		href: string;
	} | null;
	dueReviewsCount?: number;
	requiredCheckpointsPassed?: number;
	requiredCheckpointsTotal?: number;
	mockInterviewUnlocked?: boolean;
}

export interface OverviewOnboardingSummary {
	careerTrackSelectedAt: string | null;
	profileCompletedAt: string | null;
	cvUploadedAt: string | null;
	profileComplete: boolean;
	cvUploaded: boolean;
	cvExpired: boolean;
	onboardingCompleted: boolean;
}

export interface OverviewExpectedOutcomeItem {
	id: "skill-gap-report" | "initial-skill-map" | "topics-to-practice";
	label: string;
}

export interface DiagnosticSummaryDto {
	reportAvailable: boolean;
	reportId: string | null;
	answeredCount: number;
	totalQuestions: number;
	canRetryAnalysis: boolean;
	strongestSkill: {
		areaId: string;
		title: string;
		estimate: number | null;
	} | null;
	skillMapCoverage: {
		assessedAreasCount: number;
		totalAreasCount: number;
		roleSubject: string;
	};
	topPriorities: Array<{
		rank: number;
		title: string;
		skillNodeId: string;
		areaId: string;
	}>;
	summaryLines: {
		report: string;
		skillMap: string;
		priorities: string;
	};
}

export interface LearnerEntitlementsDto {
	freeDiagnosticRemaining: number;
	hasActiveDiagnosticReport: boolean;
}

export type CareerTrackSubscriptionState =
	| "free"
	| "pending_payment"
	| "risk_hold"
	| "active_paid_pass"
	| "expired_paid_pass";

export interface CareerTrackPendingPaymentSummaryDto {
	id: string;
	providerRef: string;
	amountPoisha: number;
	currency: string;
	status: "pending";
	riskReviewRequired: boolean;
	gatewayUrl: string | null;
	createdAt: string;
}

export interface CareerTrackSubscriptionSummaryDto {
	enrollmentId: string;
	subscriptionState: CareerTrackSubscriptionState;
	accessTier: AccessTier;
	status: EnrollmentStatus;
	hasActivePaidPass: boolean;
	isPassExpired: boolean;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	daysRemaining: number;
	canPurchaseNewPass: boolean;
	canRepurchasePass: boolean;
	pendingPayment: CareerTrackPendingPaymentSummaryDto | null;
}

export interface CareerTrackSprintSummaryDto {
	setupCompleted: boolean;
	hasGeneratedSprint: boolean;
	currentWeekNumber: number | null;
	activePause: {
		id: string;
		reasonType: string;
		startDate: string;
		endDate: string;
		resumeDate: string;
		lifecycleState: string;
	} | null;
}

export type NextPreparationActionState =
	| "free_learner"
	| "pending_payment"
	| "active_subscription_setup_sprint"
	| "active_subscription_open_sprint"
	| "expired_subscription"
	| "diagnostic_failed_retry";

export interface NextPreparationActionDto {
	state: NextPreparationActionState;
	heading: string;
	description: string;
	ctaLabel: string;
	ctaHref: string;
	helperNote: string | null;
}

export type RecommendedActionType =
	| "complete_onboarding"
	| "start_skill_test"
	| "resume_skill_test"
	| "view_analysis_status"
	| "retry_analysis"
	| "view_results"
	| "free_quota_used";

export interface RecommendedActionView {
	actionType: RecommendedActionType;
	statusLabel: string;
	ctaLabel: string;
	enabled: boolean;
}

export interface OverviewCareerTrackSummary {
	id: string;
	slug: string;
	name: string;
	title: string;
	category: string;
	icon: CareerTrackIcon;
	level: string;
	assessmentHeadline: string;
	activePackVersion: string | null;
}

export interface CareerTrackOverview {
	enrollmentId: string;
	stage: LearnerStage;
	careerTrack: OverviewCareerTrackSummary;
	onboarding: OverviewOnboardingSummary;
	assessmentCoverage: CareerTrackAssessmentArea[];
	expectedOutcomes: OverviewExpectedOutcomeItem[];
	diagnostic: DiagnosticStatusSummary;
	diagnosticSummary: DiagnosticSummaryDto | null;
	entitlement: FreeDiagnosticEntitlement;
	entitlements: LearnerEntitlementsDto;
	subscription: CareerTrackSubscriptionSummaryDto;
	batch: LearnerBatchView | null;
	sprintSummary: CareerTrackSprintSummaryDto;
	nextPreparationAction: NextPreparationActionDto | null;
	recommendedAction: RecommendedActionView;
}

export interface LearnerJourney {
	learner: Learner;
	enrollmentId?: string | null;
	stage: LearnerStage;
	enrollment: Enrollment | null;
	careerTrack: CareerTrackSummary | null;
	onboarding?: OverviewOnboardingSummary;
	diagnostic: DiagnosticStatusSummary;
	diagnosticSummary?: DiagnosticSummaryDto | null;
	entitlement?: FreeDiagnosticEntitlement;
	entitlements?: LearnerEntitlementsDto;
	subscription: EnrollmentSubscriptionStatus | null;
	subscriptionSummary?: CareerTrackSubscriptionSummaryDto | null;
	batch: LearnerBatchView | null;
	sprintSummary?: CareerTrackSprintSummaryDto | null;
	nextPreparationAction?: NextPreparationActionDto | null;
	recommendedAction?: RecommendedActionView;
	hasGeneratedSprint: boolean;
	progress: LearnerProgress | null;
}

export type LearnerScenario =
	| "new"
	| "onboarding"
	| "assessing"
	| "diagnosed_free"
	| "subscription_checkout"
	| "payment_processing"
	| "payment_pending"
	| "payment_pending_resolved"
	| "payment_failed"
	| "payment_cancelled"
	| "payment_verified_success"
	| "paid_new"
	| "paid"
	| "paid_pauses"
	| "paid_expired"
	| "sprint_generating"
	| "sprint_generation_failed"
	| "sprint_active_demo"
	| "sprint_partial"
	| "sprint_rest_day"
	| "sprint_all_done_today"
	| "sprint_week_completed"
	| "sprint_next_week_updated"
	| "sprint_pause_pending"
	| "sprint_pause_active_exam"
	| "sprint_pause_resumed"
	| "quest_in_progress"
	| "quest_draft"
	| "quest_assisted"
	| "quest_independent"
	| "quest_retry"
	| "checkpoint_failed"
	| "checkpoint_passed"
	| "daily_quest_done"
	| "review_due"
	| "mock_eligible"
	| "readiness_finalized";

/* -------------------------------------------------------------------------- */
/* Backend REST DTOs & mappers (Groups 05 & 15)                               */
/* -------------------------------------------------------------------------- */

export interface BackendOverviewCareerTrackSummary {
	id: string;
	slug: string;
	name: string;
	title: string;
	category: string;
	icon: string;
	level: string;
	assessmentHeadline: string;
	activePackVersion: string | null;
}

export interface BackendDiagnosticSnapshot {
	status: DiagnosticLifecycleStatus;
	analysisStatus: "processing" | "completed" | "failed" | null;
	analysisStage: string | null;
	attemptId: string | null;
	answeredCount: number;
	flaggedCount: number;
	totalQuestions: number;
	startedAt: string | null;
	submittedAt: string | null;
	retryEligible: boolean;
}

export interface BackendCareerTrackBatchSummary {
	id: string;
	code: string;
	name: string;
	careerTrackId: string;
	careerTrackSlug: string;
	careerTrackName: string;
	status: BatchStatus;
	capacity: number;
	enrolledCount: number;
	remainingCapacity: number;
	startDate: string;
	endDate: string | null;
	joinedAt: string | null;
	squadRoomAvailable?: boolean;
}

export interface BackendCareerTrackOverviewResponse {
	enrollmentId: string;
	stage: LearnerStage;
	careerTrack: BackendOverviewCareerTrackSummary;
	onboarding: OverviewOnboardingSummary;
	assessmentCoverage: Array<{
		id: string;
		skillNodeId: string | null;
		title: string;
		description: string;
		icon: string;
	}>;
	expectedOutcomes: OverviewExpectedOutcomeItem[];
	diagnostic: BackendDiagnosticSnapshot;
	diagnosticSummary: DiagnosticSummaryDto | null;
	entitlement: FreeDiagnosticEntitlement;
	entitlements: LearnerEntitlementsDto;
	subscription: CareerTrackSubscriptionSummaryDto;
	batch: BackendCareerTrackBatchSummary | null;
	sprintSummary: CareerTrackSprintSummaryDto;
	nextPreparationAction: NextPreparationActionDto | null;
	recommendedAction: RecommendedActionView;
}

export interface BackendJourneyEnrollmentSummary {
	id: string;
	careerTrackId: string;
	careerTrackSlug: string;
	batchId: string | null;
	batchJoinedAt: string | null;
	sprintSetupCompletedAt: string | null;
	accessTier: AccessTier;
	status: EnrollmentStatus;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	intakeProfile: BackendIntakeProfile;
	intakeDraft: Partial<BackendIntakeProfile> | null;
	onboardingState: {
		careerTrackSelectedAt: string | null;
		profileCompletedAt: string | null;
		cvUploadedAt: string | null;
	};
	cv: {
		fileName: string;
		fileSize: number | null;
		mimeType: string | null;
		uploadedAt: string;
		expiresAt: string;
		accessMode: "authenticated" | "sandbox" | "public_legacy" | null;
		isExpired: boolean;
	} | null;
	accessState?: {
		accessTier: AccessTier;
		hasActivePaidPass: boolean;
		isPassExpired: boolean;
		passStartedAt: string | null;
		passExpiresAt: string | null;
		mockInterviewUnlocked: boolean;
		verifiedJobsUnlocked: boolean;
		verifiedJobsEverUnlocked: boolean;
	};
	createdAt: string;
	updatedAt: string;
}

export interface BackendLearnerJourneyResponse {
	learner: {
		id: string;
		fullName: string;
		email: string | null;
		emailVerified: boolean;
		authProvider: "credential" | "google";
		personal: {
			phone: string | null;
			city: string | null;
		};
	};
	enrollmentId: string | null;
	stage: LearnerStage;
	enrollment: BackendJourneyEnrollmentSummary | null;
	careerTrack: BackendOverviewCareerTrackSummary | null;
	onboarding: OverviewOnboardingSummary;
	diagnostic: BackendDiagnosticSnapshot;
	diagnosticSummary: DiagnosticSummaryDto | null;
	entitlement: FreeDiagnosticEntitlement;
	entitlements: LearnerEntitlementsDto;
	subscription: CareerTrackSubscriptionSummaryDto | null;
	batch: BackendCareerTrackBatchSummary | null;
	sprintSummary: CareerTrackSprintSummaryDto | null;
	nextPreparationAction: NextPreparationActionDto | null;
	recommendedAction: RecommendedActionView;
}

export function mapBackendDiagnosticSnapshot(
	raw: BackendDiagnosticSnapshot,
): DiagnosticStatusSummary {
	const legacyStatus =
		raw.status === "not_started"
			? "not_started"
			: raw.status === "in_progress"
				? "draft"
				: "submitted";

	return {
		status: legacyStatus,
		lifecycleStatus: raw.status,
		analysisStatus: raw.analysisStatus ?? "not_started",
		analysisStage: raw.analysisStage ?? null,
		attemptId: raw.attemptId ?? null,
		answeredCount: raw.answeredCount ?? 0,
		flaggedCount: raw.flaggedCount ?? 0,
		totalQuestions: raw.totalQuestions ?? 0,
		startedAt: raw.startedAt ?? null,
		submittedAt: raw.submittedAt ?? null,
		retryEligible: Boolean(raw.retryEligible),
	};
}

function mapBackendBatchSummary(
	raw: BackendCareerTrackBatchSummary | null | undefined,
): LearnerBatchView | null {
	if (!raw) return null;
	return {
		id: raw.id,
		code: raw.code,
		name: raw.name,
		careerTrackSlug: raw.careerTrackSlug,
		careerTrackName: raw.careerTrackName,
		status: raw.status,
		capacity: raw.capacity,
		enrolledCount: raw.enrolledCount,
		remainingCapacity: raw.remainingCapacity,
		startDate: raw.startDate,
		endDate: raw.endDate,
		joinedAt: raw.joinedAt,
		cycleDurationDays: 90,
	};
}

function mapPendingSummaryToSanitizedPayment(
	pending: CareerTrackPendingPaymentSummaryDto | null,
	enrollmentId: string,
	userId: string,
	track: BackendOverviewCareerTrackSummary | null,
): SanitizedPaymentRecord | null {
	if (!pending) return null;
	return {
		id: pending.id,
		userId,
		enrollmentId,
		paymentType: "pass_purchase",
		provider: "sslcommerz",
		paymentGateway: "SSLCommerz",
		paymentMethod: null,
		providerRef: pending.providerRef,
		amountPoisha: pending.amountPoisha,
		amountBdt: (pending.amountPoisha / 100).toFixed(2),
		currency: "BDT",
		status: "pending",
		settledAt: null,
		activatedAt: null,
		expiresAt: null,
		createdAt: pending.createdAt,
		updatedAt: pending.createdAt,
		gatewayDriver: "sslcommerz",
		gatewayUrl: pending.gatewayUrl,
		riskReviewRequired: pending.riskReviewRequired,
		planSnapshot: null,
		batchPlacement: null,
		refundRequest: null,
		failureReason: null,
		careerTrack: track
			? {
					slug: track.slug,
					name: track.title || track.name,
					category: track.category,
				}
			: null,
	};
}

function mapSubscriptionSummaryToCompatStatus(
	summary: CareerTrackSubscriptionSummaryDto | null,
	batch: LearnerBatchView | null,
	track: BackendOverviewCareerTrackSummary | null,
	userId: string,
	enrollment: Enrollment | null,
): EnrollmentSubscriptionStatus | null {
	if (!summary) return null;
	const subscriptionState = summary.hasActivePaidPass
		? "active_paid_pass"
		: summary.isPassExpired
			? "expired_paid_pass"
			: "free";

	return {
		enrollmentId: summary.enrollmentId,
		careerTrack: track
			? {
					slug: track.slug,
					name: track.title || track.name,
					category: track.category,
				}
			: null,
		batch,
		accessTier: summary.accessTier,
		enrollmentStatus: summary.status,
		subscriptionState,
		hasActivePaidPass: summary.hasActivePaidPass,
		isPassExpired: summary.isPassExpired,
		passStartedAt: summary.passStartedAt,
		passExpiresAt: summary.passExpiresAt,
		daysRemaining: summary.daysRemaining,
		autoRenewal: false,
		canPurchaseNewPass: summary.canPurchaseNewPass,
		canRepurchasePass: summary.canRepurchasePass,
		pendingPayment: mapPendingSummaryToSanitizedPayment(
			summary.pendingPayment,
			summary.enrollmentId,
			userId,
			track,
		),
		professionalInterviewUsage: {
			completedInCurrentPass: 0,
			maxAllowedInPass: 13,
			remainingInPass: 13,
			maxPerWeek: 1,
			interviewDurationMinutes: 10,
			unusedWeeksCarryForward: false,
		},
		scorePreservation: {
			scoreDecaySuspended: summary.isPassExpired,
			scoreHistoryPreserved: true,
			achievementsPreserved: true,
			achievementsCount: enrollment?.achievementsCount ?? 0,
			activeReadinessPassportsCount:
				enrollment?.activeReadinessPassportsCount ?? 0,
			readinessPassportRetained: true,
			verifiedJobsUnlocked: Boolean(enrollment?.verifiedJobsUnlocked),
			verifiedJobsEverUnlocked: Boolean(enrollment?.verifiedJobsEverUnlocked),
			verifiedJobsRequiresActivePass: false,
			mockInterviewUnlocked: Boolean(enrollment?.mockInterviewUnlocked),
			currentPreMentorScore: enrollment?.preMentorScore ?? 0,
			currentMentorScore: enrollment?.mentorScore ?? null,
			currentReadinessScore: enrollment?.readinessScore ?? 0,
		},
		activePlanOffer: {
			configId: "",
			configVersion: 1,
			planName: "3-Month Pass",
			durationMonths: 3,
			durationDays: 90,
			pricePoisha: 0,
			priceBdt: "0.00",
			currency: "BDT",
			paymentGateway: "SSLCommerz",
			isIllustrative: false,
			isTestMode: false,
			benefits: [],
			refundCutoffCompletedProInterviews: 3,
		},
		refundEligibility: {
			paymentId: null,
			eligible: false,
			canRequestServiceFailureReview: false,
			completedProInterviewsInPass: 0,
			refundCutoffCompletedProInterviews: 3,
			reason: "",
			existingRefundRequestStatus: null,
		},
		latestPassPayment: null,
		latestCompletedPayment: null,
		serviceConditions: [],
		refundPolicyDisclosure: "",
	};
}

export function mapBackendCareerTrackOverview(
	raw: BackendCareerTrackOverviewResponse,
): CareerTrackOverview {
	return {
		enrollmentId: raw.enrollmentId,
		stage: raw.stage,
		careerTrack: {
			id: raw.careerTrack.id,
			slug: raw.careerTrack.slug,
			name: raw.careerTrack.name,
			title: raw.careerTrack.title || raw.careerTrack.name,
			category: raw.careerTrack.category,
			icon: normalizeCareerTrackIcon(raw.careerTrack.icon),
			level: raw.careerTrack.level,
			assessmentHeadline: raw.careerTrack.assessmentHeadline,
			activePackVersion: raw.careerTrack.activePackVersion,
		},
		onboarding: raw.onboarding,
		assessmentCoverage: (raw.assessmentCoverage ?? []).map((area) => ({
			id: area.id,
			skillNodeId: area.skillNodeId,
			title: area.title,
			description: area.description,
			icon: normalizeAssessmentAreaIcon(area.icon),
		})),
		expectedOutcomes: raw.expectedOutcomes ?? [],
		diagnostic: mapBackendDiagnosticSnapshot(raw.diagnostic),
		diagnosticSummary: raw.diagnosticSummary ?? null,
		entitlement: raw.entitlement,
		entitlements: raw.entitlements,
		subscription: raw.subscription,
		batch: mapBackendBatchSummary(raw.batch),
		sprintSummary: raw.sprintSummary,
		nextPreparationAction: raw.nextPreparationAction ?? null,
		recommendedAction: raw.recommendedAction,
	};
}

export function mapBackendLearnerJourney(
	raw: BackendLearnerJourneyResponse,
): LearnerJourney {
	const mappedTrack: CareerTrackSummary | null = raw.careerTrack
		? {
				id: raw.careerTrack.id,
				slug: raw.careerTrack.slug,
				title: raw.careerTrack.title || raw.careerTrack.name,
				category: raw.careerTrack.category,
				icon: normalizeCareerTrackIcon(raw.careerTrack.icon),
				level: raw.careerTrack.level,
				shortDescription: raw.careerTrack.assessmentHeadline,
				skills: Array.isArray(raw.enrollment?.intakeProfile?.technicalSkills)
					? raw.enrollment.intakeProfile.technicalSkills
					: [],
			}
		: null;

	const mappedEnrollment: Enrollment | null = raw.enrollment
		? (() => {
				const base = mapBackendEnrollment({
					id: raw.enrollment.id,
					userId: raw.learner.id,
					careerTrackId: raw.enrollment.careerTrackId,
					batchId: raw.enrollment.batchId,
					batchJoinedAt: raw.enrollment.batchJoinedAt,
					accessTier: raw.enrollment.accessTier,
					passStartedAt: raw.enrollment.passStartedAt,
					passExpiresAt: raw.enrollment.passExpiresAt,
					sprintSetupCompletedAt: raw.enrollment.sprintSetupCompletedAt,
					status: raw.enrollment.status,
					intakeProfile: raw.enrollment.intakeProfile,
					intakeDraft: raw.enrollment.intakeDraft,
					onboardingState: raw.enrollment.onboardingState,
					profileCompleted: raw.onboarding.profileComplete,
					mockInterviewUnlocked:
						raw.enrollment.accessState?.mockInterviewUnlocked,
					verifiedJobsUnlocked:
						raw.enrollment.accessState?.verifiedJobsUnlocked,
					verifiedJobsEverUnlocked:
						raw.enrollment.accessState?.verifiedJobsEverUnlocked,
					cvAsset: raw.enrollment.cv
						? {
								fileName: raw.enrollment.cv.fileName,
								fileSize: raw.enrollment.cv.fileSize ?? undefined,
								mimeType: raw.enrollment.cv.mimeType ?? undefined,
								accessMode: raw.enrollment.cv.accessMode ?? undefined,
								uploadedAt: raw.enrollment.cv.uploadedAt,
								expiresAt: raw.enrollment.cv.expiresAt,
							}
						: null,
					careerTrack: raw.careerTrack
						? {
								id: raw.careerTrack.id,
								name: raw.careerTrack.name,
								title: raw.careerTrack.title,
								slug: raw.careerTrack.slug,
								category: raw.careerTrack.category,
								icon: raw.careerTrack.icon,
								level: raw.careerTrack.level,
								isActive: true,
							}
						: null,
					createdAt: raw.enrollment.createdAt,
					updatedAt: raw.enrollment.updatedAt,
				});
				if (base.cv && raw.enrollment.cv) {
					base.cv.isExpired = raw.enrollment.cv.isExpired;
				}
				return base;
			})()
		: null;

	const batch = mapBackendBatchSummary(raw.batch);
	const subscription = mapSubscriptionSummaryToCompatStatus(
		raw.subscription,
		batch,
		raw.careerTrack,
		raw.learner.id,
		mappedEnrollment,
	);

	return {
		learner: {
			id: raw.learner.id,
			fullName: raw.learner.fullName,
			email: raw.learner.email ?? "",
			emailVerified: raw.learner.emailVerified,
			provider: raw.learner.authProvider === "google" ? "google" : "password",
			personal: {
				phone: raw.learner.personal?.phone ?? undefined,
				city: raw.learner.personal?.city ?? undefined,
			},
		},
		enrollmentId: raw.enrollmentId ?? mappedEnrollment?.id ?? null,
		stage: raw.stage,
		enrollment: mappedEnrollment,
		careerTrack: mappedTrack,
		onboarding: raw.onboarding,
		diagnostic: mapBackendDiagnosticSnapshot(raw.diagnostic),
		diagnosticSummary: raw.diagnosticSummary ?? null,
		entitlement: raw.entitlement,
		entitlements: raw.entitlements,
		subscription,
		subscriptionSummary: raw.subscription ?? null,
		batch,
		sprintSummary: raw.sprintSummary ?? null,
		nextPreparationAction: raw.nextPreparationAction ?? null,
		recommendedAction: raw.recommendedAction,
		hasGeneratedSprint: Boolean(
			raw.sprintSummary?.hasGeneratedSprint ||
				raw.sprintSummary?.setupCompleted,
		),
		progress: null,
	};
}

/**
 * Hydrates `PaidLearnerOverview`'s `LearnerProgress` view from a live/mock
 * `SprintWeekResponse` and enrollment metrics when `GET /api/v1/learner/journey`
 * omits mock-only `progress`.
 */
export function buildLearnerProgressFromSprint(params: {
	sprint?: SprintWeekResponse | null;
	enrollment: Enrollment | null;
	sprintSummary?: CareerTrackSprintSummaryDto | null;
}): LearnerProgress {
	const { sprint, enrollment, sprintSummary } = params;
	const todayDay = sprint?.days?.find(
		(day) => day.calendarDate === sprint.todayDate,
	);
	const todayStatusLabel =
		todayDay?.dayType === "rest"
			? "Rest day"
			: todayDay?.dayType === "exam_pause"
				? "Exam pause"
				: todayDay?.dayType === "holiday_pause"
					? "Holiday pause"
					: todayDay?.dayType === "extended_pause"
						? "Extended pause"
						: null;

	const todaysSprint: SprintTaskPreview[] = (todayDay?.plannedTasks ?? []).map(
		(task) => ({
			id: task.id,
			title: task.title,
			kind: task.taskType,
			skill: task.skillName,
			estimatedMinutes: task.estimatedMinutes,
			referenceId: task.referenceId,
			completed: task.completed,
			availableInCurrentPhase: task.availableInCurrentPhase,
		}),
	);

	const upcoming: UpcomingActivityPreview[] = (sprint?.days ?? [])
		.filter((day) => day.calendarDate > (sprint?.todayDate ?? ""))
		.flatMap((day) =>
			day.plannedTasks.slice(0, 1).map((task) => ({
				id: `${day.calendarDate}-${task.id}`,
				title: task.title,
				detail: `${task.skillName} · ~${task.estimatedMinutes} min`,
				when: day.dayName,
			})),
		)
		.slice(0, 3);

	const scoring = sprint?.scoringSummary ?? null;
	const preMentorValue =
		scoring?.preMentorScore?.value ?? enrollment?.preMentorScore;

	return {
		sprintWeek:
			sprint?.week?.sprintWeekNumber ?? sprintSummary?.currentWeekNumber ?? 1,
		xp: scoring?.xpTotal ?? enrollment?.xpTotal ?? 0,
		currentStreakDays:
			sprint?.streak?.currentStreak ?? enrollment?.currentStreak ?? 0,
		longestStreakDays:
			sprint?.streak?.longestStreak ?? enrollment?.longestStreak ?? 0,
		activeDaysCount: sprint?.metrics?.activeDaysCount ?? 0,
		preMentorScore:
			scoring?.preMentorScore ??
			(preMentorValue !== undefined && preMentorValue > 0
				? {
						value: preMentorValue,
						max: 60,
						evidence: "Derived from independent preparation progress.",
					}
				: null),
		readinessScore:
			scoring?.readinessScore ??
			(enrollment?.mentorScore !== null &&
			enrollment?.mentorScore !== undefined &&
			enrollment?.readinessScore !== undefined
				? enrollment.readinessScore
				: null),
		weeklyMetrics: sprint?.metrics ?? null,
		streak: sprint?.streak ?? null,
		scoringSummary: scoring,
		todayStatusLabel,
		todaysSprint,
		upcoming,
		mockInterviewUnlocked:
			sprint?.accessState?.mockInterviewUnlocked ??
			enrollment?.mockInterviewUnlocked ??
			false,
	};
}

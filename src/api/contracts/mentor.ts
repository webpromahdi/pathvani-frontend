import type { LiveKitJoinInfo } from "@/api/contracts/learner/interview";

// ============================================================================
// Shared Enums & Value Types
// ============================================================================

export type MentorCalibrationStatus =
	| "calibrated"
	| "expired"
	| "recalibration_required"
	| "uncalibrated";

export type MentorInterviewStatus =
	| "slot_open"
	| "requested"
	| "scheduled"
	| "in_progress"
	| "completed"
	| "cancelled"
	| "no_show_candidate"
	| "no_show_interviewer"
	| "tech_failure_redo";

export type MentorInterviewScope =
	| "upcoming"
	| "pending_scorecard"
	| "history"
	| "all";

export type MentorSlotStatus = "open" | "booked" | "cancelled";

export type InterviewReleaseStage =
	| "in_hold_period"
	| "ready_for_release"
	| "payout_pending"
	| "paid";

export type MentorPaymentStatus =
	| "pending"
	| "completed"
	| "failed"
	| "refunded"
	| "cancelled"
	| "under_review";

export type MentorScoringLevelInt = 1 | 2 | 3 | 4;

export type MentorIssueCategory = "technical" | "conduct" | "question";

export type ReviewRequestStatus =
	| "open"
	| "in_review"
	| "resolved"
	| "rejected";

export type CalibrationAssessmentStatus =
	| "assigned"
	| "submitted"
	| "passed"
	| "recalibration_required"
	| "expired";

export type MentorPayoutProvider = "bkash" | "nagad" | "bank";

export const MENTOR_SCORING_LEVELS: readonly {
	level: MentorScoringLevelInt;
	label: string;
	normalizedScore: number;
}[] = [
	{ level: 1, label: "Insufficient", normalizedScore: 25 },
	{ level: 2, label: "Developing", normalizedScore: 55 },
	{ level: 3, label: "Proficient", normalizedScore: 80 },
	{ level: 4, label: "Advanced", normalizedScore: 100 },
] as const;

export const MENTOR_SCORING_LEVEL_LABEL: Record<MentorScoringLevelInt, string> =
	{
		1: "Insufficient",
		2: "Developing",
		3: "Proficient",
		4: "Advanced",
	};

// ============================================================================
// Screen 1: My Interviews, Action Required, Disputes & Notifications
// ============================================================================

export interface MentorDashboardSummary {
	asOfDate: string;
	kpis: {
		upcomingInterviewsCount: number;
		pendingScorecardsCount: number;
		completedInterviewsTotal: number;
		completedInterviewsThisWeek: number;
		openDisputesCount: number;
		unreadNotificationsCount: number;
		pendingEarningsBdt: string;
		totalReceivedEarningsBdt: string;
	};
	calibration: {
		status: MentorCalibrationStatus;
		isActive: boolean;
		calibrationExpiresAt: string | null;
	};
	nextScheduledInterview: {
		interviewId: string;
		status: MentorInterviewStatus;
		careerTrackId: string;
		careerTrackName: string;
		scheduledStartAt: string;
		scheduledEndAt: string;
		candidateName: string;
	} | null;
}

export interface MentorNextInterview {
	interviewId: string;
	status: MentorInterviewStatus;
	careerTrackId: string;
	careerTrackName: string;
	scheduledStartAt: string;
	scheduledEndAt: string;
	minutesUntilStart: number;
	canJoinNow: boolean;
	candidate: {
		userId: string;
		fullName: string;
		preMentorScore: number | null;
		readinessScore: number | null;
	} | null;
}

export interface MentorInterviewListItem {
	interviewId: string;
	careerTrackId: string;
	careerTrackName: string;
	status: MentorInterviewStatus;
	scheduledStartAt: string;
	scheduledEndAt: string;
	weekStartDate: string;
	candidate: {
		userId: string;
		fullName: string;
	} | null;
	scorecardStatus: "submitted" | "pending" | "not_ready";
	scorecardId: string | null;
	scorecardOverallNormalized: number | null;
}

export interface MentorActionRequiredItem {
	type:
		| "pending_scorecard"
		| "dispute_response_needed"
		| "calibration_required"
		| "calibration_expiring_soon";
	severity: "critical" | "warning" | "info";
	title: string;
	message: string;
	targetId: string | null;
}

export interface MentorActionRequiredResponse {
	totalCount: number;
	items: MentorActionRequiredItem[];
}

export interface MentorInterviewIssueReport {
	id: string;
	reporterUserId: string;
	mockInterviewId: string | null;
	category: MentorIssueCategory;
	description: string;
	status: string;
	createdAt: string;
}

export interface MentorInterviewDetail {
	interview: {
		id: string;
		careerTrack: {
			id: string;
			name: string;
			slug: string;
		};
		status: MentorInterviewStatus;
		scheduledStartAt: string;
		scheduledEndAt: string;
		startedAt: string | null;
		endedAt: string | null;
		durationSeconds: number;
		weekStartDate: string;
		focusCriteria: string[];
		candidateJoinedAt: string | null;
		interviewerJoinedAt: string | null;
		cancellationReason: string | null;
		recordingPolicy: "live_only_no_recording";
	};
	candidate: {
		userId: string;
		fullName: string;
	} | null;
	scorecards: Array<{
		id: string;
		overallNormalized: number;
		submittedAt: string;
		supersedesId: string | null;
	}>;
	issueReports: MentorInterviewIssueReport[];
}

export interface MentorCandidateSkillEntry {
	skillNodeId: string;
	skillName: string;
	isMustHave: boolean;
	status: string;
	masteryScore: number | null;
	checkpointPassed: boolean;
}

export interface MentorAssignedCandidateSummary {
	interviewId: string;
	candidate: {
		userId: string;
		fullName: string;
		headline: string | null;
		targetRole: string | null;
		careerTrackName: string;
		batchCode: string | null;
	};
	preparationSummary: {
		preMentorScore: number;
		mentorScore: number | null;
		readinessScore: number;
		completedProfessionalInterviewsCount: number;
		diagnosticOverallScore: number | null;
		focusCriteria: string[];
	};
	strengths: MentorCandidateSkillEntry[];
	skillGaps: MentorCandidateSkillEntry[];
	allSkills: MentorCandidateSkillEntry[];
}

export interface BackendScoringGuideJson {
	levels: Array<{
		level: MentorScoringLevelInt;
		label: string;
		normalizedScore: number;
		description: string;
	}>;
	criteria: Array<{
		key: string;
		name: string;
		weight: number;
		observableBehaviors: string[];
	}>;
	feedbackRequirements: string[];
}

export interface MentorInterviewScoringGuideResponse {
	interviewId: string;
	careerTrack: { id: string; name: string; slug: string };
	pack: { id: string; version: string };
	scoringGuide: BackendScoringGuideJson | null;
	mustHaveSkills: Array<{
		id: string;
		name: string;
		nodeType: string;
	}>;
}

export interface MentorReviewRequestRecord {
	id: string;
	requestType: "score_dispute" | "scorecard_correction" | string;
	targetType: string;
	targetId: string;
	submittedByUserId: string;
	status: ReviewRequestStatus;
	reason: string;
	payload: Record<string, unknown> | null;
	resolutionNote: string | null;
	resolvedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface MentorNotificationRecord {
	id: string;
	mentorUserId: string;
	severity: "critical" | "warning" | "info";
	category: string;
	title: string;
	message: string;
	targetType: string | null;
	targetId: string | null;
	isRead: boolean;
	readAt: string | null;
	createdAt: string;
}

export interface MentorNotificationsResponse {
	unreadCount: number;
	items: MentorNotificationRecord[];
}

// ============================================================================
// Screen 2: My Availability
// ============================================================================

export interface MentorCalendarSlot {
	id: string;
	careerTrackId: string;
	careerTrackName: string;
	slotStartAt: string;
	slotEndAt: string;
	startTimeDhaka: string;
	endTimeDhaka: string;
	status: MentorSlotStatus;
	bookedInterviewId: string | null;
	interviewStatus: MentorInterviewStatus | null;
	candidate: {
		userId: string;
		fullName: string;
	} | null;
}

export interface MentorWeeklyCalendarDay {
	dateDhaka: string;
	dayOfWeek: number;
	openCount: number;
	bookedCount: number;
	slots: MentorCalendarSlot[];
}

export interface MentorWeeklyCalendarResponse {
	timezone: "Asia/Dhaka";
	weekStartDate: string;
	weekEndDate: string;
	capacity: {
		weeklyCapacity: number;
		activeSlotsCount: number;
		openSlotsCount: number;
		bookedSlotsCount: number;
		cancelledSlotsCount: number;
		remainingCapacity: number;
	};
	days: MentorWeeklyCalendarDay[];
}

export interface MentorCapacityTrack {
	id: string;
	slug: string;
	name: string;
	category: string;
	isActive: boolean;
}

export interface MentorCapacityResponse {
	weekStartDate: string;
	weekEndDate: string;
	timezone: "Asia/Dhaka";
	slotDurationMinutes: number;
	weeklyCapacity: number;
	openSlotsCount: number;
	bookedSlotsCount: number;
	activeSlotsCount: number;
	completedInterviewsCount: number;
	remainingCapacity: number;
	utilizationPercent: number;
	approvedCareerTracks: MentorCapacityTrack[];
}

export interface SlotGenerationSpecInput {
	careerTrackId: string;
	weekStartDate: string;
	daysOfWeek: number[];
	startTimeDhaka: string;
	endTimeDhaka: string;
	slotDurationMinutes?: 10;
	intervalMinutes: number;
}

export interface SlotPreviewCandidate {
	dateDhaka: string;
	dayOfWeek: number;
	slotStartAt: string;
	slotEndAt: string;
	startTimeDhaka: string;
	endTimeDhaka: string;
	isValid: boolean;
	conflictReason:
		| "past_time"
		| "overlaps_existing_slot"
		| "overlaps_generated_slot"
		| "exceeds_weekly_capacity"
		| null;
}

export interface MentorSlotPreviewResponse {
	timezone: "Asia/Dhaka";
	weekStartDate: string;
	careerTrackId: string;
	weeklyCapacity: number;
	existingActiveInWeekCount: number;
	remainingCapacityBefore: number;
	totalCandidates: number;
	validCount: number;
	conflictCount: number;
	candidates: SlotPreviewCandidate[];
}

export interface MentorBulkCreateSlotsResponse {
	createdCount: number;
	skippedCount: number;
	createdSlots: Array<{
		id: string;
		slotStartAt: string;
		slotEndAt: string;
		status: MentorSlotStatus;
	}>;
}

// ============================================================================
// Screen 3: My Earnings
// ============================================================================

export interface MentorEarningsSummary {
	currency: "BDT";
	asOfDate: string;
	qualifyingCompletedInterviewsCount: number;
	totalEarnedPoisha: number;
	totalEarnedBdt: string;
	pendingCompensation: {
		inHoldPeriodPoisha: number;
		inHoldPeriodBdt: string;
		readyForReleasePoisha: number;
		readyForReleaseBdt: string;
		payoutPendingPoisha: number;
		payoutPendingBdt: string;
		totalUnsettledPoisha: number;
		totalUnsettledBdt: string;
	};
	totalReceivedPoisha: number;
	totalReceivedBdt: string;
	incentivesAndDeductions: {
		totalQualityIncentivesPoisha: number;
		totalQualityIncentivesBdt: string;
		totalDeductionsPoisha: number;
		totalDeductionsBdt: string;
	};
	policy: {
		configVersion: number;
		baseRatePerInterviewPoisha: number;
		baseRatePerInterviewBdt: string;
		qualityIncentiveBonusPoisha: number;
		qualityIncentiveBonusBdt: string;
		disputedPenaltyDeductionPoisha: number;
		disputedPenaltyDeductionBdt: string;
		minScorecardNoteLengthForBonus: number;
		stagedReleaseHoldDays: number;
	};
}

export interface MentorMonthlyEarningsBucket {
	month: string;
	completedInterviewsCount: number;
	basePoisha: number;
	qualityBonusPoisha: number;
	penaltyDeductionPoisha: number;
	netEarnedPoisha: number;
	netEarnedBdt: string;
	paidPoisha: number;
	paidBdt: string;
}

export interface MentorMonthlyEarningsResponse {
	currency: "BDT";
	months: number;
	series: MentorMonthlyEarningsBucket[];
}

export interface MentorInterviewEarningItem {
	interviewId: string;
	careerTrackId: string;
	careerTrackName: string;
	candidateName: string;
	completedAt: string;
	monthDhaka: string;
	basePoisha: number;
	qualityBonusPoisha: number;
	penaltyDeductionPoisha: number;
	netPoisha: number;
	netBdt: string;
	wasDisputedAndCorrected: boolean;
	releaseStage: InterviewReleaseStage;
	releaseEligibleDateDhaka: string;
	payoutPaymentId: string | null;
}

export interface MentorCompensationAdjustmentItem {
	interviewId: string;
	type: "quality_incentive" | "dispute_deduction";
	amountPoisha: number;
	amountBdt: string;
	reason: string;
	occurredAt: string;
	releaseStage: InterviewReleaseStage;
}

export interface MentorCompensationAdjustmentsResponse {
	currency: "BDT";
	items: MentorCompensationAdjustmentItem[];
	totals: {
		incentivesCount: number;
		deductionsCount: number;
	};
}

export interface MentorPaymentListItem {
	id: string;
	provider: string;
	providerRef: string | null;
	amountPoisha: number;
	amountBdt: string;
	currency: string;
	status: MentorPaymentStatus;
	interviewsCount: number;
	settledAt: string | null;
	createdAt: string;
}

export interface MentorPaymentDetail {
	id: string;
	provider: string;
	providerRef: string | null;
	amountPoisha: number;
	amountBdt: string;
	currency: string;
	status: MentorPaymentStatus;
	settledAt: string | null;
	createdAt: string;
	breakdown: {
		interviewsCount: number;
		baseTotalPoisha: number;
		qualityBonusTotalPoisha: number;
		penaltyDeductionTotalPoisha: number;
		compensationConfigVersion: number | null;
		note: string | null;
	};
	coveredInterviews: Array<{
		interviewId: string;
		careerTrackName: string;
		scheduledStartAt: string;
		status: MentorInterviewStatus;
	}>;
}

// ============================================================================
// Workflow 4: Professional Interview Room
// ============================================================================

export interface ProInterviewTimerState {
	maxDurationSeconds: number;
	startedAt: string | null;
	endsAt: string | null;
	elapsedSeconds: number;
	remainingSeconds: number;
	isTimerRunning: boolean;
	isExpired: boolean;
	serverTime: string;
}

export interface SafeCandidateQuestionPrompt {
	questionIndex: number;
	totalQuestions: number;
	question: string;
}

export interface MentorRoomStateResponse {
	interviewId: string;
	status: MentorInterviewStatus;
	careerTrackId: string;
	livekitRoomName: string;
	recordingPolicy: "live_only_no_recording";
	eligibleToJoin: boolean;
	joinWindowOpensAt: string;
	scheduledStartAt: string;
	scheduledEndAt: string;
	participants: {
		mentorJoined: boolean;
		mentorJoinedAt: string | null;
		candidateJoined: boolean;
		candidateJoinedAt: string | null;
	};
	timer: ProInterviewTimerState;
	reconnectionState: {
		isReconnection: boolean;
		canRecoverSession: boolean;
	};
	questionProgress: {
		hasGuide: boolean;
		currentQuestionIndex: number;
		totalQuestions: number;
		currentPrompt: SafeCandidateQuestionPrompt | null;
	};
}

export interface MentorRoomJoinResponse {
	interview: {
		id: string;
		status: MentorInterviewStatus;
		scheduledStartAt: string;
		scheduledEndAt: string;
		startedAt: string | null;
		candidateJoinedAt: string | null;
		interviewerJoinedAt: string | null;
		currentQuestionIndex: number;
	};
	recordingPolicy: "live_only_no_recording";
	timer: ProInterviewTimerState;
	livekit: LiveKitJoinInfo;
}

export interface MentorGuideQuestion {
	question: string;
	referenceAnswer: string;
	requiredElements: string[];
	commonMisconceptions: string[];
	followUps: string[];
}

export interface MentorRoomGuideResponse {
	interviewId: string;
	mentorOnly: true;
	careerTrack: { id: string; name: string };
	packId: string;
	packVersion: string;
	topicFocus: string;
	scoringInstructions: string | null;
	currentQuestionIndex: number;
	totalQuestions: number;
	currentQuestion: MentorGuideQuestion | null;
	allQuestions: MentorGuideQuestion[];
}

export interface MentorNextQuestionResponse {
	interviewId: string;
	currentQuestionIndex: number;
	totalQuestions: number;
	safePrompt: SafeCandidateQuestionPrompt | null;
	mentorQuestion: MentorGuideQuestion | null;
}

export interface MentorCompleteRoomResponse {
	interviewId: string;
	status: MentorInterviewStatus;
	startedAt: string | null;
	endedAt: string | null;
	timer: ProInterviewTimerState;
	scorecardReady: boolean;
}

// ============================================================================
// Workflow 5: Mentor Scorecard
// ============================================================================

export interface MentorScorecardCriterionInput {
	criterionKey: string;
	criterionName: string;
	level: MentorScoringLevelInt;
	weight: number;
	skillNodeId?: string;
}

export interface MentorScorecardMustHaveFlag {
	skillNodeId: string;
	skillName: string;
	level: 1;
	note?: string;
}

export interface MentorScorecardDraftPayload {
	criteriaScores: MentorScorecardCriterionInput[];
	strength: string;
	improvementPoint: string;
	assessmentNote: string;
	mustHaveFlags: MentorScorecardMustHaveFlag[];
	recommendedTopicIds: string[];
	privateDeliveryFeedback?: string;
	aiDraftNote?: string;
	aiDraftGeneratedAt?: string;
}

export interface BackendMentorScorecardRecord {
	id: string;
	interviewId: string | null;
	scorecardType: "professional" | "mentor_calibration" | "peer";
	evaluatorUserId: string;
	candidateUserId: string | null;
	careerTrackId: string;
	packId: string;
	criteriaScores: Array<{
		criterionKey: string;
		criterionName: string;
		level: MentorScoringLevelInt;
		normalizedScore: number;
		weight: number;
		skillNodeId?: string;
	}>;
	overallNormalized: string | number;
	strength: string;
	improvementPoint: string;
	assessmentNote: string;
	mustHaveFlags: MentorScorecardMustHaveFlag[];
	recommendedTopicIds: string[];
	privateDeliveryFeedback: string | null;
	supersedesId: string | null;
	correctionReason: string | null;
	submittedAt: string;
}

export interface MentorScorecardInitResponse {
	interviewId: string;
	interviewStatus: MentorInterviewStatus;
	careerTrack: { id: string; name: string; slug: string };
	pack: { id: string; version: string };
	scoringGuide: BackendScoringGuideJson | null;
	mustHaveSkills: Array<{ skillNodeId: string; skillName: string }>;
	recommendedTopics: Array<{ id: string; name: string; nodeType: string }>;
	mentorEligibility: {
		isCalibrationActive: boolean;
		canSubmitQualifyingScorecard: boolean;
		blockReason: string | null;
	};
	draft: {
		id: string;
		payload: MentorScorecardDraftPayload;
		updatedAt: string;
		submittedScorecardId: string | null;
	} | null;
	submittedScorecard: BackendMentorScorecardRecord | null;
}

export interface MentorAiDraftNoteResponse {
	draftAssessmentNote: string;
	packId: string;
	packVersion: string;
	requiresMentorApproval: true;
	generatedAt: string;
}

export interface MentorScorecardValidationResponse {
	valid: boolean;
	blockingIssues: string[];
	preview: {
		criteriaCount: number;
		overallNormalized: number;
		assessmentLevel: string;
		mustHaveFlagsCount: number;
		recommendedTopicsCount: number;
	};
}

export interface MentorSubmittedScorecardDetail {
	scorecard: BackendMentorScorecardRecord;
	correctionHistory: Array<{
		id: string;
		supersedesId: string | null;
		overallNormalized: number;
		correctionReason: string | null;
		evaluatorUserId: string;
		submittedAt: string;
	}>;
	reviewRequests: MentorReviewRequestRecord[];
}

// ============================================================================
// Workflow 6: Profile, Verification & Calibration
// ============================================================================

export interface MentorNotificationPreferences {
	emailReminders?: boolean;
	inAppReminders?: boolean;
	upcomingInterviewLeadMinutes?: number;
	pendingScorecardAlerts?: boolean;
	disputeAlerts?: boolean;
	calibrationAlerts?: boolean;
	payoutAlerts?: boolean;
}

export interface MentorProfileResponse {
	account: {
		id: string;
		fullName: string;
		avatarUrl?: string | null;
		email: string;
		phone: string | null;
		status: string;
		emailVerified: boolean;
		phoneVerified: boolean;
		mustChangePassword: boolean;
		createdAt: string;
	};
	profile: {
		headline: string | null;
		bio: string | null;
		title: string | null;
		company: string | null;
		avatarUrl: string | null;
		credentials: string | null;
		focusCriteria: string[];
		weeklyCapacity: number;
		payoutMethod: {
			provider: MentorPayoutProvider;
			accountMasked: string;
		} | null;
	};
	verification: {
		screeningStatus: string;
		isActive: boolean;
		approvedSpecializations: Array<{
			id: string;
			slug: string;
			name: string;
			category: string;
		}>;
	};
	calibration: {
		status: MentorCalibrationStatus;
		isCalibrationActive: boolean;
		calibratedAt: string | null;
		calibrationExpiresAt: string | null;
		recalibrationRequired: boolean;
		canSubmitQualifyingScorecards: boolean;
		passportApprovalReady: boolean;
	};
	notificationPreferences: MentorNotificationPreferences;
}

export interface MentorCalibrationStatusResponse {
	calibration: MentorProfileResponse["calibration"];
	pendingAssessmentsCount: number;
	history: Array<{
		id: string;
		careerTrackId: string;
		careerTrackName: string;
		overallNormalized: number;
		assessmentNote: string;
		submittedAt: string;
	}>;
}

export interface MentorCalibrationAssessmentSummary {
	id: string;
	title: string;
	careerTrackId: string;
	careerTrackName: string;
	packId: string;
	packVersion: string;
	status: CalibrationAssessmentStatus;
	agreementThresholdPercent: number;
	agreementScorePercent: number | null;
	dueAt: string | null;
	submittedAt: string | null;
	createdAt: string;
}

export interface CalibrationAgreementDetails {
	overallAgreementPercent: number;
	overallScoreDelta: number;
	passedThreshold: boolean;
	criteriaComparisons: Array<{
		criterionKey: string;
		criterionName: string;
		mentorLevel: number;
		referenceLevel: number;
		levelDifference: number;
		agreementPercent: number;
	}>;
}

export interface MentorCalibrationAssessmentDetail {
	id: string;
	title: string;
	careerTrackId: string;
	careerTrackName: string;
	packId: string;
	packVersion: string;
	status: CalibrationAssessmentStatus;
	sampleTranscript: string;
	scoringGuide: BackendScoringGuideJson | null;
	agreementThresholdPercent: number;
	dueAt: string | null;
	submittedAt: string | null;
	agreementScorePercent: number | null;
	agreementDetails: CalibrationAgreementDetails | null;
	referenceEvaluation: {
		criteriaScores: Array<{
			criterionKey: string;
			criterionName: string;
			level: MentorScoringLevelInt;
			normalizedScore: number;
			weight: number;
		}>;
		overallNormalized: number;
		rationale: string;
	} | null;
	requiresAdminApproval: boolean;
}

export interface SubmitCalibrationAssessmentResponse {
	assessment: {
		id: string;
		status: CalibrationAssessmentStatus;
		agreementScorePercent: string | number | null;
	};
	agreement: CalibrationAgreementDetails;
	awaitingAdminApproval: boolean;
}

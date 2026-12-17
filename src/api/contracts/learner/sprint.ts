import type {
	AccessTier,
	EnrollmentStatus,
	IntakeProfile,
	PreparationPace,
	StudySchedule,
	WeeklyHours,
} from "@/api/contracts/learner/enrollment";

export type SprintDayType =
	| "planned"
	| "rest"
	| "exam_pause"
	| "holiday_pause"
	| "extended_pause";

export type PauseStatus =
	| "none"
	| "self_declared"
	| "pending_approval"
	| "approved"
	| "rejected";

export type SelfDeclaredPauseDayType = "rest" | "exam_pause" | "holiday_pause";

export type ExtendedPauseCategory =
	| "medical"
	| "exam"
	| "family_emergency"
	| "travel"
	| "other";

export type ReviewRequestStatus =
	| "open"
	| "in_review"
	| "approved"
	| "changes_requested"
	| "rejected"
	| "resolved";

export type PlannedTaskType =
	| "quest_mission"
	| "chapter_checkpoint"
	| "daily_quest"
	| "targeted_review"
	| "peer_interview"
	| "mentor_interview";

export type PreparationActivitySource =
	| "self_study"
	| "sprint_task"
	| "quest_mission"
	| "chapter_checkpoint"
	| "daily_quest"
	| "targeted_review"
	| "peer_interview"
	| "mentor_interview";

export interface PlannedTaskItem {
	id: string;
	taskType: PlannedTaskType;
	title: string;
	skillName: string;
	conceptLabel?: string;
	estimatedMinutes: number;
	referenceId?: string;
	completed: boolean;
	/** True only when the interactive workflow exists in the current phase. */
	availableInCurrentPhase: boolean;
	availabilityNote?: string;
}

export interface StoredSprintDay {
	id: string;
	enrollmentId: string;
	userId: string;
	calendarDate: string;
	sprintWeekNumber: number;
	dayType: SprintDayType;
	pauseStatus: PauseStatus;
	pauseReviewRequestId: string | null;
	plannedTasks: PlannedTaskItem[];
	focusedMinutes: number;
	isActiveDay: boolean;
	note?: string;
}

export interface SprintDayView {
	id: string | null;
	calendarDate: string;
	dayOfWeek: number;
	dayName: string;
	sprintWeekNumber: number;
	dayType: SprintDayType;
	pauseStatus: PauseStatus;
	pauseReviewRequestId: string | null;
	excludedFromConsistency: boolean;
	suspendsFreshnessDecay: boolean;
	plannedTasks: PlannedTaskItem[];
	completedTasksCount: number;
	totalTasksCount: number;
	plannedMinutes: number;
	focusedMinutes: number;
	isActiveDay: boolean;
	persisted: boolean;
	note?: string;
}

export interface StreakComputationResult {
	currentStreak: number;
	longestStreak: number;
	activeToday: boolean;
	lastActiveDate: string | null;
	effectiveAsOfDate: string;
}

export interface PauseLimitsSnapshot {
	maxSelfDeclaredRestDaysPerWeek: number;
	maxSelfDeclaredExamPauseDaysPerPass: number;
	maxSelfDeclaredHolidayPauseDaysPerPass: number;
	requireAdminApprovalAboveDays: number;
}

export interface PauseCalendarItem {
	calendarDate: string;
	dayType: SprintDayType;
	pauseStatus: PauseStatus;
	pauseReviewRequestId: string | null;
	excludedFromConsistency: boolean;
	suspendsFreshnessDecay: boolean;
	note?: string;
}

export interface PauseQuotaSummary {
	todayDate: string;
	config: {
		id: string;
		version: number;
		limits: PauseLimitsSnapshot;
	};
	passWindow: {
		passStartedAt: string | null;
		passExpiresAt: string | null;
		passStartDate: string | null;
		passExpiryDate: string | null;
		hasActivePaidPass: boolean;
		pausesExtendPassExpiry: false;
	};
	currentWeek: {
		weekStartDate: string;
		weekEndDate: string;
		selfDeclaredRestDaysUsed: number;
		selfDeclaredRestDaysRemaining: number;
		scheduledRestDaysCount: number;
	};
	currentPass: {
		selfDeclaredExamPauseDaysUsed: number;
		selfDeclaredExamPauseDaysRemaining: number;
		selfDeclaredHolidayPauseDaysUsed: number;
		selfDeclaredHolidayPauseDaysRemaining: number;
		approvedExtendedPauseDaysUsed: number;
		pendingExtendedPauseDaysCount: number;
	};
	upcomingAndActivePauses: PauseCalendarItem[];
	pauseHistory: PauseCalendarItem[];
}

export interface SprintPersonalizationSummary {
	careerTrack: {
		slug: string;
		name: string;
	};
	diagnosticCompleted: boolean;
	diagnosticWeakConcepts: string[];
	diagnosticPriorities: string[];
	priorityWeakSkills: Array<{
		skillId: string;
		name: string;
		proficiency: string;
		estimate: number | null;
	}>;
	preferredStudyDays: number[];
	preferredPace: PreparationPace;
	weeklyHours: WeeklyHours;
	mandatoryAssessmentsPreserved: true;
	professionalMockInterviewUnlocked: boolean;
}

export interface SprintWeekSummaryMetrics {
	totalDays: number;
	plannedDaysCount: number;
	restDaysCount: number;
	pausedDaysCount: number;
	pendingPauseDaysCount: number;
	activeDaysCount: number;
	totalPlannedMinutes: number;
	totalFocusedMinutes: number;
	totalTasksCount: number;
	completedTasksCount: number;
	taskCompletionRatePercent: number;
}

/** Distinct conceptual metrics supplied by the service layer (never computed inside UI components). */
export interface PreparationScoringSummary {
	sprintTaskCompletionPercent: number;
	activePreparationDaysCount: number;
	currentStreak: number;
	longestStreak: number;
	consistencyPercent: number | null;
	consistencyNote: string;
	masteryPercent: number | null;
	masteryNote: string;
	xpTotal: number;
	preMentorScore: {
		value: number;
		max: 60;
		evidence: string;
	} | null;
	readinessScore: number | null;
	readinessNote: string;
	decaySuspendedByPassExpiry: boolean;
}

export interface SprintWeekResponse {
	enrollmentId: string;
	userId: string;
	careerTrackSlug: string;
	careerTrackName: string;
	timezone: "Asia/Dhaka";
	todayDate: string;
	hasGeneratedPlan: boolean;
	hasPersistedDaysInWeek: boolean;
	availableWeekNumbers: number[];
	maxNavigableWeek: number;
	week: {
		sprintWeekNumber: number;
		weekStartDate: string;
		weekEndDate: string;
		isCurrentWeek: boolean;
	};
	schedulePreferences: {
		weeklyStudyDays: number;
		preferredStudyDays: number[];
		preferredPace: PreparationPace;
		weeklyHours: WeeklyHours;
		preferredSchedule: StudySchedule;
		preparationPreferences: string[];
		goals: string | null;
	};
	accessState: {
		accessTier: AccessTier;
		status: EnrollmentStatus;
		hasActivePaidPass: boolean;
		isPassExpired: boolean;
		passStartedAt: string | null;
		passExpiresAt: string | null;
		mockInterviewUnlocked: boolean;
	};
	streak: StreakComputationResult;
	activeDayMinMinutes: number;
	metrics: SprintWeekSummaryMetrics;
	scoringSummary: PreparationScoringSummary;
	days: SprintDayView[];
	pauseQuotas: PauseQuotaSummary;
	personalization: SprintPersonalizationSummary;
	generationMeta?: {
		createdDaysCount: number;
		updatedDaysCount: number;
		preservedDaysCount: number;
		skippedPastDaysCount: number;
		skippedPostExpiryDaysCount: number;
		regenerated: boolean;
	};
}

export interface PreparationActivityRecord {
	id: string;
	idempotencyKey: string;
	enrollmentId: string;
	calendarDate: string;
	source: PreparationActivitySource;
	focusedMinutesDelta: number;
	completedTaskId: string | null;
	completedTaskType: PlannedTaskType | null;
	summary: string;
	recordedAt: string;
}

export interface RecordPreparationActivityInput {
	idempotencyKey?: string;
	calendarDate?: string;
	focusedMinutesDelta?: number;
	completedTaskId?: string;
	completedTaskType?: PlannedTaskType;
	completedTaskTitle?: string;
	source: PreparationActivitySource;
	summary?: string;
}

export interface RecordPreparationActivityResult {
	enrollmentId: string;
	calendarDate: string;
	duplicateIgnored: boolean;
	activityRecord: PreparationActivityRecord;
	sprintDay: SprintDayView;
	activeDayMinMinutes: number;
	addedFocusedMinutes: number;
	completedTask: PlannedTaskItem | null;
	isActiveDay: boolean;
	newlyQualifiedActiveDay: boolean;
	qualificationReason:
		| "already_active"
		| "focused_minutes"
		| "daily_quest_plus_task"
		| "focused_minutes_and_tasks"
		| "not_yet_qualified";
	streak: StreakComputationResult;
}

export interface GenerateSprintInput {
	weekStartDate?: string;
	weekNumber?: number;
	preferredStudyDays?: number[];
	preferredPace?: PreparationPace;
	weeklyHours?: WeeklyHours;
	preferredSchedule?: StudySchedule;
	preparationPreferences?: string[];
	goals?: string | null;
	regenerate?: boolean;
}

export interface UpdateSprintScheduleInput {
	weeklyStudyDays?: number;
	preferredStudyDays?: number[];
	preferredPace?: PreparationPace;
	weeklyHours?: WeeklyHours;
	preferredSchedule?: StudySchedule;
	preparationPreferences?: string[];
	goals?: string | null;
	applyToCurrentWeek?: boolean;
	applyToNextWeek?: boolean;
}

export interface UpdateSprintScheduleResult {
	enrollmentId: string;
	intakeProfile: IntakeProfile;
	mandatoryAssessmentsPreserved: true;
	passExpiresAtUnchanged: true;
	currentWeekUpdated: boolean;
	nextWeekUpdated: boolean;
	currentWeekSprint: SprintWeekResponse;
}

export interface DeclareSelfPauseInput {
	dayType: SelfDeclaredPauseDayType;
	startDate: string;
	endDate?: string;
	note?: string;
}

export interface DeclareSelfPauseResult {
	enrollmentId: string;
	dayType: SelfDeclaredPauseDayType;
	pauseStatus: "self_declared";
	startDate: string;
	endDate: string;
	affectedDates: string[];
	passExpiresAtUnchanged: true;
	passExpiresAt: string | null;
	streak: StreakComputationResult;
	pauseQuotas: PauseQuotaSummary;
	days: SprintDayView[];
}

export interface CancelSelfPauseResult {
	enrollmentId: string;
	calendarDate: string;
	previousDayType: SprintDayType;
	day: SprintDayView;
	streak: StreakComputationResult;
	pauseQuotas: PauseQuotaSummary;
}

export interface ExtendedPauseRequestView {
	id: string;
	requestType: "extended_pause";
	status: ReviewRequestStatus;
	enrollmentId: string;
	submittedByUserId: string;
	reason: string;
	pauseCategory: ExtendedPauseCategory;
	startDate: string;
	endDate: string;
	requestedDays: number;
	calendarDates: string[];
	doesNotExtendPassExpiry: true;
	resolutionNote: string | null;
	resolvedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface RequestExtendedPauseInput {
	startDate: string;
	endDate: string;
	pauseCategory: ExtendedPauseCategory;
	reason: string;
}

export interface SubmitExtendedPauseResult {
	reviewRequest: ExtendedPauseRequestView;
	affectedDays: SprintDayView[];
	passExpiresAtUnchanged: true;
	passExpiresAt: string | null;
	policyNotice: string;
}

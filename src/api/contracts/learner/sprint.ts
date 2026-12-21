import type {
	AccessTier,
	EnrollmentStatus,
	IntakeProfile,
	PreparationPace,
	SprintPreparationGoal,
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

export type PauseReasonType = "examination" | "holiday" | "extended";

export type PauseLifecycleState =
	| "scheduled"
	| "approval_pending"
	| "approved"
	| "active"
	| "declined"
	| "completed"
	| "resumed_early"
	| "cancelled";

export type ExtendedPauseCategory =
	| "medical"
	| "exam"
	| "holiday"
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
	| "independent_challenge"
	| "chapter_checkpoint"
	| "daily_quest"
	| "targeted_review"
	| "peer_interview"
	| "peer_interviewer"
	| "mentor_interview"
	| "diagnostic_review";

export type SprintActivityStatus =
	| "completed"
	| "in_progress"
	| "ready"
	| "planned"
	| "unmatched"
	| "booked"
	| "conditional"
	| "missed";

export type SprintActivityActionHint =
	| "start"
	| "resume"
	| "review"
	| "take_checkpoint"
	| "find_partner"
	| "book_slot"
	| "join_interview"
	| "view_results"
	| (string & {});

export type SprintDayVisualState =
	| "completed"
	| "partial"
	| "today"
	| "upcoming"
	| "rest"
	| "paused"
	| "pending_pause"
	| "missed"
	| "past_unenrolled";

export type SprintGenerationStatus =
	| "queued"
	| "processing"
	| "completed"
	| "failed";

export type SprintGenerationTriggerSource =
	| "manual_setup"
	| "manual_regenerate"
	| "schedule_edit"
	| "early_resume"
	| "weekly_rollover";

export interface SprintPreferencesDto {
	enrollmentId: string;
	preferredStudyDays: number[];
	restDays: number[];
	weeklyStudyDays: number;
	dailyMinutes: number;
	dailyMinuteOverrides: Partial<Record<number, number>>;
	totalWeeklyMinutes: number;
	preferredPace: PreparationPace;
	preparationGoal: SprintPreparationGoal;
	upcomingInterviewDate: string | null;
	setupCompleted: boolean;
}

export interface UpdateSprintPreferencesInput {
	preferredStudyDays: number[];
	dailyMinutes: number;
	dailyMinuteOverrides?: Partial<Record<number, number>>;
	preferredPace: PreparationPace;
	preparationGoal: SprintPreparationGoal;
	upcomingInterviewDate?: string | null;
}

export interface SprintGenerationDto {
	id: string;
	enrollmentId: string;
	weekStartDate: string;
	weekEndDate: string;
	sprintWeekNumber: number;
	triggerSource: SprintGenerationTriggerSource;
	status: SprintGenerationStatus;
	stage: string;
	packId: string | null;
	packVersion: string | null;
	aiWorkflow: string | null;
	aiProvider: string | null;
	aiModel: string | null;
	promptVersion: string | null;
	generatorMode: string;
	whyThisSprint: SprintWhyExplanation | null;
	errorCode: string | null;
	errorMessage: string | null;
	startedAt: string;
	completedAt: string | null;
}

export interface GetSprintDaysQuery {
	startDate?: string;
	endDate?: string;
	weekStartDate?: string;
	weekNumber?: number;
}

export interface SprintRangeResponse {
	enrollmentId: string;
	userId: string;
	careerTrackId: string;
	timezone: "Asia/Dhaka";
	range: {
		startDate: string;
		endDate: string;
		totalCalendarDays: number;
	};
	streak: StreakComputationResult;
	activeDayMinMinutes: number;
	metrics: SprintWeekSummaryMetrics;
	days: SprintDayView[];
}

export type PreparationActivitySource =
	| "self_study"
	| "sprint_task"
	| "quest_mission"
	| "independent_challenge"
	| "chapter_checkpoint"
	| "daily_quest"
	| "targeted_review"
	| "peer_interview"
	| "peer_interviewer"
	| "mentor_interview";

export interface SprintAppointmentInfo {
	bookingId: string;
	scheduledTimeLabel: string;
	partnerOrMentorName?: string;
	confirmed: boolean;
	canJoinNow?: boolean;
}

export interface PlannedTaskItem {
	id: string;
	taskType: PlannedTaskType;
	title: string;
	skillName: string;
	conceptLabel?: string;
	estimatedMinutes: number;
	referenceId?: string;
	completed: boolean;
	completedAt?: string | null;
	/** Explicit activity lifecycle status for UI & rebalancing. */
	status?: SprintActivityStatus;
	/** Contextual CTA hint or short guidance supplied by backend planner. */
	actionHint?: SprintActivityActionHint | null;
	/** Backend-supplied destination path for deep linking (e.g. diagnostic skill map). */
	destinationRef?: string | null;
	/** Present only for confirmed peer/mentor bookings (never fabricated for recommendations). */
	appointment?: SprintAppointmentInfo | null;
	/** Prerequisite note for conditional milestones such as Chapter Checkpoints. */
	prerequisiteNote?: string | null;
	/** True only when the interactive workflow exists in the current phase. */
	availableInCurrentPhase: boolean;
	availabilityNote?: string | null;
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
	daySummary?: string;
	plannedBudgetMinutes?: number;
	resumedEarly?: boolean;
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
	plannedBudgetMinutes: number;
	focusedMinutes: number;
	isActiveDay: boolean;
	persisted: boolean;
	daySummary: string;
	dayVisualState: SprintDayVisualState;
	hasConfirmedAppointment: boolean;
	resumedEarly?: boolean;
	note?: string;
}

export interface PendingScheduleChange {
	effectiveWeekStartDate: string;
	preferredStudyDays: number[];
	dailyMinutes: number;
	dailyMinuteOverrides: Partial<Record<number, number>>;
	preferredPace: PreparationPace;
	preparationGoal: SprintPreparationGoal;
	upcomingInterviewDate: string | null;
	totalWeeklyMinutes: number;
	updatedAt: string;
}

export interface ScheduleConflictNotice {
	interviewId?: string;
	interviewType?: "peer" | "professional";
	calendarDate: string;
	scheduledDate?: string;
	title: string;
	scheduledTimeLabel: string;
	reason?: "DAY_MARKED_REST" | "DAY_BUDGET_REDUCED";
	message: string;
}

export interface PauseRecordView {
	id: string;
	reasonType: PauseReasonType;
	reasonLabel: string;
	startDate: string;
	endDate: string;
	resumeDate: string;
	calendarDays: number;
	preparationDays: number;
	lifecycleState: PauseLifecycleState;
	requiresApproval: boolean;
	reviewRequestId: string | null;
	note: string | null;
	resolutionNote: string | null;
	canResumeEarly: boolean;
	canCancel: boolean;
	resumedAt: string | null;
	createdAt: string;
}

export interface SprintInterviewFeedbackSignal {
	id: string;
	source: "peer_interview" | "mentor_interview";
	weakTopics: string[];
	summary: string;
	recordedAt: string;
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

export interface SprintWhyExplanation {
	summary: string;
	reasons: string[];
	evidenceSources: string[];
}

export interface SprintInterviewEligibilitySummary {
	canIncludePeerInterview: boolean;
	canIncludeProInterview: boolean;
	preMentorScoreUnrounded: number;
	requiredPreMentorScore: number;
	requiredCheckpointsPassed: number;
	requiredCheckpointsTotal: number;
	proInterviewBookedThisWeek: boolean;
}

export interface SprintConfirmedAppointmentSummary {
	id: string;
	interviewId?: string;
	calendarDate: string;
	taskType: "peer_interview" | "peer_interviewer" | "mentor_interview";
	title: string;
	scheduledTimeLabel: string;
	partnerOrMentorName?: string;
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
	setupCompleted: boolean;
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
		dailyMinutes: number;
		dailyMinuteOverrides: Partial<Record<number, number>>;
		totalWeeklyMinutes: number;
		preferredPace: PreparationPace;
		weeklyHours: WeeklyHours;
		preferredSchedule: StudySchedule;
		preparationPreferences: string[];
		preparationGoal: SprintPreparationGoal;
		upcomingInterviewDate: string | null;
		goals: string | null;
	};
	pendingNextWeekSchedule: PendingScheduleChange | null;
	accessState: {
		accessTier: AccessTier;
		status: EnrollmentStatus;
		hasActivePaidPass: boolean;
		isPassExpired: boolean;
		passStartedAt: string | null;
		passExpiresAt: string | null;
		mockInterviewUnlocked: boolean;
		diagnosticCompleted: boolean;
	};
	streak: StreakComputationResult;
	activeDayMinMinutes: number;
	metrics: SprintWeekSummaryMetrics;
	scoringSummary: PreparationScoringSummary;
	days: SprintDayView[];
	pauseQuotas: PauseQuotaSummary;
	pauseOverview: {
		activePause: PauseRecordView | null;
		scheduledPauses: PauseRecordView[];
		pendingApprovalPauses: PauseRecordView[];
		recentPauses: PauseRecordView[];
	};
	personalization: SprintPersonalizationSummary;
	whyThisSprint: SprintWhyExplanation | null;
	recommendedNextActivity?: PlannedTaskItem | null;
	latestGeneration?: SprintGenerationDto | null;
	generation?: SprintGenerationDto | null;
	isReadOnly?: boolean;
	interviewEligibility: SprintInterviewEligibilitySummary;
	confirmedAppointments: SprintConfirmedAppointmentSummary[];
	nextAvailablePreparationDate: string | null;
	aiCoachAdjustmentHook: {
		available: boolean;
		lastAdjustedAt: string | null;
		note: string | null;
	};
	generationMeta?: {
		createdDaysCount: number;
		updatedDaysCount: number;
		preservedDaysCount: number;
		skippedPastDaysCount: number;
		skippedPostExpiryDaysCount: number;
		regenerated: boolean;
		replayedIdempotent?: boolean;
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
	completedTaskReferenceId?: string;
	completedTaskTitle?: string;
	source?: PreparationActivitySource;
	summary?: string;
}

export interface RecordPreparationActivityResult {
	enrollmentId: string;
	calendarDate: string;
	duplicateIgnored?: boolean;
	activityRecord?: PreparationActivityRecord;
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
	activeDayLedgerEntryId?: string | null;
	streak: StreakComputationResult;
}

export interface GenerateSprintInput {
	weekStartDate?: string;
	weekNumber?: number;
	preferredStudyDays?: number[];
	dailyMinutes?: number;
	dailyMinuteOverrides?: Partial<Record<number, number>>;
	preferredPace?: PreparationPace;
	weeklyHours?: WeeklyHours;
	preferredSchedule?: StudySchedule;
	preparationPreferences?: string[];
	preparationGoal?: SprintPreparationGoal;
	upcomingInterviewDate?: string | null;
	goals?: string | null;
	regenerate?: boolean;
	idempotencyKey?: string;
}

export interface UpdateSprintScheduleInput {
	weeklyStudyDays?: number;
	preferredStudyDays?: number[];
	dailyMinutes?: number;
	dailyMinuteOverrides?: Partial<Record<number, number>>;
	preferredPace?: PreparationPace;
	weeklyHours?: WeeklyHours;
	preferredSchedule?: StudySchedule;
	preparationPreferences?: string[];
	preparationGoal?: SprintPreparationGoal;
	upcomingInterviewDate?: string | null;
	goals?: string | null;
	applyToCurrentWeek?: boolean;
	applyToNextWeek?: boolean;
}

export interface UpdateSprintScheduleResult {
	enrollmentId: string;
	scopeApplied?: "next_week" | "rest_of_week" | "both";
	intakeProfile: IntakeProfile;
	mandatoryAssessmentsPreserved: true;
	passExpiresAtUnchanged: true;
	currentWeekUpdated: boolean;
	nextWeekUpdated: boolean;
	pendingNextWeekSchedule: PendingScheduleChange | null;
	conflicts: ScheduleConflictNotice[];
	currentWeekSprint: SprintWeekResponse;
}

export interface DeclareSelfPauseInput {
	dayType?: SelfDeclaredPauseDayType;
	reasonType?: "examination" | "holiday";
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
	resumeDate: string;
	calendarDays: number;
	preparationDays: number;
	affectedDates: string[];
	passExpiresAtUnchanged: true;
	passExpiresAt: string | null;
	streak: StreakComputationResult;
	pauseQuotas: PauseQuotaSummary;
	days: SprintDayView[];
	pauseRecord: PauseRecordView;
}

export interface CancelSelfPauseResult {
	enrollmentId: string;
	calendarDate: string;
	previousDayType: SprintDayType;
	day: SprintDayView;
	streak: StreakComputationResult;
	pauseQuotas: PauseQuotaSummary;
}

export interface ResumePreparationResult {
	enrollmentId: string;
	resumedOnDate: string;
	restoredDates: string[];
	pauseRecord: PauseRecordView | null;
	passExpiresAtUnchanged?: true;
	passExpiresAt?: string | null;
	streak?: StreakComputationResult;
	pauseQuotas?: PauseQuotaSummary;
	pauseOverview?: SprintWeekResponse["pauseOverview"];
	currentWeekSprint?: SprintWeekResponse;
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
	pauseRecord: PauseRecordView;
	passExpiresAtUnchanged: true;
	passExpiresAt: string | null;
	policyNotice: string;
}

export type PauseSummaryPayload = PauseQuotaSummary;

/* -------------------------------------------------------------------------- */
/* Backend REST DTOs, Strict Payload Builders & Mappers (Groups 22–29)        */
/* -------------------------------------------------------------------------- */

function serializeMinuteOverrides(
	overrides: Partial<Record<number, number>> | undefined,
	allowedStudyDays?: readonly number[],
): Record<string, number> {
	if (!overrides) return {};
	const allowedSet = allowedStudyDays ? new Set(allowedStudyDays) : null;
	const serialized: Record<string, number> = {};
	for (const [rawKey, rawVal] of Object.entries(overrides)) {
		const dayNum = Number(rawKey);
		if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 7) continue;
		if (allowedSet && !allowedSet.has(dayNum)) continue;
		if (typeof rawVal === "number" && Number.isInteger(rawVal)) {
			serialized[String(dayNum)] = rawVal;
		}
	}
	return serialized;
}

function parseMinuteOverrides(
	raw: Record<string, number> | Partial<Record<number, number>> | undefined,
): Partial<Record<number, number>> {
	const parsed: Partial<Record<number, number>> = {};
	if (!raw || typeof raw !== "object") return parsed;
	for (const [key, value] of Object.entries(raw)) {
		const dayNum = Number(key);
		if (
			Number.isInteger(dayNum) &&
			dayNum >= 1 &&
			dayNum <= 7 &&
			typeof value === "number" &&
			Number.isFinite(value)
		) {
			parsed[dayNum] = value;
		}
	}
	return parsed;
}

export function buildSprintPreferencesPayload(
	input: UpdateSprintPreferencesInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {
		preferredStudyDays: [...input.preferredStudyDays].sort((a, b) => a - b),
		dailyMinutes: input.dailyMinutes,
		dailyMinuteOverrides: serializeMinuteOverrides(
			input.dailyMinuteOverrides,
			input.preferredStudyDays,
		),
		preferredPace: input.preferredPace,
		preparationGoal: input.preparationGoal,
	};
	if (input.upcomingInterviewDate !== undefined) {
		const trimmed = input.upcomingInterviewDate?.trim();
		body.upcomingInterviewDate = trimmed ? trimmed : null;
	}
	return body;
}

export function buildGenerateSprintPayload(
	input: GenerateSprintInput = {},
): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	if (input.weekStartDate) {
		body.weekStartDate = input.weekStartDate;
	} else if (input.weekNumber !== undefined) {
		body.weekNumber = input.weekNumber;
	}
	if (input.preferredStudyDays && input.preferredStudyDays.length > 0) {
		body.preferredStudyDays = [...input.preferredStudyDays].sort(
			(a, b) => a - b,
		);
	}
	if (input.dailyMinutes !== undefined) {
		body.dailyMinutes = input.dailyMinutes;
	}
	if (input.dailyMinuteOverrides !== undefined) {
		body.dailyMinuteOverrides = serializeMinuteOverrides(
			input.dailyMinuteOverrides,
			input.preferredStudyDays,
		);
	}
	if (input.preferredPace) {
		body.preferredPace = input.preferredPace;
	}
	if (input.preparationGoal) {
		body.preparationGoal = input.preparationGoal;
	}
	if (input.upcomingInterviewDate !== undefined) {
		const trimmed = input.upcomingInterviewDate?.trim();
		body.upcomingInterviewDate = trimmed ? trimmed : null;
	}
	if (input.regenerate !== undefined) {
		body.regenerate = input.regenerate;
	}
	const trimmedIdem = input.idempotencyKey?.trim();
	if (trimmedIdem && trimmedIdem.length >= 4) {
		body.idempotencyKey = trimmedIdem;
	}
	return body;
}

export function buildUpdateSprintSchedulePayload(
	input: UpdateSprintScheduleInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	if (input.preferredStudyDays && input.preferredStudyDays.length > 0) {
		const sorted = [...input.preferredStudyDays].sort((a, b) => a - b);
		body.preferredStudyDays = sorted;
		body.weeklyStudyDays = sorted.length;
	} else if (input.weeklyStudyDays !== undefined) {
		body.weeklyStudyDays = input.weeklyStudyDays;
	}
	if (input.dailyMinutes !== undefined) {
		body.dailyMinutes = input.dailyMinutes;
	}
	if (input.dailyMinuteOverrides !== undefined) {
		body.dailyMinuteOverrides = serializeMinuteOverrides(
			input.dailyMinuteOverrides,
			input.preferredStudyDays,
		);
	}
	if (input.preferredPace) {
		body.preferredPace = input.preferredPace;
	}
	if (input.preparationGoal) {
		body.preparationGoal = input.preparationGoal;
	}
	if (input.upcomingInterviewDate !== undefined) {
		const trimmed = input.upcomingInterviewDate?.trim();
		body.upcomingInterviewDate = trimmed ? trimmed : null;
	}
	if (input.goals !== undefined) {
		const trimmed = input.goals?.trim();
		body.goals = trimmed && trimmed.length >= 2 ? trimmed : null;
	}
	body.applyToCurrentWeek = input.applyToCurrentWeek ?? true;
	body.applyToNextWeek = input.applyToNextWeek ?? false;
	return body;
}

export function buildLogPreparationActivityPayload(
	input: RecordPreparationActivityInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	if (input.calendarDate) {
		body.calendarDate = input.calendarDate;
	}
	if (
		input.focusedMinutesDelta !== undefined &&
		input.focusedMinutesDelta >= 0
	) {
		body.focusedMinutesDelta = Math.floor(input.focusedMinutesDelta);
	}
	const taskId = input.completedTaskId?.trim();
	if (taskId) {
		body.completedTaskId = taskId;
	}
	if (input.completedTaskType) {
		body.completedTaskType = input.completedTaskType;
	}
	const refId = input.completedTaskReferenceId?.trim();
	if (refId) {
		body.completedTaskReferenceId = refId;
	}
	const title = input.completedTaskTitle?.trim();
	if (title && title.length >= 2) {
		body.completedTaskTitle = title;
	}
	const summary = input.summary?.trim();
	if (summary && summary.length >= 2) {
		body.summary = summary;
	}
	return body;
}

export function buildDeclareSelfPausePayload(
	input: DeclareSelfPauseInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {
		startDate: input.startDate,
	};
	if (input.dayType) {
		body.dayType = input.dayType;
	} else if (input.reasonType) {
		body.reasonType = input.reasonType;
	}
	if (input.endDate) {
		body.endDate = input.endDate;
	}
	const trimmedNote = input.note?.trim();
	if (trimmedNote && trimmedNote.length >= 2) {
		body.note = trimmedNote;
	}
	return body;
}

export function buildRequestExtendedPausePayload(
	input: RequestExtendedPauseInput,
): Record<string, unknown> {
	return {
		startDate: input.startDate,
		endDate: input.endDate,
		pauseCategory: input.pauseCategory,
		reason: input.reason.trim(),
	};
}

export function buildResumePreparationPayload(
	note?: string,
): Record<string, unknown> {
	const trimmed = note?.trim();
	if (trimmed && trimmed.length >= 2) {
		return { note: trimmed };
	}
	return {};
}

export interface BackendSprintPreferencesWrapper {
	preferences: {
		enrollmentId: string;
		preferredStudyDays: number[];
		restDays: number[];
		weeklyStudyDays: number;
		dailyMinutes: number;
		dailyMinuteOverrides?: Record<string, number>;
		totalWeeklyMinutes: number;
		preferredPace: PreparationPace;
		preparationGoal: SprintPreparationGoal;
		upcomingInterviewDate: string | null;
		setupCompleted: boolean;
	};
}

export interface BackendSprintGenerationWrapper {
	generation: SprintGenerationDto | null;
}

export function mapBackendSprintPreferences(
	raw: BackendSprintPreferencesWrapper["preferences"],
): SprintPreferencesDto {
	return {
		enrollmentId: raw.enrollmentId,
		preferredStudyDays: Array.isArray(raw.preferredStudyDays)
			? [...raw.preferredStudyDays]
			: [1, 2, 3, 4, 5],
		restDays: Array.isArray(raw.restDays) ? [...raw.restDays] : [],
		weeklyStudyDays: raw.weeklyStudyDays ?? raw.preferredStudyDays?.length ?? 5,
		dailyMinutes: raw.dailyMinutes ?? 45,
		dailyMinuteOverrides: parseMinuteOverrides(raw.dailyMinuteOverrides),
		totalWeeklyMinutes: raw.totalWeeklyMinutes ?? 0,
		preferredPace: raw.preferredPace ?? "standard",
		preparationGoal: raw.preparationGoal ?? "balanced",
		upcomingInterviewDate: raw.upcomingInterviewDate ?? null,
		setupCompleted: raw.setupCompleted === true,
	};
}

function mapBackendPlannedTask(raw: Record<string, unknown>): PlannedTaskItem {
	const taskType = (raw.taskType as PlannedTaskType) ?? "quest_mission";
	const rawAppointment = raw.appointment as Record<string, unknown> | null;
	const appointment: SprintAppointmentInfo | null =
		rawAppointment && typeof rawAppointment === "object"
			? {
					bookingId: String(
						rawAppointment.bookingId ?? rawAppointment.interviewId ?? "",
					),
					scheduledTimeLabel: String(
						rawAppointment.scheduledTimeLabel ??
							rawAppointment.scheduledTimeRange ??
							"",
					),
					partnerOrMentorName:
						typeof rawAppointment.partnerOrMentorName === "string"
							? rawAppointment.partnerOrMentorName
							: undefined,
					confirmed: rawAppointment.confirmed !== false,
					canJoinNow: rawAppointment.canJoinNow === true,
				}
			: null;

	return {
		id: String(raw.id ?? ""),
		taskType,
		title: String(raw.title ?? "Preparation activity"),
		skillName: typeof raw.skillName === "string" ? raw.skillName : "",
		conceptLabel:
			typeof raw.conceptLabel === "string" ? raw.conceptLabel : undefined,
		estimatedMinutes:
			typeof raw.estimatedMinutes === "number" && raw.estimatedMinutes > 0
				? raw.estimatedMinutes
				: 15,
		referenceId:
			typeof raw.referenceId === "string" ? raw.referenceId : undefined,
		completed: raw.completed === true,
		completedAt: typeof raw.completedAt === "string" ? raw.completedAt : null,
		status: raw.status as SprintActivityStatus | undefined,
		actionHint: typeof raw.actionHint === "string" ? raw.actionHint : undefined,
		destinationRef:
			typeof raw.destinationRef === "string" ? raw.destinationRef : null,
		appointment,
		prerequisiteNote:
			typeof raw.prerequisiteNote === "string" ? raw.prerequisiteNote : null,
		availableInCurrentPhase:
			typeof raw.availableInCurrentPhase === "boolean"
				? raw.availableInCurrentPhase
				: taskType === "diagnostic_review",
		availabilityNote:
			typeof raw.availabilityNote === "string" ? raw.availabilityNote : null,
	};
}

export function mapBackendSprintDayView(
	raw: Record<string, unknown>,
): SprintDayView {
	const tasks = Array.isArray(raw.plannedTasks)
		? raw.plannedTasks.map((t) =>
				mapBackendPlannedTask(t as Record<string, unknown>),
			)
		: [];
	const plannedMinutes =
		typeof raw.plannedMinutes === "number"
			? raw.plannedMinutes
			: tasks.reduce((sum, task) => sum + task.estimatedMinutes, 0);

	return {
		id: typeof raw.id === "string" ? raw.id : null,
		calendarDate: String(raw.calendarDate ?? ""),
		dayOfWeek: Number(raw.dayOfWeek ?? 1),
		dayName: String(raw.dayName ?? "Monday"),
		sprintWeekNumber: Number(raw.sprintWeekNumber ?? 1),
		dayType: (raw.dayType as SprintDayType) ?? "planned",
		pauseStatus: (raw.pauseStatus as PauseStatus) ?? "none",
		pauseReviewRequestId:
			typeof raw.pauseReviewRequestId === "string"
				? raw.pauseReviewRequestId
				: null,
		excludedFromConsistency: raw.excludedFromConsistency === true,
		suspendsFreshnessDecay: raw.suspendsFreshnessDecay === true,
		plannedTasks: tasks,
		completedTasksCount:
			typeof raw.completedTasksCount === "number"
				? raw.completedTasksCount
				: tasks.filter((t) => t.completed).length,
		totalTasksCount:
			typeof raw.totalTasksCount === "number"
				? raw.totalTasksCount
				: tasks.length,
		plannedMinutes,
		plannedBudgetMinutes:
			typeof raw.plannedBudgetMinutes === "number"
				? raw.plannedBudgetMinutes
				: plannedMinutes,
		focusedMinutes: Number(raw.focusedMinutes ?? 0),
		isActiveDay: raw.isActiveDay === true,
		persisted: raw.persisted !== false,
		daySummary:
			typeof raw.daySummary === "string" ? raw.daySummary : "Scheduled",
		dayVisualState: (raw.dayVisualState as SprintDayVisualState) ?? "upcoming",
		hasConfirmedAppointment: raw.hasConfirmedAppointment === true,
		resumedEarly: raw.resumedEarly === true,
		note: typeof raw.note === "string" ? raw.note : undefined,
	};
}

function mapBackendPauseRecord(raw: Record<string, unknown>): PauseRecordView {
	return {
		id: String(raw.id ?? ""),
		reasonType: (raw.reasonType as PauseReasonType) ?? "examination",
		reasonLabel: String(raw.reasonLabel ?? "Preparation pause"),
		startDate: String(raw.startDate ?? ""),
		endDate: String(raw.endDate ?? ""),
		resumeDate: String(raw.resumeDate ?? ""),
		calendarDays: Number(raw.calendarDays ?? 1),
		preparationDays: Number(raw.preparationDays ?? 0),
		lifecycleState: (raw.lifecycleState as PauseLifecycleState) ?? "scheduled",
		requiresApproval: raw.requiresApproval === true,
		reviewRequestId:
			typeof raw.reviewRequestId === "string" ? raw.reviewRequestId : null,
		note: typeof raw.note === "string" ? raw.note : null,
		resolutionNote:
			typeof raw.resolutionNote === "string" ? raw.resolutionNote : null,
		canResumeEarly: raw.canResumeEarly === true,
		canCancel: raw.canCancel === true,
		resumedAt: typeof raw.resumedAt === "string" ? raw.resumedAt : null,
		createdAt: String(raw.createdAt ?? ""),
	};
}

export function mapBackendPauseQuotaSummary(
	raw: Record<string, unknown>,
	fallbackTodayDate = "",
): PauseQuotaSummary {
	const config = (raw.config as Record<string, unknown>) ?? {};
	const limits = (config.limits as PauseLimitsSnapshot) ?? {
		maxSelfDeclaredRestDaysPerWeek: 2,
		maxSelfDeclaredExamPauseDaysPerPass: 14,
		maxSelfDeclaredHolidayPauseDaysPerPass: 7,
		requireAdminApprovalAboveDays: 7,
	};
	const passWindow = (raw.passWindow as Record<string, unknown>) ?? {};
	const currentWeek = (raw.currentWeek as Record<string, unknown>) ?? {};
	const currentPass = (raw.currentPass as Record<string, unknown>) ?? {};
	const upcomingRaw = Array.isArray(raw.upcomingAndActivePauses)
		? raw.upcomingAndActivePauses
		: [];
	const upcomingAndActivePauses: PauseCalendarItem[] = upcomingRaw.map(
		(entry) => {
			const item = entry as Record<string, unknown>;
			const dayType = (item.dayType as SprintDayType) ?? "rest";
			const pauseStatus = (item.pauseStatus as PauseStatus) ?? "none";
			return {
				calendarDate: String(item.calendarDate ?? ""),
				dayType,
				pauseStatus,
				pauseReviewRequestId:
					typeof item.pauseReviewRequestId === "string"
						? item.pauseReviewRequestId
						: null,
				excludedFromConsistency:
					typeof item.excludedFromConsistency === "boolean"
						? item.excludedFromConsistency
						: dayType === "rest" ||
							dayType === "exam_pause" ||
							dayType === "holiday_pause" ||
							(dayType === "extended_pause" && pauseStatus === "approved"),
				suspendsFreshnessDecay:
					typeof item.suspendsFreshnessDecay === "boolean"
						? item.suspendsFreshnessDecay
						: dayType === "exam_pause" ||
							dayType === "holiday_pause" ||
							(dayType === "extended_pause" && pauseStatus === "approved"),
				note: typeof item.note === "string" ? item.note : undefined,
			};
		},
	);

	return {
		todayDate:
			typeof raw.todayDate === "string" ? raw.todayDate : fallbackTodayDate,
		config: {
			id: String(config.id ?? ""),
			version: Number(config.version ?? 1),
			limits,
		},
		passWindow: {
			passStartedAt:
				typeof passWindow.passStartedAt === "string"
					? passWindow.passStartedAt
					: null,
			passExpiresAt:
				typeof passWindow.passExpiresAt === "string"
					? passWindow.passExpiresAt
					: null,
			passStartDate:
				typeof passWindow.passStartDate === "string"
					? passWindow.passStartDate
					: null,
			passExpiryDate:
				typeof passWindow.passExpiryDate === "string"
					? passWindow.passExpiryDate
					: null,
			hasActivePaidPass: passWindow.hasActivePaidPass === true,
			pausesExtendPassExpiry: false,
		},
		currentWeek: {
			weekStartDate: String(currentWeek.weekStartDate ?? ""),
			weekEndDate: String(currentWeek.weekEndDate ?? ""),
			selfDeclaredRestDaysUsed: Number(
				currentWeek.selfDeclaredRestDaysUsed ?? 0,
			),
			selfDeclaredRestDaysRemaining: Number(
				currentWeek.selfDeclaredRestDaysRemaining ??
					limits.maxSelfDeclaredRestDaysPerWeek,
			),
			scheduledRestDaysCount: Number(currentWeek.scheduledRestDaysCount ?? 0),
		},
		currentPass: {
			selfDeclaredExamPauseDaysUsed: Number(
				currentPass.selfDeclaredExamPauseDaysUsed ?? 0,
			),
			selfDeclaredExamPauseDaysRemaining: Number(
				currentPass.selfDeclaredExamPauseDaysRemaining ??
					limits.maxSelfDeclaredExamPauseDaysPerPass,
			),
			selfDeclaredHolidayPauseDaysUsed: Number(
				currentPass.selfDeclaredHolidayPauseDaysUsed ?? 0,
			),
			selfDeclaredHolidayPauseDaysRemaining: Number(
				currentPass.selfDeclaredHolidayPauseDaysRemaining ??
					limits.maxSelfDeclaredHolidayPauseDaysPerPass,
			),
			approvedExtendedPauseDaysUsed: Number(
				currentPass.approvedExtendedPauseDaysUsed ?? 0,
			),
			pendingExtendedPauseDaysCount: Number(
				currentPass.pendingExtendedPauseDaysCount ?? 0,
			),
		},
		upcomingAndActivePauses,
		pauseHistory: [],
	};
}

function mapPendingScheduleChange(
	raw: Record<string, unknown> | null | undefined,
): PendingScheduleChange | null {
	if (!raw || typeof raw !== "object") return null;
	return {
		effectiveWeekStartDate: String(raw.effectiveWeekStartDate ?? ""),
		preferredStudyDays: Array.isArray(raw.preferredStudyDays)
			? raw.preferredStudyDays.map((d) => Number(d))
			: [],
		dailyMinutes: Number(raw.dailyMinutes ?? 45),
		dailyMinuteOverrides: parseMinuteOverrides(
			raw.dailyMinuteOverrides as Record<string, number> | undefined,
		),
		preferredPace: (raw.preferredPace as PreparationPace) ?? "standard",
		preparationGoal:
			(raw.preparationGoal as SprintPreparationGoal) ?? "balanced",
		upcomingInterviewDate:
			typeof raw.upcomingInterviewDate === "string"
				? raw.upcomingInterviewDate
				: null,
		totalWeeklyMinutes: Number(raw.totalWeeklyMinutes ?? 0),
		updatedAt: String(raw.updatedAt ?? ""),
	};
}

export function mapBackendSprintWeekResponse(
	raw: Record<string, unknown>,
): SprintWeekResponse {
	const todayDate = String(
		raw.todayDate ??
			((raw.streak as Record<string, unknown> | undefined)?.effectiveAsOfDate as
				| string
				| undefined) ??
			"",
	);
	const weekRaw = (raw.week as Record<string, unknown>) ?? {};
	const prefsRaw = (raw.schedulePreferences as Record<string, unknown>) ?? {};
	const accessRaw = (raw.accessState as Record<string, unknown>) ?? {};
	const metricsRaw = (raw.metrics as Record<string, unknown>) ?? {};
	const scoringRaw = (raw.scoringSummary as Record<string, unknown>) ?? {};
	const pauseOverviewRaw = (raw.pauseOverview as Record<string, unknown>) ?? {};
	const eligibilityRaw =
		(raw.interviewEligibility as Record<string, unknown>) ?? {};
	const persRaw = (raw.personalization as Record<string, unknown>) ?? {};

	const days = Array.isArray(raw.days)
		? raw.days.map((d) => mapBackendSprintDayView(d as Record<string, unknown>))
		: [];

	const preferredStudyDays = Array.isArray(prefsRaw.preferredStudyDays)
		? prefsRaw.preferredStudyDays.map((d) => Number(d))
		: [1, 2, 3, 4, 5];
	const dailyMinutes = Number(prefsRaw.dailyMinutes ?? 45);
	const dailyMinuteOverrides = parseMinuteOverrides(
		prefsRaw.dailyMinuteOverrides as Record<string, number> | undefined,
	);
	const totalWeeklyMinutes =
		typeof prefsRaw.totalWeeklyMinutes === "number"
			? prefsRaw.totalWeeklyMinutes
			: preferredStudyDays.reduce(
					(sum, day) => sum + (dailyMinuteOverrides[day] ?? dailyMinutes),
					0,
				);

	const rawWhy = raw.whyThisSprint as Record<string, unknown> | null;
	const whyThisSprint: SprintWhyExplanation | null =
		rawWhy && typeof rawWhy === "object" && typeof rawWhy.summary === "string"
			? {
					summary: rawWhy.summary,
					reasons: Array.isArray(rawWhy.reasons)
						? rawWhy.reasons.filter((r): r is string => typeof r === "string")
						: [],
					evidenceSources: Array.isArray(rawWhy.evidenceSources)
						? rawWhy.evidenceSources.filter(
								(s): s is string => typeof s === "string",
							)
						: [],
				}
			: null;

	const streak = (raw.streak as StreakComputationResult) ?? {
		currentStreak: 0,
		longestStreak: 0,
		activeToday: false,
		lastActiveDate: null,
		effectiveAsOfDate: todayDate,
	};

	const rawPreMentor = scoringRaw.preMentorScore as
		| { value: number; max: 60; evidence?: string }
		| null
		| undefined;

	const rawPersTrack = (persRaw.careerTrack as Record<string, unknown>) ?? {};
	const rawPrioritySkills = Array.isArray(persRaw.priorityWeakSkills)
		? persRaw.priorityWeakSkills
		: [];

	const confirmedAppointments: SprintConfirmedAppointmentSummary[] =
		Array.isArray(raw.confirmedAppointments)
			? raw.confirmedAppointments.map((entry) => {
					const item = entry as Record<string, unknown>;
					return {
						id: String(item.id ?? item.interviewId ?? ""),
						interviewId:
							typeof item.interviewId === "string"
								? item.interviewId
								: undefined,
						calendarDate: String(item.calendarDate ?? ""),
						taskType:
							(item.taskType as SprintConfirmedAppointmentSummary["taskType"]) ??
							"peer_interview",
						title: String(item.title ?? "Scheduled Mock Interview"),
						scheduledTimeLabel: String(item.scheduledTimeLabel ?? ""),
						partnerOrMentorName:
							typeof item.partnerOrMentorName === "string"
								? item.partnerOrMentorName
								: undefined,
					};
				})
			: [];

	const recommendedNextActivity =
		raw.recommendedNextActivity &&
		typeof raw.recommendedNextActivity === "object"
			? mapBackendPlannedTask(
					raw.recommendedNextActivity as Record<string, unknown>,
				)
			: null;

	const availableWeekNumbers = Array.isArray(raw.availableWeekNumbers)
		? raw.availableWeekNumbers.map((w) => Number(w))
		: [Number(weekRaw.sprintWeekNumber ?? 1)];

	return {
		enrollmentId: String(raw.enrollmentId ?? ""),
		userId: String(raw.userId ?? ""),
		careerTrackSlug: String(raw.careerTrackSlug ?? rawPersTrack.slug ?? ""),
		careerTrackName: String(
			raw.careerTrackName ?? rawPersTrack.name ?? "Career Track",
		),
		timezone: "Asia/Dhaka",
		todayDate,
		hasGeneratedPlan: raw.hasGeneratedPlan === true,
		setupCompleted: raw.setupCompleted === true,
		hasPersistedDaysInWeek: raw.hasPersistedDaysInWeek === true,
		isReadOnly: raw.isReadOnly === true,
		availableWeekNumbers,
		maxNavigableWeek: Number(
			raw.maxNavigableWeek ?? Math.max(...availableWeekNumbers, 1),
		),
		week: {
			sprintWeekNumber: Number(weekRaw.sprintWeekNumber ?? 1),
			weekStartDate: String(weekRaw.weekStartDate ?? ""),
			weekEndDate: String(weekRaw.weekEndDate ?? ""),
			isCurrentWeek: weekRaw.isCurrentWeek === true,
		},
		schedulePreferences: {
			weeklyStudyDays: Number(
				prefsRaw.weeklyStudyDays ?? preferredStudyDays.length,
			),
			preferredStudyDays,
			dailyMinutes,
			dailyMinuteOverrides,
			totalWeeklyMinutes,
			preferredPace: (prefsRaw.preferredPace as PreparationPace) ?? "standard",
			weeklyHours: "5_10",
			preferredSchedule: "flexible",
			preparationPreferences: [],
			preparationGoal:
				(prefsRaw.preparationGoal as SprintPreparationGoal) ?? "balanced",
			upcomingInterviewDate:
				typeof prefsRaw.upcomingInterviewDate === "string"
					? prefsRaw.upcomingInterviewDate
					: null,
			goals: typeof prefsRaw.goals === "string" ? prefsRaw.goals : null,
		},
		pendingNextWeekSchedule: mapPendingScheduleChange(
			raw.pendingNextWeekSchedule as Record<string, unknown> | null,
		),
		accessState: {
			accessTier: (accessRaw.accessTier as AccessTier) ?? "free",
			status: (accessRaw.status as EnrollmentStatus) ?? "active",
			hasActivePaidPass: accessRaw.hasActivePaidPass === true,
			isPassExpired: accessRaw.isPassExpired === true,
			passStartedAt:
				typeof accessRaw.passStartedAt === "string"
					? accessRaw.passStartedAt
					: null,
			passExpiresAt:
				typeof accessRaw.passExpiresAt === "string"
					? accessRaw.passExpiresAt
					: null,
			mockInterviewUnlocked: accessRaw.mockInterviewUnlocked === true,
			diagnosticCompleted: accessRaw.diagnosticCompleted === true,
		},
		streak,
		activeDayMinMinutes: Number(raw.activeDayMinMinutes ?? 20),
		metrics: {
			totalDays: Number(metricsRaw.totalDays ?? days.length),
			plannedDaysCount: Number(metricsRaw.plannedDaysCount ?? 0),
			restDaysCount: Number(metricsRaw.restDaysCount ?? 0),
			pausedDaysCount: Number(metricsRaw.pausedDaysCount ?? 0),
			pendingPauseDaysCount: Number(metricsRaw.pendingPauseDaysCount ?? 0),
			activeDaysCount: Number(metricsRaw.activeDaysCount ?? 0),
			totalPlannedMinutes: Number(metricsRaw.totalPlannedMinutes ?? 0),
			totalFocusedMinutes: Number(metricsRaw.totalFocusedMinutes ?? 0),
			totalTasksCount: Number(metricsRaw.totalTasksCount ?? 0),
			completedTasksCount: Number(metricsRaw.completedTasksCount ?? 0),
			taskCompletionRatePercent: Number(
				metricsRaw.taskCompletionRatePercent ?? 0,
			),
		},
		scoringSummary: {
			sprintTaskCompletionPercent: Number(
				scoringRaw.sprintTaskCompletionPercent ??
					metricsRaw.taskCompletionRatePercent ??
					0,
			),
			activePreparationDaysCount: Number(
				scoringRaw.activePreparationDaysCount ??
					metricsRaw.activeDaysCount ??
					0,
			),
			currentStreak: Number(scoringRaw.currentStreak ?? streak.currentStreak),
			longestStreak: Number(scoringRaw.longestStreak ?? streak.longestStreak),
			consistencyPercent:
				typeof scoringRaw.consistencyPercent === "number"
					? scoringRaw.consistencyPercent
					: null,
			consistencyNote: "",
			masteryPercent:
				typeof scoringRaw.masteryPercent === "number"
					? scoringRaw.masteryPercent
					: null,
			masteryNote: "",
			xpTotal: Number(scoringRaw.xpTotal ?? 0),
			preMentorScore: rawPreMentor
				? {
						value: Number(rawPreMentor.value),
						max: 60,
						evidence: rawPreMentor.evidence ?? "",
					}
				: null,
			readinessScore:
				typeof scoringRaw.readinessScore === "number"
					? scoringRaw.readinessScore
					: null,
			readinessNote: "",
			decaySuspendedByPassExpiry:
				scoringRaw.decaySuspendedByPassExpiry === true,
		},
		days,
		pauseQuotas: mapBackendPauseQuotaSummary(
			(raw.pauseQuotas as Record<string, unknown>) ?? {},
			todayDate,
		),
		pauseOverview: {
			activePause: pauseOverviewRaw.activePause
				? mapBackendPauseRecord(
						pauseOverviewRaw.activePause as Record<string, unknown>,
					)
				: null,
			scheduledPauses: Array.isArray(pauseOverviewRaw.scheduledPauses)
				? pauseOverviewRaw.scheduledPauses.map((p) =>
						mapBackendPauseRecord(p as Record<string, unknown>),
					)
				: [],
			pendingApprovalPauses: Array.isArray(
				pauseOverviewRaw.pendingApprovalPauses,
			)
				? pauseOverviewRaw.pendingApprovalPauses.map((p) =>
						mapBackendPauseRecord(p as Record<string, unknown>),
					)
				: [],
			recentPauses: Array.isArray(pauseOverviewRaw.recentPauses)
				? pauseOverviewRaw.recentPauses.map((p) =>
						mapBackendPauseRecord(p as Record<string, unknown>),
					)
				: [],
		},
		personalization: {
			careerTrack: {
				slug: String(rawPersTrack.slug ?? raw.careerTrackSlug ?? ""),
				name: String(
					rawPersTrack.name ?? raw.careerTrackName ?? "Career Track",
				),
			},
			diagnosticCompleted:
				persRaw.diagnosticCompleted === true ||
				accessRaw.diagnosticCompleted === true,
			diagnosticWeakConcepts: Array.isArray(persRaw.diagnosticWeakConcepts)
				? (persRaw.diagnosticWeakConcepts as string[])
				: [],
			diagnosticPriorities: Array.isArray(persRaw.diagnosticPriorities)
				? (persRaw.diagnosticPriorities as string[])
				: [],
			priorityWeakSkills: rawPrioritySkills.map((s) => {
				const skill = s as Record<string, unknown>;
				return {
					skillId: String(skill.skillNodeId ?? skill.skillId ?? ""),
					name: String(skill.name ?? ""),
					proficiency: String(skill.status ?? skill.proficiency ?? ""),
					estimate:
						typeof skill.masteryScore === "number"
							? skill.masteryScore
							: typeof skill.estimate === "number"
								? skill.estimate
								: null,
				};
			}),
			preferredStudyDays,
			preferredPace: (prefsRaw.preferredPace as PreparationPace) ?? "standard",
			weeklyHours: "5_10",
			mandatoryAssessmentsPreserved: true,
			professionalMockInterviewUnlocked:
				persRaw.professionalMockInterviewUnlocked === true ||
				accessRaw.mockInterviewUnlocked === true,
		},
		whyThisSprint,
		recommendedNextActivity,
		latestGeneration:
			(raw.latestGeneration as SprintGenerationDto | null | undefined) ?? null,
		generation:
			(raw.generation as SprintGenerationDto | null | undefined) ?? null,
		interviewEligibility: {
			canIncludePeerInterview: eligibilityRaw.canIncludePeerInterview === true,
			canIncludeProInterview: eligibilityRaw.canIncludeProInterview === true,
			preMentorScoreUnrounded: Number(
				eligibilityRaw.preMentorScoreUnrounded ?? 0,
			),
			requiredPreMentorScore: Number(
				eligibilityRaw.requiredPreMentorScore ?? 51,
			),
			requiredCheckpointsPassed: Number(
				eligibilityRaw.requiredCheckpointsPassed ?? 0,
			),
			requiredCheckpointsTotal: Number(
				eligibilityRaw.requiredCheckpointsTotal ?? 0,
			),
			proInterviewBookedThisWeek:
				eligibilityRaw.proInterviewBookedThisWeek === true,
		},
		confirmedAppointments,
		nextAvailablePreparationDate:
			typeof raw.nextAvailablePreparationDate === "string"
				? raw.nextAvailablePreparationDate
				: null,
		aiCoachAdjustmentHook: {
			available: false,
			lastAdjustedAt: null,
			note: null,
		},
		generationMeta: raw.generationMeta as SprintWeekResponse["generationMeta"],
	};
}

export function mapBackendUpdateSprintScheduleResult(
	raw: Record<string, unknown>,
): UpdateSprintScheduleResult {
	const rawConflicts = Array.isArray(raw.conflicts) ? raw.conflicts : [];
	const conflicts: ScheduleConflictNotice[] = rawConflicts.map((item) => {
		const c = item as Record<string, unknown>;
		return {
			interviewId:
				typeof c.interviewId === "string" ? c.interviewId : undefined,
			interviewType: c.interviewType as "peer" | "professional" | undefined,
			calendarDate: String(c.calendarDate ?? c.scheduledDate ?? ""),
			scheduledDate:
				typeof c.scheduledDate === "string" ? c.scheduledDate : undefined,
			title: String(c.title ?? "Confirmed Mock Interview"),
			scheduledTimeLabel: String(
				c.scheduledTimeLabel ?? c.scheduledTimeRange ?? "",
			),
			reason: c.reason as "DAY_MARKED_REST" | "DAY_BUDGET_REDUCED" | undefined,
			message: String(c.message ?? ""),
		};
	});

	return {
		enrollmentId: String(raw.enrollmentId ?? ""),
		scopeApplied:
			raw.scopeApplied as UpdateSprintScheduleResult["scopeApplied"],
		intakeProfile:
			(raw.intakeProfile as IntakeProfile) ?? ({} as IntakeProfile),
		mandatoryAssessmentsPreserved: true,
		passExpiresAtUnchanged: true,
		currentWeekUpdated: raw.currentWeekUpdated === true,
		nextWeekUpdated: raw.nextWeekUpdated === true,
		pendingNextWeekSchedule: mapPendingScheduleChange(
			raw.pendingNextWeekSchedule as Record<string, unknown> | null,
		),
		conflicts,
		currentWeekSprint: mapBackendSprintWeekResponse(
			(raw.currentWeekSprint as Record<string, unknown>) ?? {},
		),
	};
}

export function mapBackendDeclareSelfPauseResult(
	raw: Record<string, unknown>,
): DeclareSelfPauseResult {
	return {
		enrollmentId: String(raw.enrollmentId ?? ""),
		dayType: (raw.dayType as SelfDeclaredPauseDayType) ?? "exam_pause",
		pauseStatus: "self_declared",
		startDate: String(raw.startDate ?? ""),
		endDate: String(raw.endDate ?? ""),
		resumeDate: String(raw.resumeDate ?? ""),
		calendarDays: Number(raw.calendarDays ?? 1),
		preparationDays: Number(raw.preparationDays ?? 0),
		affectedDates: Array.isArray(raw.affectedDates)
			? (raw.affectedDates as string[])
			: [],
		passExpiresAtUnchanged: true,
		passExpiresAt:
			typeof raw.passExpiresAt === "string" ? raw.passExpiresAt : null,
		streak: raw.streak as StreakComputationResult,
		pauseQuotas: mapBackendPauseQuotaSummary(
			(raw.pauseQuotas as Record<string, unknown>) ?? {},
		),
		days: Array.isArray(raw.days)
			? raw.days.map((d) =>
					mapBackendSprintDayView(d as Record<string, unknown>),
				)
			: [],
		pauseRecord: mapBackendPauseRecord(
			(raw.pauseRecord as Record<string, unknown>) ?? {},
		),
	};
}

export function mapBackendCancelSelfPauseResult(
	raw: Record<string, unknown>,
): CancelSelfPauseResult {
	return {
		enrollmentId: String(raw.enrollmentId ?? ""),
		calendarDate: String(raw.calendarDate ?? ""),
		previousDayType: (raw.previousDayType as SprintDayType) ?? "rest",
		day: mapBackendSprintDayView((raw.day as Record<string, unknown>) ?? {}),
		streak: raw.streak as StreakComputationResult,
		pauseQuotas: mapBackendPauseQuotaSummary(
			(raw.pauseQuotas as Record<string, unknown>) ?? {},
		),
	};
}

export function mapBackendSubmitExtendedPauseResult(
	raw: Record<string, unknown>,
): SubmitExtendedPauseResult {
	return {
		reviewRequest: raw.reviewRequest as ExtendedPauseRequestView,
		affectedDays: Array.isArray(raw.affectedDays)
			? raw.affectedDays.map((d) =>
					mapBackendSprintDayView(d as Record<string, unknown>),
				)
			: [],
		pauseRecord: mapBackendPauseRecord(
			(raw.pauseRecord as Record<string, unknown>) ?? {},
		),
		passExpiresAtUnchanged: true,
		passExpiresAt:
			typeof raw.passExpiresAt === "string" ? raw.passExpiresAt : null,
		policyNotice: String(raw.policyNotice ?? ""),
	};
}

export function mapBackendResumePreparationResult(
	raw: Record<string, unknown>,
): ResumePreparationResult {
	return {
		enrollmentId: String(raw.enrollmentId ?? ""),
		resumedOnDate: String(raw.resumedOnDate ?? ""),
		restoredDates: Array.isArray(raw.restoredDates)
			? (raw.restoredDates as string[])
			: [],
		pauseRecord: raw.pauseRecord
			? mapBackendPauseRecord(raw.pauseRecord as Record<string, unknown>)
			: null,
		passExpiresAtUnchanged: true,
		passExpiresAt:
			typeof raw.passExpiresAt === "string" ? raw.passExpiresAt : null,
		streak: raw.streak as StreakComputationResult | undefined,
		pauseQuotas: raw.pauseQuotas
			? mapBackendPauseQuotaSummary(raw.pauseQuotas as Record<string, unknown>)
			: undefined,
		currentWeekSprint: raw.currentWeekSprint
			? mapBackendSprintWeekResponse(
					raw.currentWeekSprint as Record<string, unknown>,
				)
			: undefined,
	};
}

export function mapBackendLogActivityResult(
	raw: Record<string, unknown>,
): RecordPreparationActivityResult {
	return {
		enrollmentId: String(raw.enrollmentId ?? ""),
		calendarDate: String(raw.calendarDate ?? ""),
		sprintDay: mapBackendSprintDayView(
			(raw.sprintDay as Record<string, unknown>) ?? {},
		),
		activeDayMinMinutes: Number(raw.activeDayMinMinutes ?? 20),
		addedFocusedMinutes: Number(raw.addedFocusedMinutes ?? 0),
		completedTask: raw.completedTask
			? mapBackendPlannedTask(raw.completedTask as Record<string, unknown>)
			: null,
		isActiveDay: raw.isActiveDay === true,
		newlyQualifiedActiveDay: raw.newlyQualifiedActiveDay === true,
		qualificationReason:
			(raw.qualificationReason as RecordPreparationActivityResult["qualificationReason"]) ??
			"not_yet_qualified",
		activeDayLedgerEntryId:
			typeof raw.activeDayLedgerEntryId === "string"
				? raw.activeDayLedgerEntryId
				: null,
		streak: raw.streak as StreakComputationResult,
	};
}

import type { CareerTrackSummary } from "@/api/contracts/career-track";
import type { DiagnosticStatusSummary } from "@/api/contracts/learner/diagnostic";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	PlannedTaskType,
	PreparationScoringSummary,
	SprintWeekSummaryMetrics,
	StreakComputationResult,
} from "@/api/contracts/learner/sprint";
import type {
	EnrollmentSubscriptionStatus,
	LearnerBatchView,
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

export interface LearnerJourney {
	learner: Learner;
	stage: LearnerStage;
	enrollment: Enrollment | null;
	careerTrack: CareerTrackSummary | null;
	diagnostic: DiagnosticStatusSummary;
	subscription: EnrollmentSubscriptionStatus | null;
	batch: LearnerBatchView | null;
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

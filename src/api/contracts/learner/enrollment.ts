export type AccessTier = "free" | "paid_pass";

export type EnrollmentStatus = "active" | "expired" | "completed";

export type EducationLevel =
	| "secondary"
	| "higher_secondary"
	| "diploma"
	| "bachelors"
	| "masters"
	| "other";

export type CurrentStatus =
	| "student"
	| "recent_graduate"
	| "job_seeker"
	| "employed_non_tech"
	| "employed_tech"
	| "career_switcher";

export type WeeklyHours = "under_5" | "5_10" | "10_15" | "15_plus";

export type StudySchedule =
	| "weekday_mornings"
	| "weekday_evenings"
	| "weekends"
	| "flexible";

export type PreparationPace = "relaxed" | "standard" | "intensive";

export type SprintPreparationGoal =
	| "balanced"
	| "fundamentals"
	| "problem_solving"
	| "interview_performance"
	| "upcoming_interview";

export interface IntakeProfile {
	/** Free-text educational background captured during onboarding (e.g. "BSc in Computer Science"). */
	educationalBackground?: string;
	educationLevel: EducationLevel;
	institution?: string;
	fieldOfStudy?: string;
	currentStatus: CurrentStatus;
	technicalSkills: string[];
	previousTraining?: string;
	experience?: string;
	weeklyHours: WeeklyHours;
	preferredSchedule: StudySchedule;
	preparationPreferences: string[];
	/** Aligned with backend `intake_profile` for weekly Sprint scheduling. */
	weeklyStudyDays?: number;
	/** ISO weekdays (1 = Monday .. 7 = Sunday). */
	preferredStudyDays?: number[];
	preferredPace?: PreparationPace;
	/** Default preparation minutes per selected day (e.g. 45). */
	dailyMinutes?: number;
	/** Per-weekday minute overrides keyed by ISO weekday (1 = Monday .. 7 = Sunday). */
	dailyMinuteOverrides?: Partial<Record<number, number>>;
	/** Structured Sprint preparation goal selection. */
	preparationGoal?: SprintPreparationGoal;
	/** Optional target interview date (YYYY-MM-DD, Asia/Dhaka) when goal is `upcoming_interview`. */
	upcomingInterviewDate?: string | null;
	targetRole?: string;
	goals?: string;
}

export interface CvUploadMetadata {
	fileName: string;
	fileSize: number;
	mimeType: string;
	uploadedAt: string;
	/** Temporary storage expiry. Derived from configurable retention settings. */
	expiresAt: string | null;
}

export interface OnboardingProgress {
	careerTrackSelectedAt: string | null;
	profileCompletedAt: string | null;
	cvUploadedAt: string | null;
}

export interface Enrollment {
	id: string;
	learnerId: string;
	careerTrackSlug: string;
	accessTier: AccessTier;
	status: EnrollmentStatus;
	enrolledAt: string;
	onboarding: OnboardingProgress;
	intakeProfile: IntakeProfile | null;
	/** Unvalidated values autosaved while the profile step is incomplete. */
	intakeDraft: Partial<IntakeProfile> | null;
	cv: CvUploadMetadata | null;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	batchId?: string | null;
	batchJoinedAt?: string | null;
	mockInterviewUnlocked?: boolean;
	verifiedJobsUnlocked?: boolean;
	verifiedJobsEverUnlocked?: boolean;
	currentStreak?: number;
	longestStreak?: number;
	xpTotal?: number;
	preMentorScore?: number;
	mentorScore?: number | null;
	readinessScore?: number;
	completedProInterviewsInPass?: number;
	activeReadinessPassportsCount?: number;
	achievementsCount?: number;
}

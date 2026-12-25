import {
	type CareerTrackIcon,
	normalizeCareerTrackIcon,
} from "@/api/contracts/career-track";
import type { DiagnosticCvComparison } from "@/api/contracts/learner/diagnostic";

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
	| "weak_areas"
	| "fundamentals"
	| "problem_solving"
	| "interview_performance"
	| "upcoming_interview";

export interface EnrollmentCareerTrackSummary {
	id: string;
	name: string;
	title: string;
	slug: string;
	category: string;
	icon: CareerTrackIcon;
	level: string;
	isActive: boolean;
}

export type CareerTrackSelector =
	| { careerTrackSlug: string; careerTrackId?: never }
	| { careerTrackId: string; careerTrackSlug?: never };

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
	accessMode?: "authenticated" | "sandbox" | "public_legacy" | null;
	extractionStatus?: "extracted" | "unavailable" | null;
	isExpired?: boolean;
}

export interface DiagnosticCvMetadata {
	fileName: string;
	fileSize: number | null;
	mimeType: string | null;
	uploadedAt: string;
	expiresAt: string;
	accessMode: "authenticated" | "sandbox" | "public_legacy" | null;
	extractionStatus?: "extracted" | "unavailable" | null;
	isExpired?: boolean;
}

export interface UploadDiagnosticCvResult {
	enrollmentId: string;
	cv: DiagnosticCvMetadata;
	cvAsset: BackendCvAsset;
	onboardingState: OnboardingProgress;
	replacedPreviousCv: boolean;
	extractedPlainTextCached: boolean;
	cvComparison?: DiagnosticCvComparison;
	reportCvRefreshed?: boolean;
}

export interface GetDiagnosticCvResult {
	enrollmentId: string;
	cv: DiagnosticCvMetadata | null;
	downloadUrl?: string;
	downloadUrlExpiresAt?: string;
	onboardingState: OnboardingProgress;
	/** Present only when known from a live upload response or server metadata; never inferred or persisted in browser storage. */
	extractedPlainTextCached?: boolean;
}

export interface DeleteDiagnosticCvResult {
	enrollmentId: string;
	deleted: boolean;
	removedFileName: string;
	onboardingState: OnboardingProgress;
}

export interface OnboardingProgress {
	careerTrackSelectedAt: string | null;
	profileCompletedAt: string | null;
	cvUploadedAt: string | null;
}

export interface Enrollment {
	id: string;
	learnerId: string;
	careerTrackId?: string;
	careerTrackSlug: string;
	careerTrack?: EnrollmentCareerTrackSummary | null;
	accessTier: AccessTier;
	status: EnrollmentStatus;
	enrolledAt: string;
	onboarding: OnboardingProgress;
	profileCompleted?: boolean;
	intakeProfile: IntakeProfile | null;
	/** Unvalidated values autosaved while the profile step is incomplete. */
	intakeDraft: Partial<IntakeProfile> | null;
	cv: CvUploadMetadata | null;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	sprintSetupCompletedAt?: string | null;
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

/* -------------------------------------------------------------------------- */
/* Backend REST DTOs & mappers (`/api/v1/enrollments`)                        */
/* -------------------------------------------------------------------------- */

export interface BackendIntakeProfile {
	targetRole?: string;
	weeklyStudyDays?: number;
	preferredPace?: PreparationPace;
	selfReportedSkills?: string[];
	goals?: string;
	educationalBackground?: string;
	educationLevel?: string;
	institution?: string;
	fieldOfStudy?: string;
	currentStatus?: string;
	technicalSkills?: string[];
	previousTraining?: string;
	experience?: string;
	weeklyHours?: string;
	preferredSchedule?: string;
	preferredStudyDays?: number[];
	dailyMinutes?: number;
	dailyMinuteOverrides?: Record<string, number>;
	preparationGoal?: SprintPreparationGoal;
	upcomingInterviewDate?: string | null;
	preparationPreferences?: string[];
}

export interface BackendCvAsset {
	cloudinaryPublicId?: string;
	url?: string;
	fileName: string;
	fileSize?: number;
	fileSha256?: string;
	mimeType?: string;
	accessMode?: "authenticated" | "sandbox" | "public_legacy";
	extractionStatus?: "extracted" | "unavailable";
	uploadedAt: string;
	expiresAt: string;
}

export interface BackendEnrollmentCareerTrack {
	id: string;
	name: string;
	title?: string;
	slug: string;
	category: string;
	icon: string;
	level: string;
	isActive: boolean;
}

export interface BackendEnrichedEnrollment {
	id: string;
	userId: string;
	careerTrackId: string;
	batchId: string | null;
	batchJoinedAt?: string | null;
	accessTier: AccessTier;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	sprintSetupCompletedAt?: string | null;
	status: EnrollmentStatus;
	intakeProfile: BackendIntakeProfile | null;
	intakeDraft?: Partial<BackendIntakeProfile> | null;
	onboardingState?: {
		careerTrackSelectedAt: string | null;
		profileCompletedAt: string | null;
		cvUploadedAt: string | null;
	} | null;
	profileCompleted?: boolean;
	preMentorScore?: string | number;
	mentorScore?: string | number | null;
	readinessScore?: string | number;
	mockInterviewUnlocked?: boolean;
	verifiedJobsUnlocked?: boolean;
	verifiedJobsEverUnlocked?: boolean;
	xpTotal?: number;
	currentStreak?: number;
	longestStreak?: number;
	cvAsset?: BackendCvAsset | null;
	careerTrack?: BackendEnrollmentCareerTrack | null;
	createdAt: string;
	updatedAt?: string;
}

const VALID_EDUCATION_LEVELS: ReadonlySet<EducationLevel> = new Set([
	"secondary",
	"higher_secondary",
	"diploma",
	"bachelors",
	"masters",
	"other",
]);

const VALID_CURRENT_STATUSES: ReadonlySet<CurrentStatus> = new Set([
	"student",
	"recent_graduate",
	"job_seeker",
	"employed_non_tech",
	"employed_tech",
	"career_switcher",
]);

const VALID_WEEKLY_HOURS: ReadonlySet<WeeklyHours> = new Set([
	"under_5",
	"5_10",
	"10_15",
	"15_plus",
]);

const VALID_STUDY_SCHEDULES: ReadonlySet<StudySchedule> = new Set([
	"weekday_mornings",
	"weekday_evenings",
	"weekends",
	"flexible",
]);

function parseOptionalNumber(
	value: string | number | null | undefined,
): number | undefined {
	if (value === null || value === undefined) return undefined;
	const parsed = typeof value === "number" ? value : Number(value);
	return Number.isFinite(parsed) ? parsed : undefined;
}

function mapOverridesRecord(
	raw: Record<string, number> | undefined,
): Partial<Record<number, number>> | undefined {
	if (!raw) return undefined;
	const mapped: Partial<Record<number, number>> = {};
	for (const [key, value] of Object.entries(raw)) {
		const day = Number(key);
		if (Number.isInteger(day) && day >= 1 && day <= 7) {
			mapped[day] = value;
		}
	}
	return mapped;
}

function mapBackendIntakeProfile(
	raw: BackendIntakeProfile | null | undefined,
	completed: boolean,
): IntakeProfile | null {
	if (!raw || !completed) return null;

	const educationLevel = VALID_EDUCATION_LEVELS.has(
		raw.educationLevel as EducationLevel,
	)
		? (raw.educationLevel as EducationLevel)
		: "bachelors";
	const currentStatus = VALID_CURRENT_STATUSES.has(
		raw.currentStatus as CurrentStatus,
	)
		? (raw.currentStatus as CurrentStatus)
		: "recent_graduate";
	const weeklyHours = VALID_WEEKLY_HOURS.has(raw.weeklyHours as WeeklyHours)
		? (raw.weeklyHours as WeeklyHours)
		: "10_15";
	const preferredSchedule = VALID_STUDY_SCHEDULES.has(
		raw.preferredSchedule as StudySchedule,
	)
		? (raw.preferredSchedule as StudySchedule)
		: "flexible";

	return {
		educationalBackground: raw.educationalBackground,
		educationLevel,
		institution: raw.institution,
		fieldOfStudy: raw.fieldOfStudy,
		currentStatus,
		technicalSkills: Array.isArray(raw.technicalSkills)
			? raw.technicalSkills
			: Array.isArray(raw.selfReportedSkills)
				? raw.selfReportedSkills
				: [],
		previousTraining: raw.previousTraining,
		experience: raw.experience,
		weeklyHours,
		preferredSchedule,
		preparationPreferences: Array.isArray(raw.preparationPreferences)
			? raw.preparationPreferences
			: [],
		weeklyStudyDays: raw.weeklyStudyDays,
		preferredStudyDays: raw.preferredStudyDays,
		preferredPace: raw.preferredPace,
		dailyMinutes: raw.dailyMinutes,
		dailyMinuteOverrides: mapOverridesRecord(raw.dailyMinuteOverrides),
		preparationGoal: raw.preparationGoal,
		upcomingInterviewDate: raw.upcomingInterviewDate,
		targetRole: raw.targetRole,
		goals: raw.goals,
	};
}

function mapBackendIntakeDraft(
	raw: Partial<BackendIntakeProfile> | null | undefined,
): Partial<IntakeProfile> | null {
	if (!raw || Object.keys(raw).length === 0) return null;

	return {
		educationalBackground: raw.educationalBackground,
		institution: raw.institution,
		fieldOfStudy: raw.fieldOfStudy,
		technicalSkills: Array.isArray(raw.technicalSkills)
			? raw.technicalSkills
			: Array.isArray(raw.selfReportedSkills)
				? raw.selfReportedSkills
				: undefined,
		previousTraining: raw.previousTraining,
		experience: raw.experience,
		weeklyStudyDays: raw.weeklyStudyDays,
		preferredStudyDays: raw.preferredStudyDays,
		preferredPace: raw.preferredPace,
		preparationPreferences: raw.preparationPreferences,
		targetRole: raw.targetRole,
		goals: raw.goals,
		...(VALID_EDUCATION_LEVELS.has(raw.educationLevel as EducationLevel)
			? { educationLevel: raw.educationLevel as EducationLevel }
			: {}),
		...(VALID_CURRENT_STATUSES.has(raw.currentStatus as CurrentStatus)
			? { currentStatus: raw.currentStatus as CurrentStatus }
			: {}),
		...(VALID_WEEKLY_HOURS.has(raw.weeklyHours as WeeklyHours)
			? { weeklyHours: raw.weeklyHours as WeeklyHours }
			: {}),
		...(VALID_STUDY_SCHEDULES.has(raw.preferredSchedule as StudySchedule)
			? { preferredSchedule: raw.preferredSchedule as StudySchedule }
			: {}),
	};
}

export function mapBackendEnrollment(
	raw: BackendEnrichedEnrollment,
): Enrollment {
	const onboarding: OnboardingProgress = {
		careerTrackSelectedAt:
			raw.onboardingState?.careerTrackSelectedAt ?? raw.createdAt,
		profileCompletedAt: raw.onboardingState?.profileCompletedAt ?? null,
		cvUploadedAt:
			raw.onboardingState?.cvUploadedAt ?? raw.cvAsset?.uploadedAt ?? null,
	};
	const profileCompleted =
		raw.profileCompleted ?? Boolean(onboarding.profileCompletedAt);

	const careerTrack: EnrollmentCareerTrackSummary | null = raw.careerTrack
		? {
				id: raw.careerTrack.id,
				name: raw.careerTrack.name,
				title: raw.careerTrack.title || raw.careerTrack.name,
				slug: raw.careerTrack.slug,
				category: raw.careerTrack.category,
				icon: normalizeCareerTrackIcon(raw.careerTrack.icon),
				level: raw.careerTrack.level,
				isActive: raw.careerTrack.isActive,
			}
		: null;

	const cv: CvUploadMetadata | null = raw.cvAsset
		? {
				fileName: raw.cvAsset.fileName,
				fileSize: raw.cvAsset.fileSize ?? 0,
				mimeType: raw.cvAsset.mimeType ?? "",
				uploadedAt: raw.cvAsset.uploadedAt,
				expiresAt: raw.cvAsset.expiresAt ?? null,
				accessMode: raw.cvAsset.accessMode ?? null,
				extractionStatus: raw.cvAsset.extractionStatus ?? null,
				isExpired: raw.cvAsset.expiresAt
					? new Date(raw.cvAsset.expiresAt).getTime() <= Date.now()
					: false,
			}
		: null;

	return {
		id: raw.id,
		learnerId: raw.userId,
		careerTrackId: raw.careerTrackId,
		careerTrackSlug: careerTrack?.slug ?? "",
		careerTrack,
		accessTier: raw.accessTier,
		status: raw.status,
		enrolledAt: raw.createdAt,
		onboarding,
		profileCompleted,
		intakeProfile: mapBackendIntakeProfile(raw.intakeProfile, profileCompleted),
		intakeDraft: mapBackendIntakeDraft(raw.intakeDraft),
		cv,
		passStartedAt: raw.passStartedAt ?? null,
		passExpiresAt: raw.passExpiresAt ?? null,
		sprintSetupCompletedAt: raw.sprintSetupCompletedAt ?? null,
		batchId: raw.batchId ?? null,
		batchJoinedAt: raw.batchJoinedAt ?? null,
		mockInterviewUnlocked: raw.mockInterviewUnlocked,
		verifiedJobsUnlocked: raw.verifiedJobsUnlocked,
		verifiedJobsEverUnlocked: raw.verifiedJobsEverUnlocked,
		currentStreak: raw.currentStreak,
		longestStreak: raw.longestStreak,
		xpTotal: raw.xpTotal,
		preMentorScore: parseOptionalNumber(raw.preMentorScore),
		mentorScore:
			raw.mentorScore === null
				? null
				: (parseOptionalNumber(raw.mentorScore) ?? null),
		readinessScore: parseOptionalNumber(raw.readinessScore),
	};
}

/**
 * Selects the learner's primary enrollment using the same precedence as
 * backend `getLearnerJourney`: most recently updated `active` enrollment first,
 * falling back to the most recent enrollment overall.
 */
export function selectPrimaryEnrollment(
	items: readonly Enrollment[],
): Enrollment | null {
	if (items.length === 0) return null;
	return items.find((item) => item.status === "active") ?? items[0] ?? null;
}

/* -------------------------------------------------------------------------- */
/* Strict payload builders for Group 03 (`intake-profile` endpoints)          */
/* -------------------------------------------------------------------------- */

export interface SaveIntakeDraftPayload {
	educationalBackground?: string;
	technicalSkills?: string[];
	previousTraining?: string;
	experience?: string;
	educationLevel?: string;
	institution?: string;
	fieldOfStudy?: string;
	currentStatus?: string;
	weeklyHours?: string;
	preferredSchedule?: string;
	weeklyStudyDays?: number;
	preferredStudyDays?: number[];
	preferredPace?: PreparationPace;
	preparationPreferences?: string[];
	selfReportedSkills?: string[];
	targetRole?: string;
	goals?: string;
}

export interface CompleteIntakeProfilePayload {
	educationalBackground: string;
	technicalSkills: string[];
	previousTraining?: string | null;
	experience?: string | null;
	educationLevel?: string | null;
	institution?: string | null;
	fieldOfStudy?: string | null;
	currentStatus?: string | null;
	weeklyHours?: string | null;
	preferredSchedule?: string | null;
	weeklyStudyDays?: number;
	preferredStudyDays?: number[];
	preferredPace?: PreparationPace;
	preparationPreferences?: string[];
	targetRole?: string | null;
	goals?: string | null;
}

export interface UpdateIntakeProfilePayload {
	targetRole?: string | null;
	weeklyStudyDays?: number;
	preferredPace?: PreparationPace;
	selfReportedSkills?: string[];
	goals?: string | null;
	educationalBackground?: string | null;
	technicalSkills?: string[];
	previousTraining?: string | null;
	experience?: string | null;
	educationLevel?: string | null;
	institution?: string | null;
	fieldOfStudy?: string | null;
	currentStatus?: string | null;
	weeklyHours?: string | null;
	preferredSchedule?: string | null;
	preferredStudyDays?: number[];
	preparationPreferences?: string[];
}

function normalizeOptionalString(
	value: string | null | undefined,
): string | null | undefined {
	if (value === undefined) return undefined;
	if (value === null) return null;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : null;
}

function normalizeMin2OptionalString(
	value: string | null | undefined,
): string | null | undefined {
	const normalized = normalizeOptionalString(value);
	if (normalized === null || normalized === undefined) return normalized;
	return normalized.length >= 2 ? normalized : undefined;
}

/**
 * Strips non-schema fields so `PATCH /api/v1/enrollments/:id/intake-profile/draft`
 * satisfies backend `saveIntakeDraftSchema.strict()`.
 */
export function buildSaveIntakeDraftPayload(
	draft: Partial<IntakeProfile>,
): SaveIntakeDraftPayload {
	const payload: SaveIntakeDraftPayload = {};

	if (draft.educationalBackground !== undefined) {
		payload.educationalBackground = draft.educationalBackground.slice(0, 160);
	}
	if (draft.technicalSkills !== undefined) {
		payload.technicalSkills = draft.technicalSkills
			.map((s) => s.trim())
			.filter(Boolean)
			.slice(0, 20);
	}
	if (draft.previousTraining !== undefined) {
		payload.previousTraining = draft.previousTraining.slice(0, 600);
	}
	if (draft.experience !== undefined) {
		payload.experience = draft.experience.slice(0, 1000);
	}
	if (draft.educationLevel !== undefined) {
		payload.educationLevel = draft.educationLevel;
	}
	if (draft.institution !== undefined) {
		payload.institution = draft.institution.trim().slice(0, 200);
	}
	if (draft.fieldOfStudy !== undefined) {
		payload.fieldOfStudy = draft.fieldOfStudy.trim().slice(0, 160);
	}
	if (draft.currentStatus !== undefined) {
		payload.currentStatus = draft.currentStatus;
	}
	if (draft.weeklyHours !== undefined) {
		payload.weeklyHours = draft.weeklyHours;
	}
	if (draft.preferredSchedule !== undefined) {
		payload.preferredSchedule = draft.preferredSchedule;
	}
	if (draft.weeklyStudyDays !== undefined) {
		payload.weeklyStudyDays = draft.weeklyStudyDays;
	}
	if (draft.preferredStudyDays !== undefined) {
		payload.preferredStudyDays = draft.preferredStudyDays;
	}
	if (draft.preferredPace !== undefined) {
		payload.preferredPace = draft.preferredPace;
	}
	if (draft.preparationPreferences !== undefined) {
		payload.preparationPreferences = draft.preparationPreferences
			.map((p) => p.trim())
			.filter(Boolean)
			.slice(0, 15);
	}
	if (draft.targetRole !== undefined) {
		payload.targetRole = draft.targetRole.slice(0, 160);
	}
	if (draft.goals !== undefined) {
		payload.goals = draft.goals.slice(0, 1000);
	}

	return payload;
}

/**
 * Builds a strict payload for `PUT /api/v1/enrollments/:id/intake-profile`
 * matching backend `completeIntakeProfileSchema.strict()`.
 */
export function buildCompleteIntakeProfilePayload(
	profile: IntakeProfile,
): CompleteIntakeProfilePayload {
	const educationalBackground = (
		profile.educationalBackground ??
		profile.fieldOfStudy ??
		profile.institution ??
		""
	).trim();
	const technicalSkills = profile.technicalSkills
		.map((s) => s.trim())
		.filter(Boolean)
		.slice(0, 20);

	const payload: CompleteIntakeProfilePayload = {
		educationalBackground,
		technicalSkills,
		previousTraining: normalizeOptionalString(profile.previousTraining),
		experience: normalizeOptionalString(profile.experience),
		educationLevel: normalizeOptionalString(profile.educationLevel),
		institution: normalizeOptionalString(profile.institution),
		fieldOfStudy: normalizeOptionalString(profile.fieldOfStudy),
		currentStatus: normalizeOptionalString(profile.currentStatus),
		weeklyHours: normalizeOptionalString(profile.weeklyHours),
		preferredSchedule: normalizeOptionalString(profile.preferredSchedule),
		targetRole: normalizeMin2OptionalString(profile.targetRole),
		goals: normalizeOptionalString(profile.goals),
	};

	if (profile.weeklyStudyDays !== undefined) {
		payload.weeklyStudyDays = profile.weeklyStudyDays;
	}
	if (profile.preferredStudyDays !== undefined) {
		payload.preferredStudyDays = profile.preferredStudyDays;
	}
	if (profile.preferredPace !== undefined) {
		payload.preferredPace = profile.preferredPace;
	}
	if (profile.preparationPreferences !== undefined) {
		payload.preparationPreferences = profile.preparationPreferences
			.map((p) => p.trim())
			.filter(Boolean)
			.slice(0, 15);
	}

	return payload;
}

/**
 * Builds a strict payload for `PATCH /api/v1/enrollments/:id/intake-profile`
 * matching backend `updateIntakeProfileSchema.strict()`.
 */
export function buildUpdateIntakeProfilePayload(
	patch: Partial<IntakeProfile>,
): UpdateIntakeProfilePayload {
	const payload: UpdateIntakeProfilePayload = {};

	if (patch.targetRole !== undefined) {
		const targetRole = normalizeMin2OptionalString(patch.targetRole);
		if (targetRole !== undefined) payload.targetRole = targetRole;
	}
	if (patch.weeklyStudyDays !== undefined) {
		payload.weeklyStudyDays = patch.weeklyStudyDays;
	}
	if (patch.preferredPace !== undefined) {
		payload.preferredPace = patch.preferredPace;
	}
	if (patch.goals !== undefined) {
		const goals = normalizeMin2OptionalString(patch.goals);
		if (goals !== undefined) payload.goals = goals;
	}
	if (patch.educationalBackground !== undefined) {
		const edu = normalizeMin2OptionalString(patch.educationalBackground);
		if (edu !== undefined) payload.educationalBackground = edu;
	}
	if (patch.technicalSkills !== undefined) {
		payload.technicalSkills = patch.technicalSkills
			.map((s) => s.trim())
			.filter(Boolean)
			.slice(0, 20);
	}
	if (patch.previousTraining !== undefined) {
		payload.previousTraining = normalizeOptionalString(patch.previousTraining);
	}
	if (patch.experience !== undefined) {
		payload.experience = normalizeOptionalString(patch.experience);
	}
	if (patch.educationLevel !== undefined) {
		payload.educationLevel = normalizeOptionalString(patch.educationLevel);
	}
	if (patch.institution !== undefined) {
		payload.institution = normalizeOptionalString(patch.institution);
	}
	if (patch.fieldOfStudy !== undefined) {
		payload.fieldOfStudy = normalizeOptionalString(patch.fieldOfStudy);
	}
	if (patch.currentStatus !== undefined) {
		payload.currentStatus = normalizeOptionalString(patch.currentStatus);
	}
	if (patch.weeklyHours !== undefined) {
		payload.weeklyHours = normalizeOptionalString(patch.weeklyHours);
	}
	if (patch.preferredSchedule !== undefined) {
		payload.preferredSchedule = normalizeOptionalString(
			patch.preferredSchedule,
		);
	}
	if (patch.preferredStudyDays !== undefined) {
		payload.preferredStudyDays = patch.preferredStudyDays;
	}
	if (patch.preparationPreferences !== undefined) {
		payload.preparationPreferences = patch.preparationPreferences
			.map((p) => p.trim())
			.filter(Boolean)
			.slice(0, 15);
	}

	return payload;
}

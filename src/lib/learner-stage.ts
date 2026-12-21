import type {
	DiagnosticAnalysisStatus,
	DiagnosticAttempt,
} from "@/api/contracts/learner/diagnostic";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	LearnerStage,
	OverviewOnboardingSummary,
} from "@/api/contracts/learner/learner";
import { LEARNER_ROUTES } from "@/config/routes";

export function hasActivePaidPass(
	enrollment: Enrollment | null,
	now?: Date,
): boolean {
	if (enrollment?.accessTier !== "paid_pass") return false;
	if (enrollment.status === "expired") return false;
	if (!enrollment.passExpiresAt) return false;
	const referenceMs = (now ?? new Date()).getTime();
	return new Date(enrollment.passExpiresAt).getTime() > referenceMs;
}

export function isPassExpired(
	enrollment: Enrollment | null,
	now?: Date,
): boolean {
	if (enrollment?.accessTier !== "paid_pass") return false;
	if (enrollment.status === "expired") return true;
	if (!enrollment.passExpiresAt) return true;
	const referenceMs = (now ?? new Date()).getTime();
	return new Date(enrollment.passExpiresAt).getTime() <= referenceMs;
}

/** Single source of truth for where a learner is in the journey. */
export function deriveLearnerStage(
	enrollment: Enrollment | null,
	attempt: DiagnosticAttempt | null,
	hasGeneratedSprint = true,
	now?: Date,
	analysisStatus?: DiagnosticAnalysisStatus | null,
): LearnerStage {
	if (analysisStatus === "processing") return "diagnostic_processing";
	if (analysisStatus === "failed") return "diagnostic_failed";

	if (attempt?.status === "submitted" || attempt?.status === "evaluated") {
		if (enrollment?.accessTier === "paid_pass") {
			if (isPassExpired(enrollment, now)) return "paid_expired";
			return hasGeneratedSprint ? "paid_active" : "paid_new";
		}
		return "diagnosed";
	}
	if (attempt?.status === "draft" || attempt?.status === "in_progress") {
		return "diagnostic_in_progress";
	}
	if (!enrollment) return "select_track";
	if (!enrollment.onboarding.profileCompletedAt) return "profile";
	if (!enrollment.onboarding.cvUploadedAt || enrollment.cv?.isExpired) {
		return "cv";
	}
	return "diagnostic_ready";
}

export const ONBOARDING_STAGES: LearnerStage[] = [
	"select_track",
	"profile",
	"cv",
];

export function isOnboardingStage(stage: LearnerStage) {
	return ONBOARDING_STAGES.includes(stage);
}

export function getOnboardingRoute(stage: LearnerStage) {
	if (stage === "profile") return LEARNER_ROUTES.onboardingProfile;
	if (stage === "cv") return LEARNER_ROUTES.onboardingCv;
	return LEARNER_ROUTES.onboardingTrack;
}

export function hasCompletedOnboarding(
	enrollment: Enrollment | null,
	onboarding?: OverviewOnboardingSummary | null,
) {
	if (onboarding) {
		return onboarding.onboardingCompleted;
	}
	return Boolean(
		enrollment?.onboarding.careerTrackSelectedAt &&
			enrollment.onboarding.profileCompletedAt &&
			enrollment.onboarding.cvUploadedAt &&
			!enrollment.cv?.isExpired,
	);
}

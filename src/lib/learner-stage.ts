import type { DiagnosticAttempt } from "@/api/contracts/learner/diagnostic";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type { LearnerStage } from "@/api/contracts/learner/learner";
import { LEARNER_ROUTES } from "@/config/routes";

export function hasActivePaidPass(
	enrollment: Enrollment | null,
	now?: Date,
): boolean {
	if (!enrollment || enrollment.accessTier !== "paid_pass") return false;
	if (enrollment.status === "expired") return false;
	if (!enrollment.passExpiresAt) return false;
	const referenceMs = (now ?? new Date()).getTime();
	return new Date(enrollment.passExpiresAt).getTime() > referenceMs;
}

export function isPassExpired(
	enrollment: Enrollment | null,
	now?: Date,
): boolean {
	if (!enrollment || enrollment.accessTier !== "paid_pass") return false;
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
): LearnerStage {
	if (attempt?.status === "submitted") {
		if (enrollment?.accessTier === "paid_pass") {
			if (isPassExpired(enrollment, now)) return "paid_expired";
			return hasGeneratedSprint ? "paid_active" : "paid_new";
		}
		return "diagnosed";
	}
	if (attempt?.status === "draft") return "diagnostic_in_progress";
	if (!enrollment) return "select_track";
	if (!enrollment.onboarding.profileCompletedAt) return "profile";
	if (!enrollment.onboarding.cvUploadedAt) return "cv";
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

export function hasCompletedOnboarding(enrollment: Enrollment | null) {
	return Boolean(
		enrollment?.onboarding.careerTrackSelectedAt &&
			enrollment.onboarding.profileCompletedAt &&
			enrollment.onboarding.cvUploadedAt,
	);
}

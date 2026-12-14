import { LEARNER_ROUTES } from "@/lib/routes"
import type { DiagnosticAttempt } from "@/types/diagnostic"
import type { Enrollment } from "@/types/enrollment"
import type { LearnerStage } from "@/types/learner"

/** Single source of truth for where a learner is in the journey. */
export function deriveLearnerStage(enrollment: Enrollment | null, attempt: DiagnosticAttempt | null): LearnerStage {
  if (attempt?.status === "submitted") {
    return enrollment?.accessTier === "paid_pass" ? "paid_active" : "diagnosed"
  }
  if (attempt?.status === "draft") return "diagnostic_in_progress"
  if (!enrollment) return "select_track"
  if (!enrollment.onboarding.profileCompletedAt) return "profile"
  if (!enrollment.onboarding.cvUploadedAt) return "cv"
  return "diagnostic_ready"
}

export const ONBOARDING_STAGES: LearnerStage[] = ["select_track", "profile", "cv"]

export function isOnboardingStage(stage: LearnerStage) {
  return ONBOARDING_STAGES.includes(stage)
}

export function getOnboardingRoute(stage: LearnerStage) {
  if (stage === "profile") return LEARNER_ROUTES.onboardingProfile
  if (stage === "cv") return LEARNER_ROUTES.onboardingCv
  return LEARNER_ROUTES.onboardingTrack
}

export function hasCompletedOnboarding(enrollment: Enrollment | null) {
  return Boolean(
    enrollment?.onboarding.careerTrackSelectedAt &&
      enrollment.onboarding.profileCompletedAt &&
      enrollment.onboarding.cvUploadedAt,
  )
}

import { mockApi, apiFail } from "@/services/api-client"
import { authService } from "@/services/auth-service"
import { learnerStore, requireLearnerSession } from "@/services/learner/learner-store"
import { findAssessment, findTrack } from "@/services/learner/shared"
import { deriveLearnerStage } from "@/lib/learner-stage"
import type { DiagnosticStatusSummary } from "@/types/diagnostic"
import type { IntakeProfile } from "@/types/enrollment"
import type { LearnerJourney, LearnerPersonalInfo } from "@/types/learner"

export interface ProfileUpdateInput extends LearnerPersonalInfo {
  fullName: string
}

export type PreferencesInput = Pick<IntakeProfile, "weeklyHours" | "preferredSchedule" | "preparationPreferences">

function buildJourney(): LearnerJourney {
  const user = requireLearnerSession()
  const record = learnerStore.read(user.id)
  const { enrollment, attempt } = record
  const track = enrollment ? findTrack(enrollment.careerTrackSlug) : null
  const totalQuestions = enrollment ? findAssessment(enrollment.careerTrackSlug).questions.length : 0

  const diagnostic: DiagnosticStatusSummary = {
    status: attempt ? attempt.status : "not_started",
    attemptId: attempt?.id ?? null,
    answeredCount: attempt ? Object.keys(attempt.responses).length : 0,
    totalQuestions,
    submittedAt: attempt?.submittedAt ?? null,
  }

  return {
    learner: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      emailVerified: user.status === "active",
      provider: user.provider,
      personal: record.personal,
    },
    stage: deriveLearnerStage(enrollment, attempt),
    enrollment,
    careerTrack: track
      ? {
          slug: track.slug,
          title: track.title,
          shortDescription: track.shortDescription,
          icon: track.icon,
          skills: track.skills,
          level: track.level,
        }
      : null,
    diagnostic,
    progress: enrollment?.accessTier === "paid_pass" && attempt?.status === "submitted" ? record.progress : null,
  }
}

export const learnerService = {
  getJourney: () => mockApi(buildJourney, "Learner journey retrieved.", 300),

  updateProfile: (input: ProfileUpdateInput) =>
    mockApi(() => {
      const user = requireLearnerSession()
      authService.applyAccountUpdate({ fullName: input.fullName })
      learnerStore.update(user.id, (record) => ({
        ...record,
        personal: { phone: input.phone?.trim() || undefined, city: input.city?.trim() || undefined },
      }))
      return buildJourney()
    }, "Profile updated."),

  updatePreferences: (input: PreferencesInput) =>
    mockApi(() => {
      const user = requireLearnerSession()
      const record = learnerStore.read(user.id)
      if (!record.enrollment?.intakeProfile) {
        apiFail("PROFILE_INCOMPLETE", "Complete your candidate profile before updating preferences.")
      }
      const enrollment = { ...record.enrollment, intakeProfile: { ...record.enrollment.intakeProfile, ...input } }
      learnerStore.write(user.id, { ...record, enrollment })
      return enrollment
    }, "Preparation preferences saved."),
}

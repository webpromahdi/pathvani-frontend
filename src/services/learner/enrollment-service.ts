import { validateCvFile, type CvUploadInput } from "@/lib/cv-validation"
import { apiFail, mockApi } from "@/services/api-client"
import { learnerStore, requireLearnerSession } from "@/services/learner/learner-store"
import { createEnrollment, cvExpiry } from "@/services/learner/scenario-builder"
import { findTrack, requireEnrollment } from "@/services/learner/shared"
import type { Enrollment, IntakeProfile } from "@/types/enrollment"

export type { CvUploadInput }

function save(learnerId: string, enrollment: Enrollment) {
  learnerStore.update(learnerId, (record) => ({ ...record, enrollment }))
  return enrollment
}

export const enrollmentService = {
  getMyEnrollment: () =>
    mockApi(() => learnerStore.read(requireLearnerSession().id).enrollment, "Enrollment retrieved.", 250),

  selectCareerTrack: (careerTrackSlug: string) =>
    mockApi(() => {
      const user = requireLearnerSession()
      findTrack(careerTrackSlug)
      const record = learnerStore.read(user.id)
      const now = new Date().toISOString()
      if (!record.enrollment) return save(user.id, createEnrollment(user.id, careerTrackSlug, now))
      if (record.enrollment.careerTrackSlug === careerTrackSlug) return record.enrollment
      if (record.attempt) {
        apiFail("CAREER_TRACK_LOCKED", "Your Career Track is locked once the diagnostic assessment has started.")
      }
      return save(user.id, {
        ...record.enrollment,
        id: `enr_${user.id}_${careerTrackSlug}`,
        careerTrackSlug,
        onboarding: { ...record.enrollment.onboarding, careerTrackSelectedAt: now },
      })
    }, "Career Track saved."),

  saveIntakeDraft: (draft: Partial<IntakeProfile>) =>
    mockApi(
      () => {
        const user = requireLearnerSession()
        const enrollment = requireEnrollment(learnerStore.read(user.id))
        return save(user.id, { ...enrollment, intakeDraft: draft })
      },
      "Draft saved.",
      200,
    ),

  saveIntakeProfile: (profile: IntakeProfile) =>
    mockApi(() => {
      const user = requireLearnerSession()
      const enrollment = requireEnrollment(learnerStore.read(user.id))
      return save(user.id, {
        ...enrollment,
        intakeProfile: profile,
        intakeDraft: null,
        onboarding: { ...enrollment.onboarding, profileCompletedAt: new Date().toISOString() },
      })
    }, "Candidate profile saved."),

  /** Stores synthetic metadata only. File contents never leave the browser. */
  uploadCv: (input: CvUploadInput) =>
    mockApi(
      () => {
        const user = requireLearnerSession()
        const enrollment = requireEnrollment(learnerStore.read(user.id))
        const invalid = validateCvFile(input)
        if (invalid) apiFail("INVALID_FILE", invalid)
        if (input.fileName.toLowerCase().includes("fail")) {
          apiFail("UPLOAD_FAILED", "The upload could not be completed. Check your connection and try again.")
        }
        const uploadedAt = new Date().toISOString()
        return save(user.id, {
          ...enrollment,
          cv: { ...input, uploadedAt, expiresAt: cvExpiry(uploadedAt) },
          onboarding: { ...enrollment.onboarding, cvUploadedAt: uploadedAt },
        })
      },
      "CV uploaded.",
      300,
    ),

  removeCv: () =>
    mockApi(() => {
      const user = requireLearnerSession()
      const record = learnerStore.read(user.id)
      const enrollment = requireEnrollment(record)
      return save(user.id, {
        ...enrollment,
        cv: null,
        onboarding: { ...enrollment.onboarding, cvUploadedAt: record.attempt ? enrollment.onboarding.cvUploadedAt : null },
      })
    }, "CV removed.", 300),
}

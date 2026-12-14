"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import ClientRedirect from "@/components/shared/ClientRedirect"
import { ErrorState, LoadingState } from "@/components/shared/QueryState"
import WorkspacePageHeader from "@/components/shared/workspace/WorkspacePageHeader"
import { generalSkillOptions } from "@/data/mocks/onboarding-options"
import { getErrorMessage } from "@/features/auth/lib/errors"
import { useSaveIntakeDraft, useSaveIntakeProfile } from "@/features/learner/hooks/use-learner-mutations"
import { useLearnerJourney } from "@/features/learner/hooks/use-learner-queries"
import IntakeProfileForm from "@/features/onboarding/components/IntakeProfileForm"
import OnboardingActions from "@/features/onboarding/components/OnboardingActions"
import type { IntakeProfileValues } from "@/features/onboarding/schemas"
import { useDebouncedCallback } from "@/hooks/use-debounced-callback"
import { LEARNER_ROUTES } from "@/lib/routes"
import type { IntakeProfile } from "@/types/enrollment"

const FORM_ID = "intake-profile-form"

export default function OnboardingProfileView() {
  const router = useRouter()
  const journey = useLearnerJourney()
  const saveDraft = useSaveIntakeDraft()
  const saveProfile = useSaveIntakeProfile()
  const [draftSavedAt, setDraftSavedAt] = useState<Date | null>(null)

  const { mutate: mutateDraft } = saveDraft
  const persistDraft = useCallback(
    (values: Partial<IntakeProfileValues>) =>
      mutateDraft(values as Partial<IntakeProfile>, { onSuccess: () => setDraftSavedAt(new Date()) }),
    [mutateDraft],
  )
  const { debounced: queueDraft, flush } = useDebouncedCallback(persistDraft, 700)

  if (journey.isPending) return <LoadingState />
  if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />

  const enrollment = journey.data.enrollment
  if (!enrollment) return <ClientRedirect to={LEARNER_ROUTES.onboardingTrack} />

  const defaults = (enrollment.intakeProfile ?? enrollment.intakeDraft ?? {}) as Partial<IntakeProfileValues>
  const skillOptions = [...new Set([...(journey.data.careerTrack?.skills ?? []), ...generalSkillOptions])]

  const onSubmit = (values: IntakeProfileValues) => {
    flush()
    saveProfile.mutate(values as IntakeProfile, {
      onSuccess: () => router.push(LEARNER_ROUTES.onboardingCv),
      onError: (error) => toast.error(getErrorMessage(error)),
    })
  }

  return (
    <div className="flex flex-col gap-10">
      <WorkspacePageHeader
        eyebrow="Step 2 · Candidate Profile"
        title="Tell us about your background"
        description="This helps tailor recommendations to your experience and schedule. Only four fields are required."
      />
      <IntakeProfileForm
        id={FORM_ID}
        defaultValues={defaults}
        skillOptions={skillOptions}
        onSubmit={onSubmit}
        onDraftChange={enrollment.onboarding.profileCompletedAt ? undefined : queueDraft}
      />
      <OnboardingActions
        onBack={() => {
          flush()
          router.push(LEARNER_ROUTES.onboardingTrack)
        }}
        form={FORM_ID}
        pending={saveProfile.isPending}
        status={
          saveDraft.isPending
            ? "Saving draft…"
            : draftSavedAt
              ? `Draft saved at ${draftSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
              : null
        }
      />
    </div>
  )
}

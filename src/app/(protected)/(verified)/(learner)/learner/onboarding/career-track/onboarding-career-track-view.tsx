"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { LockIcon } from "lucide-react"
import { toast } from "sonner"
import { ErrorState, LoadingState } from "@/components/shared/QueryState"
import WorkspacePageHeader from "@/components/shared/workspace/WorkspacePageHeader"
import { useCareerTracks } from "@/features/career-tracks/hooks/use-career-tracks"
import { getErrorMessage } from "@/features/auth/lib/errors"
import { useSelectCareerTrack } from "@/features/learner/hooks/use-learner-mutations"
import { useLearnerJourney } from "@/features/learner/hooks/use-learner-queries"
import OnboardingActions from "@/features/onboarding/components/OnboardingActions"
import TrackDetailsSheet from "@/features/onboarding/components/TrackDetailsSheet"
import TrackOptionList from "@/features/onboarding/components/TrackOptionList"
import { LEARNER_ROUTES } from "@/lib/routes"

export default function OnboardingCareerTrackView() {
  const router = useRouter()
  const journey = useLearnerJourney()
  const tracks = useCareerTracks()
  const select = useSelectCareerTrack()
  const [choice, setChoice] = useState<string | null>(null)
  const [detailsSlug, setDetailsSlug] = useState<string | null>(null)

  if (journey.isPending || tracks.isPending) return <LoadingState />
  if (journey.isError || tracks.isError) {
    return <ErrorState onRetry={() => (journey.isError ? journey.refetch() : tracks.refetch())} />
  }

  const saved = journey.data.enrollment?.careerTrackSlug ?? null
  const selected = choice ?? saved
  const locked = journey.data.diagnostic.status !== "not_started"

  const onContinue = () => {
    if (!selected) {
      toast.error("Select a Career Track to continue.")
      return
    }
    if (locked || selected === saved) {
      router.push(LEARNER_ROUTES.onboardingProfile)
      return
    }
    select.mutate(selected, {
      onSuccess: () => router.push(LEARNER_ROUTES.onboardingProfile),
      onError: (error) => toast.error(getErrorMessage(error)),
    })
  }

  return (
    <div className="flex flex-col gap-10">
      <WorkspacePageHeader
        eyebrow="Step 1 · Career Track"
        title="Which role are you preparing for?"
        description="Your Career Track shapes your diagnostic assessment, Skill-Gap Report and future preparation plan."
      />
      {locked ? (
        <p className="flex items-start gap-2.5 border-l-2 border-primary bg-secondary px-4 py-3 text-[13px]/relaxed text-secondary-foreground">
          <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Your Career Track is locked because your diagnostic assessment has started.
        </p>
      ) : null}
      <TrackOptionList
        tracks={tracks.data}
        value={selected}
        onChange={setChoice}
        onViewDetails={setDetailsSlug}
        disabled={locked}
      />
      <OnboardingActions
        onBack={() => router.push(LEARNER_ROUTES.home)}
        backLabel="Overview"
        onContinue={onContinue}
        pending={select.isPending}
        disabled={!selected}
      />
      <TrackDetailsSheet
        slug={detailsSlug}
        onOpenChange={(open) => !open && setDetailsSlug(null)}
        onSelect={setChoice}
        selectDisabled={locked}
      />
    </div>
  )
}

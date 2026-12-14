"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FlaskConicalIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import AppLink from "@/components/shared/AppLink"
import BrandLogo from "@/components/shared/BrandLogo"
import { careerTracks } from "@/data/mocks/career-tracks"
import { scenarioDescriptions } from "@/data/mocks/learner-scenarios"
import { getErrorMessage } from "@/features/auth/lib/errors"
import { useApplyScenario, useSetFailNextSubmission } from "@/features/learner/hooks/use-learner-mutations"
import { LEARNER_ROUTES } from "@/lib/routes"
import type { LearnerScenario } from "@/types/learner"

/** DEVELOPMENT ONLY. Not linked from product navigation. */
export default function DevScenariosView() {
  const router = useRouter()
  const apply = useApplyScenario()
  const setFail = useSetFailNextSubmission()
  const [track, setTrack] = useState(careerTracks[0]?.slug ?? "")
  const [failNext, setFailNext] = useState(false)

  const onApply = (scenario: LearnerScenario) =>
    apply.mutate(
      { scenario, careerTrackSlug: track },
      {
        onSuccess: () => {
          toast.success(`Scenario applied: ${scenarioDescriptions[scenario].label}`)
          router.push(LEARNER_ROUTES.home)
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    )

  return (
    <div className="min-h-svh bg-surface">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <BrandLogo size="sm" />
          <AppLink href={LEARNER_ROUTES.home} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            Back to workspace
          </AppLink>
        </div>
      </header>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
        <div className="flex gap-3 border border-dashed border-warning/50 bg-background p-4 text-sm/relaxed text-foreground">
          <FlaskConicalIcon className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          <p>
            <strong className="font-semibold">Development only.</strong> Rewrites the signed-in learner&apos;s mock data to a
            known state for testing. Not part of the product and not available in production.
          </p>
        </div>
        <h1 className="text-page font-semibold">Learner scenarios</h1>

        <section aria-labelledby="track-title" className="flex flex-col gap-3">
          <h2 id="track-title" className="text-base font-semibold">
            Career Track
          </h2>
          <RadioGroup value={track} onValueChange={setTrack} className="flex flex-wrap gap-4">
            {careerTracks.map((item) => (
              <div key={item.slug} className="flex items-center gap-2">
                <RadioGroupItem id={`dev-${item.slug}`} value={item.slug} />
                <Label htmlFor={`dev-${item.slug}`} className="text-sm">
                  {item.title}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </section>

        <section aria-labelledby="scenario-title" className="flex flex-col gap-3">
          <h2 id="scenario-title" className="text-base font-semibold">
            Apply a scenario
          </h2>
          <ul className="divide-y border bg-background">
            {(Object.keys(scenarioDescriptions) as LearnerScenario[]).map((scenario) => (
              <li key={scenario} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{scenarioDescriptions[scenario].label}</p>
                  <p className="text-[13px] text-muted-foreground">{scenarioDescriptions[scenario].description}</p>
                </div>
                <Button variant="outline" size="lg" className="h-9 shrink-0 text-[13px]" disabled={apply.isPending} onClick={() => onApply(scenario)}>
                  Apply
                </Button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="flags-title" className="flex flex-col gap-3">
          <h2 id="flags-title" className="text-base font-semibold">
            Failure simulation
          </h2>
          <div className="flex items-start gap-3 border bg-background p-4">
            <Checkbox
              id="dev-fail-next"
              checked={failNext}
              onCheckedChange={(checked) => {
                const value = checked === true
                setFailNext(value)
                setFail.mutate(value, { onSuccess: () => toast.success(value ? "Next submission will fail once." : "Failure simulation off.") })
              }}
              className="mt-0.5"
            />
            <Label htmlFor="dev-fail-next" className="block text-sm/relaxed font-normal">
              Fail the next diagnostic submission once, to preview the error and retry state.
            </Label>
          </div>
        </section>
      </main>
    </div>
  )
}

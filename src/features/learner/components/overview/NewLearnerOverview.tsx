import { ArrowRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import { journeyStages } from "@/data/mocks/site-content"
import { getOnboardingRoute } from "@/lib/learner-stage"
import type { LearnerJourney } from "@/types/learner"
import JourneyChecklist from "./JourneyChecklist"
import OverviewGreeting from "./OverviewGreeting"
import PrimaryActionPanel, { onPrimaryButton } from "./PrimaryActionPanel"

/** State A: registered learner who has not finished onboarding. */
export default function NewLearnerOverview({ journey }: { journey: LearnerJourney }) {
  const started = journey.stage !== "select_track"
  return (
    <div className="flex flex-col gap-10">
      <OverviewGreeting
        name={journey.learner.fullName}
        description="Let's set up your preparation. It takes a few minutes, and your progress is saved as you go."
      />
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-10 lg:col-span-8">
          <PrimaryActionPanel
            eyebrow={started ? "Continue setup" : "First step"}
            title={started ? "Finish setting up your profile" : "Choose your Career Track"}
            description={
              started
                ? `You're preparing for ${journey.careerTrack?.title ?? "your Career Track"}. Complete the remaining setup steps to unlock your free diagnostic.`
                : "Pick the role you're preparing for. Your diagnostic, Skill-Gap Report and preparation plan are built around it."
            }
            actions={
              <Button asChild size="xl" className={onPrimaryButton}>
                <AppLink href={getOnboardingRoute(journey.stage)}>
                  {started ? "Continue Setup" : "Select Career Track"}
                  <ArrowRightIcon data-icon="inline-end" />
                </AppLink>
              </Button>
            }
          />
          <section aria-labelledby="journey-title" className="flex flex-col gap-5">
            <h2 id="journey-title" className="text-base font-semibold">
              How your preparation works
            </h2>
            <ol className="flex flex-col divide-y border-y">
              {journeyStages.map((stage, index) => (
                <li key={stage.id} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 py-3 sm:grid-cols-[2rem_6rem_minmax(0,1fr)] sm:items-baseline">
                  <span className="font-mono text-xs text-highlight-strong">{String(index + 1).padStart(2, "0")}</span>
                  <span className="text-sm font-semibold text-foreground">{stage.title}</span>
                  <span className="col-start-2 text-[13px]/relaxed text-muted-foreground sm:col-start-auto">{stage.description}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div className="lg:col-span-4">
          <JourneyChecklist journey={journey} />
        </div>
      </div>
    </div>
  )
}

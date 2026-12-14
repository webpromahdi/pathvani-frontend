import { ArrowRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import AppLink from "@/components/shared/AppLink"
import { LEARNER_ROUTES } from "@/lib/routes"
import type { LearnerJourney } from "@/types/learner"
import JourneyChecklist from "./JourneyChecklist"
import OverviewGreeting from "./OverviewGreeting"
import PlanSummary from "./PlanSummary"
import PrimaryActionPanel, { onPrimaryButton } from "./PrimaryActionPanel"

/** State B: free learner who has finished onboarding but not submitted the diagnostic. */
export default function PreDiagnosticOverview({ journey }: { journey: LearnerJourney }) {
  const { diagnostic } = journey
  const inProgress = diagnostic.status === "draft"
  return (
    <div className="flex flex-col gap-10">
      <OverviewGreeting
        name={journey.learner.fullName}
        description="Your setup is complete. Your free diagnostic is the next step toward a personalized preparation plan."
      />
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-10 lg:col-span-8">
          <PrimaryActionPanel
            eyebrow="Diagnose"
            title={inProgress ? "Resume your diagnostic" : "Take your free diagnostic"}
            description={
              inProgress
                ? "Your answers are saved. Pick up from where you left off."
                : `About 25 minutes, untimed. It measures your current ${journey.careerTrack?.title ?? ""} skills and produces your Skill-Gap Report.`
            }
            aside={
              inProgress ? (
                <div className="flex max-w-xs flex-col gap-2 pt-2">
                  <Progress
                    value={(diagnostic.answeredCount / Math.max(diagnostic.totalQuestions, 1)) * 100}
                    className="h-1.5 bg-white/20 [&>*]:bg-white"
                    aria-label="Diagnostic progress"
                  />
                  <span className="font-mono text-xs text-white/75">
                    {diagnostic.answeredCount} of {diagnostic.totalQuestions} answered
                  </span>
                </div>
              ) : null
            }
            actions={
              <Button asChild size="xl" className={onPrimaryButton}>
                <AppLink href={inProgress ? LEARNER_ROUTES.assessment : LEARNER_ROUTES.diagnose}>
                  {inProgress ? "Resume Assessment" : "Start Diagnostic"}
                  <ArrowRightIcon data-icon="inline-end" />
                </AppLink>
              </Button>
            }
          />
          <section aria-labelledby="plan-title" className="flex flex-col gap-4">
            <h2 id="plan-title" className="text-base font-semibold">
              Your plan
            </h2>
            <PlanSummary journey={journey} />
          </section>
        </div>
        <div className="lg:col-span-4">
          <JourneyChecklist journey={journey} />
        </div>
      </div>
    </div>
  )
}

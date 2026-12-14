import { CheckIcon, CircleIcon, FlameIcon, SparklesIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import { LEARNER_ROUTES } from "@/lib/routes"
import { cn } from "@/lib/utils"
import type { LearnerJourney, LearnerProgress } from "@/types/learner"
import OverviewGreeting from "./OverviewGreeting"
import PrimaryActionPanel, { onPrimaryButton } from "./PrimaryActionPanel"

const kindLabels = {
  quest_mission: "Quest Mission",
  review: "Review",
  daily_quest: "Daily Quest",
  checkpoint: "Checkpoint",
}

/** State D: active 3-Month Pass learner. Sprint and Quest data are preview evidence until those modules ship. */
export default function PaidLearnerOverview({ journey, progress }: { journey: LearnerJourney; progress: LearnerProgress }) {
  const nextTask = progress.todaysSprint.find((task) => !task.completed)
  const completed = progress.todaysSprint.filter((task) => task.completed).length

  return (
    <div className="flex flex-col gap-10">
      <OverviewGreeting
        name={journey.learner.fullName}
        description={`Week ${progress.sprintWeek} of your ${journey.careerTrack?.title ?? ""} preparation.`}
        meta={
          <>
            <span className="inline-flex items-center gap-1.5 font-mono text-[13px] text-foreground">
              <SparklesIcon className="size-4 text-primary" aria-hidden="true" />
              {progress.xp} XP
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[13px] text-foreground">
              <FlameIcon className="size-4 text-highlight-strong" aria-hidden="true" />
              {progress.currentStreakDays}-day streak
            </span>
          </>
        }
      />

      <PrimaryActionPanel
        eyebrow="Continue preparation"
        title={nextTask?.title ?? "Today's Sprint is complete"}
        description={
          nextTask ? (
            <>
              {kindLabels[nextTask.kind]} · {nextTask.skill} · about {nextTask.estimatedMinutes} min
              <span className="mt-2 block text-[13px] text-white/65">Sprint and Career Quest open in a later release.</span>
            </>
          ) : (
            "Great work. Come back tomorrow for your next tasks."
          )
        }
        actions={
          <Button size="xl" className={onPrimaryButton} disabled>
            Continue Preparation
          </Button>
        }
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <section aria-labelledby="sprint-title" className="flex flex-col gap-4 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="sprint-title" className="text-base font-semibold">
              Today&apos;s Sprint
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              {completed}/{progress.todaysSprint.length} done · Preview
            </span>
          </div>
          <ul className="divide-y border-y">
            {progress.todaysSprint.map((task) => (
              <li key={task.id} className="flex items-center gap-3 py-3.5">
                {task.completed ? (
                  <CheckIcon className="size-4 shrink-0 text-primary" aria-label="Completed" />
                ) : (
                  <CircleIcon className="size-4 shrink-0 text-muted-foreground" aria-label="Not started" />
                )}
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-sm", task.completed ? "text-muted-foreground" : "font-medium text-foreground")}>{task.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {kindLabels[task.kind]} · {task.skill}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{task.estimatedMinutes} min</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-10 lg:col-span-5">
          <section aria-labelledby="readiness-title" className="flex flex-col gap-4">
            <h2 id="readiness-title" className="text-base font-semibold">
              Readiness summary
            </h2>
            <dl className="flex flex-col divide-y border-y">
              <div className="flex flex-col gap-1 py-4">
                <dt className="text-sm text-muted-foreground">Pre-Mentor Score</dt>
                <dd className="flex items-baseline gap-1.5">
                  {progress.preMentorScore ? (
                    <>
                      <span className="font-mono text-3xl font-semibold text-foreground">{progress.preMentorScore.value}</span>
                      <span className="font-mono text-sm text-muted-foreground">/ {progress.preMentorScore.max}</span>
                    </>
                  ) : (
                    <span className="text-sm text-foreground">Not yet assessed</span>
                  )}
                </dd>
                {progress.preMentorScore ? (
                  <p className="text-xs/relaxed text-muted-foreground">{progress.preMentorScore.evidence}</p>
                ) : null}
              </div>
              <div className="flex flex-col gap-1 py-4">
                <dt className="text-sm text-muted-foreground">Readiness Score</dt>
                <dd className="text-sm font-medium text-foreground">Pending</dd>
                <p className="text-xs/relaxed text-muted-foreground">
                  Finalized only after professional Mock Interviews. XP is tracked separately and does not affect it.
                </p>
              </div>
            </dl>
          </section>

          {progress.upcoming.length > 0 ? (
            <section aria-labelledby="upcoming-title" className="flex flex-col gap-4">
              <h2 id="upcoming-title" className="text-base font-semibold">
                Upcoming
              </h2>
              <ul className="divide-y border-y">
                {progress.upcoming.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-foreground">{item.title}</span>
                      <span className="text-xs text-muted-foreground">{item.detail}</span>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">{item.when}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <AppLink href={LEARNER_ROUTES.report} className="text-[13px] font-medium text-primary underline-offset-4 hover:underline">
            View your Skill-Gap Report
          </AppLink>
        </div>
      </div>
    </div>
  )
}

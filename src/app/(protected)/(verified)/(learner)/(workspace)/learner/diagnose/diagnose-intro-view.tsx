"use client"

import { useRouter } from "next/navigation"
import { ArrowRightIcon, CheckIcon, ClockIcon, FileQuestionIcon, InfinityIcon, RotateCcwIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import { ErrorState, LoadingState } from "@/components/shared/QueryState"
import WorkspacePageHeader from "@/components/shared/workspace/WorkspacePageHeader"
import { questionFormatLabels } from "@/features/assessment/lib"
import { getErrorMessage } from "@/features/auth/lib/errors"
import { useStartAttempt } from "@/features/learner/hooks/use-learner-mutations"
import { useDiagnosticSession, useLearnerJourney } from "@/features/learner/hooks/use-learner-queries"
import { diagnosticPolicy } from "@/lib/learner-config"
import { getOnboardingRoute, hasCompletedOnboarding } from "@/lib/learner-stage"
import { LEARNER_ROUTES } from "@/lib/routes"

const instructions = [
  "Complete the assessment on your own, without AI tools, search engines or help from others.",
  "Answer in your own words. Clear reasoning matters more than perfect wording.",
  "Your answers save automatically. You can use Save and Exit and resume later.",
  "Skip questions you genuinely can't answer. Unanswered questions are marked not assessed, not failed.",
]

export default function DiagnoseIntroView() {
  const router = useRouter()
  const journey = useLearnerJourney()
  const ready = hasCompletedOnboarding(journey.data?.enrollment ?? null)
  const session = useDiagnosticSession(ready)
  const start = useStartAttempt()

  if (journey.isPending || (ready && session.isPending)) return <LoadingState />
  if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />
  if (session.isError) return <ErrorState onRetry={() => session.refetch()} />

  if (!ready || !session.data) {
    return (
      <div className="flex max-w-2xl flex-col gap-6 py-6">
        <WorkspacePageHeader
          eyebrow="Diagnose"
          title="Finish setup to unlock your diagnostic"
          description="The diagnostic is built around your Career Track, profile and CV. Complete those steps first."
        />
        <Button asChild size="xl" className="w-fit">
          <AppLink href={getOnboardingRoute(journey.data.stage)}>
            Continue Setup
            <ArrowRightIcon data-icon="inline-end" />
          </AppLink>
        </Button>
      </div>
    )
  }

  const { assessment, attempt } = session.data
  const { diagnostic } = journey.data
  const onStart = () =>
    start.mutate(undefined, {
      onSuccess: () => router.push(LEARNER_ROUTES.assessment),
      onError: (error) => toast.error(getErrorMessage(error)),
    })

  const meta = [
    { icon: FileQuestionIcon, label: "Questions", value: `${assessment.questions.length}` },
    { icon: ClockIcon, label: "Estimated time", value: `About ${assessment.estimatedMinutes} min` },
    {
      icon: InfinityIcon,
      label: "Time limit",
      value: assessment.timeLimitMinutes ? `${assessment.timeLimitMinutes} min` : "None",
    },
    { icon: RotateCcwIcon, label: "Free attempts", value: `${diagnosticPolicy.freeAttemptsPerEnrollment}` },
  ]

  return (
    <div className="flex flex-col gap-12">
      <WorkspacePageHeader
        eyebrow={`Diagnose · ${journey.data.careerTrack?.title ?? ""}`}
        title={assessment.title}
        description={assessment.description}
      />

      <dl className="grid grid-cols-2 gap-px border bg-border lg:grid-cols-4">
        {meta.map((item) => (
          <div key={item.label} className="flex items-center gap-3 bg-background p-4 sm:p-5">
            <item.icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="font-mono text-sm font-medium text-foreground">{item.value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="flex flex-col gap-12 lg:col-span-7">
          <section aria-labelledby="skills-title" className="flex flex-col gap-4">
            <h2 id="skills-title" className="text-lg font-semibold">
              What the diagnostic covers
            </h2>
            <ul className="divide-y border-y">
              {assessment.skillCategories.map((category) => (
                <li key={category.id} className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
                  <span className="text-sm font-medium text-foreground sm:w-48 sm:shrink-0">{category.name}</span>
                  <span className="text-sm text-muted-foreground">{category.description}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="formats-title" className="flex flex-col gap-4">
            <h2 id="formats-title" className="text-lg font-semibold">
              Question formats
            </h2>
            <ul className="flex flex-wrap gap-2">
              {assessment.questionFormats.map((format) => (
                <li key={format} className="border bg-surface px-3 py-1.5 font-mono text-xs text-muted-foreground">
                  {questionFormatLabels[format]}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="instructions-title" className="flex flex-col gap-4">
            <h2 id="instructions-title" className="text-lg font-semibold">
              Before you begin
            </h2>
            <ul className="flex flex-col gap-3">
              {instructions.map((item) => (
                <li key={item} className="flex gap-3 text-[15px]/relaxed text-foreground">
                  <CheckIcon className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside aria-label="Start diagnostic" className="lg:col-span-5">
          <div className="flex flex-col gap-5 border-t-2 border-primary bg-surface p-6 sm:p-8 lg:sticky lg:top-24">
            {diagnostic.status === "submitted" ? (
              <>
                <p className="text-lg font-semibold">Diagnostic completed</p>
                <p className="text-sm/relaxed text-muted-foreground">
                  You submitted your free diagnostic on {new Date(diagnostic.submittedAt ?? "").toLocaleDateString()}.
                  Your Skill-Gap Report is ready.
                </p>
                <Button asChild size="xl" className="w-full">
                  <AppLink href={LEARNER_ROUTES.report}>View Skill-Gap Report</AppLink>
                </Button>
              </>
            ) : attempt ? (
              <>
                <p className="text-lg font-semibold">Resume where you left off</p>
                <p className="text-sm/relaxed text-muted-foreground">
                  <span className="font-mono text-foreground">
                    {diagnostic.answeredCount}/{diagnostic.totalQuestions}
                  </span>{" "}
                  answered · last saved {new Date(attempt.lastSavedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                </p>
                <Button size="xl" className="w-full" onClick={() => router.push(LEARNER_ROUTES.assessment)}>
                  Resume Assessment
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </>
            ) : (
              <>
                <p className="text-lg font-semibold">Ready when you are</p>
                <p className="text-sm/relaxed text-muted-foreground">
                  Find a quiet place. There is no timer, and your progress is saved as you go.
                </p>
                <Button size="xl" className="w-full" onClick={onStart} disabled={start.isPending}>
                  {start.isPending ? "Starting…" : "Start Assessment"}
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </>
            )}
            <p className="border-t pt-4 text-xs/relaxed text-muted-foreground">
              Each enrollment includes {diagnosticPolicy.freeAttemptsPerEnrollment} free diagnostic. Once submitted, it
              can&apos;t be retaken, so your report reflects a genuine baseline.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeftIcon, ArrowRightIcon, ListChecksIcon, Loader2Icon, SaveIcon } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import ClientRedirect from "@/components/shared/ClientRedirect"
import { ErrorState, LoadingState } from "@/components/shared/QueryState"
import AssessmentReviewSummary from "@/features/assessment/components/AssessmentReviewSummary"
import QuestionNavigator from "@/features/assessment/components/QuestionNavigator"
import QuestionRenderer from "@/features/assessment/components/QuestionRenderer"
import { useAssessmentPlayer } from "@/features/assessment/hooks/use-assessment-player"
import { countAnswered } from "@/features/assessment/lib"
import FormErrorAlert from "@/features/auth/components/FormErrorAlert"
import { getErrorMessage } from "@/features/auth/lib/errors"
import { useSaveAssessmentDraft, useSubmitAssessment } from "@/features/learner/hooks/use-learner-mutations"
import { useDiagnosticSession, useLearnerJourney } from "@/features/learner/hooks/use-learner-queries"
import { hasCompletedOnboarding } from "@/lib/learner-stage"
import { LEARNER_ROUTES } from "@/lib/routes"
import type { DiagnosticAssessment, DiagnosticAttempt } from "@/types/diagnostic"

export default function AssessmentPlayerView() {
  const journey = useLearnerJourney()
  const ready = hasCompletedOnboarding(journey.data?.enrollment ?? null)
  const session = useDiagnosticSession(ready)

  if (journey.isPending || (ready && session.isPending)) return <LoadingState className="min-h-svh" />
  if (journey.isError || session.isError) {
    return <ErrorState className="min-h-svh" onRetry={() => (journey.isError ? journey.refetch() : session.refetch())} />
  }
  const attempt = session.data?.attempt
  if (!ready || !session.data || !attempt) return <ClientRedirect to={LEARNER_ROUTES.diagnose} />
  if (attempt.status === "submitted") return <ClientRedirect to={LEARNER_ROUTES.report} />

  return (
    <AssessmentPlayer
      assessment={session.data.assessment}
      attempt={attempt}
      trackTitle={journey.data.careerTrack?.title ?? ""}
    />
  )
}

function AssessmentPlayer({
  assessment,
  attempt,
  trackTitle,
}: {
  assessment: DiagnosticAssessment
  attempt: DiagnosticAttempt
  trackTitle: string
}) {
  const router = useRouter()
  const saveDraft = useSaveAssessmentDraft()
  const submit = useSubmitAssessment()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState(attempt.lastSavedAt)

  const player = useAssessmentPlayer({
    questions: assessment.questions,
    initialResponses: attempt.responses,
    initialIndex: attempt.currentIndex,
    onSave: (draft) =>
      saveDraft.mutate(draft, {
        onSuccess: (saved) => setSavedAt(saved.lastSavedAt),
        onError: () => toast.error("Your latest answer couldn't be saved. We'll retry on your next change."),
      }),
  })

  const total = assessment.questions.length
  const answered = countAnswered(assessment.questions, player.responses)
  const skillName = (id: string) => assessment.skillCategories.find((category) => category.id === id)?.name

  const saveAndExit = () => {
    player.flush()
    toast.success("Progress saved. Resume any time from Diagnose.")
    router.push(LEARNER_ROUTES.diagnose)
  }

  const doSubmit = () => {
    player.flush()
    setSubmitError(null)
    submit.mutate(
      { responses: player.responses },
      {
        onSuccess: () => {
          toast.success("Assessment submitted. Your Skill-Gap Report is ready.")
          router.replace(LEARNER_ROUTES.report)
        },
        onError: (error) => setSubmitError(getErrorMessage(error)),
      },
    )
  }

  const navigator = (onSelect?: () => void) => (
    <QuestionNavigator
      questions={assessment.questions}
      responses={player.responses}
      currentIndex={player.reviewing ? null : player.index}
      onSelect={(index) => {
        player.goTo(index)
        onSelect?.()
      }}
    />
  )

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Button variant="outline" size="lg" className="h-9 shrink-0 px-3 text-[13px]" onClick={saveAndExit}>
            <SaveIcon data-icon="inline-start" />
            <span className="hidden sm:inline">Save and Exit</span>
            <span className="sm:hidden">Exit</span>
          </Button>
          <div className="flex min-w-0 flex-col items-end text-right">
            <p className="truncate text-[13px] font-medium text-foreground">{trackTitle} Diagnostic</p>
            <p className="max-w-full truncate font-mono text-xs text-muted-foreground" aria-live="polite">
              {player.reviewing ? "Review" : `Question ${player.index + 1} of ${total}`} · {answered}/{total} answered
            </p>
          </div>
        </div>
        <Progress value={(answered / total) * 100} aria-label={`${answered} of ${total} questions answered`} className="h-1" />
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16">
        <main id="main" className="min-w-0">
          {player.reviewing ? (
            <div className="flex flex-col gap-8">
              <AssessmentReviewSummary questions={assessment.questions} responses={player.responses} onEdit={player.goTo} />
              <FormErrorAlert title="Submission failed" message={submitError} />
            </div>
          ) : player.question ? (
            <QuestionRenderer
              key={player.question.id}
              question={player.question}
              index={player.index}
              total={total}
              skillLabel={skillName(player.question.skillId)}
              response={player.responses[player.question.id]}
              onChange={player.answer}
            />
          ) : null}
        </main>
        <aside aria-label="Question navigator" className="hidden lg:block">
          <div className="sticky top-28 flex flex-col gap-4">
            <p className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">Questions</p>
            {navigator()}
            <p className="border-t pt-4 text-xs text-muted-foreground">
              {saveDraft.isPending ? "Saving…" : `Saved ${new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
            </p>
          </div>
        </aside>
      </div>

      <footer className="sticky bottom-0 z-20 border-t bg-background">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Button
            variant="ghost"
            size="xl"
            className="px-3 font-medium"
            onClick={player.previous}
            disabled={!player.reviewing && player.isFirst}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            <span className="hidden sm:inline">{player.reviewing ? "Back to questions" : "Previous Question"}</span>
            <span className="sm:hidden">Back</span>
          </Button>

          <Sheet open={navOpen} onOpenChange={setNavOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="xl" className="px-3 lg:hidden" aria-label="Open question navigator">
                <ListChecksIcon />
                <span className="font-mono text-xs">
                  {answered}/{total}
                </span>
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="gap-0 p-0">
              <SheetHeader className="border-b px-5 py-4">
                <SheetTitle className="text-base font-semibold">Questions</SheetTitle>
                <SheetDescription className="text-sm">Jump to any question. Your answers are saved.</SheetDescription>
              </SheetHeader>
              <div className="px-5 py-5">{navigator(() => setNavOpen(false))}</div>
              <div className="border-t px-5 py-4">
                <Button
                  variant="outline"
                  size="xl"
                  className="w-full"
                  onClick={() => {
                    setNavOpen(false)
                    player.startReview()
                  }}
                >
                  Review Answers
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          {player.reviewing ? (
            <Button size="xl" onClick={() => setConfirmOpen(true)} disabled={submit.isPending}>
              {submit.isPending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              {submitError ? "Retry Submission" : "Submit Assessment"}
            </Button>
          ) : player.isLast ? (
            <Button size="xl" onClick={player.startReview}>
              Review Answers
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          ) : (
            <Button size="xl" onClick={player.next}>
              <span className="hidden sm:inline">Next Question</span>
              <span className="sm:hidden">Next</span>
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          )}
        </div>
      </footer>

      <AlertDialog open={confirmOpen} onOpenChange={(open) => !submit.isPending && setConfirmOpen(open)}>
        <AlertDialogContent className="max-w-md gap-5 p-6">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-semibold">Submit your diagnostic?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm/relaxed">
              You answered {answered} of {total} questions.
              {answered < total ? " Unanswered questions will be marked not assessed." : ""} This is your one free
              diagnostic, and answers can&apos;t be changed after submission.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <FormErrorAlert message={submitError} />
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={submit.isPending} className="h-10 px-4 text-sm">
              Keep Reviewing
            </AlertDialogCancel>
            <Button size="lg" className="h-10 px-4 text-sm" onClick={doSubmit} disabled={submit.isPending} aria-busy={submit.isPending}>
              {submit.isPending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              {submit.isPending ? "Submitting…" : submitError ? "Try Again" : "Submit Assessment"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

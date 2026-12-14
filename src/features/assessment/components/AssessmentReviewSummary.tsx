"use client"

import { CircleCheckIcon, CircleDashedIcon } from "lucide-react"
import { isAnswered, questionFormatLabels } from "@/features/assessment/lib"
import type { AssessmentQuestion, ResponseMap } from "@/types/assessment"

type AssessmentReviewSummaryProps = {
  questions: AssessmentQuestion[]
  responses: ResponseMap
  onEdit: (index: number) => void
}

export default function AssessmentReviewSummary({ questions, responses, onEdit }: AssessmentReviewSummaryProps) {
  const answered = questions.filter((question) => isAnswered(responses[question.id])).length
  const unanswered = questions.length - answered

  return (
    <section aria-labelledby="review-title" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id="review-title" className="text-2xl font-semibold text-foreground">
          Review your answers
        </h2>
        <p className="text-[15px]/relaxed text-muted-foreground">
          {unanswered === 0
            ? "You've answered every question. Check anything you'd like to revise before submitting."
            : `${unanswered} ${unanswered === 1 ? "question is" : "questions are"} unanswered. Unanswered questions are reported as not assessed, not as failed.`}
        </p>
      </div>
      <dl className="grid grid-cols-2 border">
        <div className="flex flex-col gap-1 border-r p-4">
          <dt className="text-xs text-muted-foreground">Answered</dt>
          <dd className="font-mono text-2xl font-semibold text-foreground">{answered}</dd>
        </div>
        <div className="flex flex-col gap-1 p-4">
          <dt className="text-xs text-muted-foreground">Unanswered</dt>
          <dd className="font-mono text-2xl font-semibold text-foreground">{unanswered}</dd>
        </div>
      </dl>
      <ol className="divide-y border-y">
        {questions.map((question, index) => {
          const done = isAnswered(responses[question.id])
          return (
            <li key={question.id} className="flex items-center gap-4 py-3">
              {done ? (
                <CircleCheckIcon className="size-4 shrink-0 text-primary" aria-label="Answered" />
              ) : (
                <CircleDashedIcon className="size-4 shrink-0 text-muted-foreground" aria-label="Unanswered" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-foreground">
                  <span className="mr-2 font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                  {question.prompt}
                </p>
                <p className="text-xs text-muted-foreground">{questionFormatLabels[question.format]}</p>
              </div>
              <button
                type="button"
                onClick={() => onEdit(index)}
                className="shrink-0 text-[13px] font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring"
              >
                {done ? "Edit" : "Answer"}
                <span className="sr-only"> question {index + 1}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

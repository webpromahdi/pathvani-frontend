"use client"

import { isAnswered } from "@/features/assessment/lib"
import { cn } from "@/lib/utils"
import type { AssessmentQuestion, ResponseMap } from "@/types/assessment"

type QuestionNavigatorProps = {
  questions: AssessmentQuestion[]
  responses: ResponseMap
  currentIndex: number | null
  onSelect: (index: number) => void
}

export default function QuestionNavigator({ questions, responses, currentIndex, onSelect }: QuestionNavigatorProps) {
  return (
    <div className="flex flex-col gap-4">
      <ol aria-label="Questions" className="grid grid-cols-5 gap-2">
        {questions.map((question, index) => {
          const answered = isAnswered(responses[question.id])
          const current = index === currentIndex
          return (
            <li key={question.id}>
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-current={current ? "step" : undefined}
                aria-label={`Question ${index + 1}, ${answered ? "answered" : "unanswered"}`}
                className={cn(
                  "flex aspect-square w-full min-w-10 items-center justify-center border font-mono text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  answered ? "border-primary/30 bg-secondary text-primary" : "bg-background text-muted-foreground hover:border-primary/40",
                  current && "border-primary ring-1 ring-primary",
                )}
              >
                {index + 1}
              </button>
            </li>
          )
        })}
      </ol>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 border border-primary/30 bg-secondary" /> Answered
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 border bg-background" /> Unanswered
        </span>
      </div>
    </div>
  )
}

"use client"

import CodeBlock from "@/components/shared/CodeBlock"
import { questionFormatLabels } from "@/features/assessment/lib"
import type { AssessmentQuestion, AssessmentResponse } from "@/types/assessment"
import ChoiceResponse from "./ChoiceResponse"
import TextResponse from "./TextResponse"

type QuestionRendererProps = {
  question: AssessmentQuestion
  index: number
  total: number
  skillLabel?: string
  response: AssessmentResponse | undefined
  onChange: (response: AssessmentResponse) => void
}

/** Data-driven question view. Shows no hints, answers or correctness feedback. */
export default function QuestionRenderer({ question, index, total, skillLabel, response, onChange }: QuestionRendererProps) {
  const promptId = `${question.id}-prompt`
  const now = () => new Date().toISOString()

  return (
    <article aria-labelledby={promptId} className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
        <span className="text-highlight-strong">
          Question {index + 1} of {total}
        </span>
        <span aria-hidden="true">·</span>
        <span>{questionFormatLabels[question.format]}</span>
        <span aria-hidden="true">·</span>
        <span>
          {skillLabel ? `${skillLabel} / ` : ""}
          {question.topic}
        </span>
      </div>

      {question.scenario ? (
        <div className="border-l-2 border-primary bg-surface px-4 py-3 text-[15px]/relaxed text-foreground">
          <p className="mb-1 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Scenario</p>
          {question.scenario}
        </div>
      ) : null}

      <h2 id={promptId} className="text-xl/snug font-semibold text-balance text-foreground sm:text-2xl/snug">
        {question.prompt}
      </h2>

      {question.code ? <CodeBlock snippet={question.code} /> : null}

      {question.response.type === "single_choice" ? (
        <ChoiceResponse
          questionId={question.id}
          options={question.response.options}
          value={response?.type === "single_choice" ? response.optionId : undefined}
          onChange={(optionId) => onChange({ questionId: question.id, type: "single_choice", optionId, updatedAt: now() })}
          labelledBy={promptId}
        />
      ) : (
        <TextResponse
          id={`${question.id}-answer`}
          labelledBy={promptId}
          value={response?.type === "text" ? response.text : ""}
          onChange={(text) => onChange({ questionId: question.id, type: "text", text, updatedAt: now() })}
          placeholder={question.response.placeholder}
          minWords={question.response.minWords}
          maxLength={question.response.maxLength}
        />
      )}
    </article>
  )
}

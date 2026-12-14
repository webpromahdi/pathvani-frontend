"use client"

import { useCallback, useState } from "react"
import { useDebouncedCallback } from "@/hooks/use-debounced-callback"
import type { AssessmentQuestion, AssessmentResponse, ResponseMap } from "@/types/assessment"

type PlayerOptions = {
  questions: AssessmentQuestion[]
  initialResponses: ResponseMap
  initialIndex: number
  /** Persists the draft. Called debounced for text input and immediately for discrete actions. */
  onSave: (draft: { responses: ResponseMap; currentIndex: number }) => void
  textSaveDelay?: number
}

/** Generic assessment player state: navigation, responses, review mode and draft autosave. */
export function useAssessmentPlayer({ questions, initialResponses, initialIndex, onSave, textSaveDelay = 800 }: PlayerOptions) {
  const [responses, setResponses] = useState<ResponseMap>(initialResponses)
  const [index, setIndex] = useState(Math.min(Math.max(initialIndex, 0), questions.length - 1))
  const [reviewing, setReviewing] = useState(false)
  const { debounced: queueSave, flush } = useDebouncedCallback(onSave, textSaveDelay)

  const saveNow = useCallback(
    (draft: { responses: ResponseMap; currentIndex: number }) => {
      queueSave(draft)
      flush()
    },
    [queueSave, flush],
  )

  const answer = (response: AssessmentResponse) => {
    const next = { ...responses, [response.questionId]: response }
    if (response.type === "text" && !response.text.trim()) delete next[response.questionId]
    setResponses(next)
    if (response.type === "text") queueSave({ responses: next, currentIndex: index })
    else saveNow({ responses: next, currentIndex: index })
  }

  const goTo = (nextIndex: number) => {
    const bounded = Math.min(Math.max(nextIndex, 0), questions.length - 1)
    setReviewing(false)
    setIndex(bounded)
    saveNow({ responses, currentIndex: bounded })
  }

  return {
    responses,
    index,
    question: questions[index],
    isFirst: index === 0,
    isLast: index === questions.length - 1,
    reviewing,
    answer,
    goTo,
    next: () => goTo(index + 1),
    previous: () => (reviewing ? setReviewing(false) : goTo(index - 1)),
    startReview: () => {
      saveNow({ responses, currentIndex: index })
      setReviewing(true)
    },
    flush,
  }
}

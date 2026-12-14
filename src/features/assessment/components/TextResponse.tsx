"use client"

import { Textarea } from "@/components/ui/textarea"
import { countWords } from "@/features/assessment/lib"

type TextResponseProps = {
  id: string
  value: string
  onChange: (text: string) => void
  placeholder?: string
  minWords?: number
  maxLength?: number
  labelledBy: string
}

export default function TextResponse({ id, value, onChange, placeholder, minWords, maxLength, labelledBy }: TextResponseProps) {
  const words = countWords(value)
  return (
    <div className="flex flex-col gap-2">
      <Textarea
        id={id}
        aria-labelledby={labelledBy}
        aria-describedby={`${id}-hint`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={8}
        className="min-h-48 text-[15px]/relaxed"
      />
      <div id={`${id}-hint`} className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>{minWords ? `Aim for at least ${minWords} words. Explain your reasoning in your own words.` : "Explain your reasoning in your own words."}</span>
        <span className="font-mono" aria-live="polite">
          {words} {words === 1 ? "word" : "words"}
        </span>
      </div>
    </div>
  )
}

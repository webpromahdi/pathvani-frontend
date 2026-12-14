"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"

type ChoiceResponseProps = {
  questionId: string
  options: { id: string; label: string }[]
  value: string | undefined
  onChange: (optionId: string) => void
  labelledBy: string
}

export default function ChoiceResponse({ questionId, options, value, onChange, labelledBy }: ChoiceResponseProps) {
  return (
    <RadioGroup value={value ?? ""} onValueChange={onChange} aria-labelledby={labelledBy} className="gap-3">
      {options.map((option, index) => {
        const id = `${questionId}-${option.id}`
        const selected = value === option.id
        return (
          <label
            key={option.id}
            htmlFor={id}
            className={cn(
              "flex min-h-14 cursor-pointer items-center gap-4 border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              selected ? "border-primary bg-secondary/60 ring-1 ring-primary" : "hover:border-primary/40",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 shrink-0 items-center justify-center border font-mono text-xs",
                selected ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              {String.fromCharCode(65 + index)}
            </span>
            <span className="min-w-0 flex-1 text-[15px] break-words text-foreground">{option.label}</span>
            <RadioGroupItem id={id} value={option.id} className="sr-only" />
          </label>
        )
      })}
    </RadioGroup>
  )
}

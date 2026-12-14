"use client"

import { CheckIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type ToggleTagGroupProps = {
  options: string[]
  value: string[]
  onChange: (value: string[]) => void
  label: string
  className?: string
}

/** Multi-select tags implemented as toggle buttons with `aria-pressed`. */
export default function ToggleTagGroup({ options, value, onChange, label, className }: ToggleTagGroupProps) {
  const toggle = (option: string) =>
    onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option])

  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((option) => {
        const selected = value.includes(option)
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(option)}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 border px-3 text-[13px] transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring",
              selected
                ? "border-primary bg-secondary font-medium text-primary"
                : "border-input bg-background text-foreground hover:border-primary/40",
            )}
          >
            {selected ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
            {option}
          </button>
        )
      })}
    </div>
  )
}

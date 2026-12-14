"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { weeklyHoursOptions } from "@/data/mocks/onboarding-options"
import { cn } from "@/lib/utils"

type WeeklyHoursFieldProps = {
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  describedBy?: string
}

export default function WeeklyHoursField({ value, onChange, invalid, describedBy }: WeeklyHoursFieldProps) {
  return (
    <RadioGroup
      value={value}
      onValueChange={onChange}
      aria-label="Weekly preparation time"
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className="grid-cols-2 gap-3"
    >
      {weeklyHoursOptions.map((option) => {
        const id = `hours-${option.value}`
        const selected = value === option.value
        return (
          <label
            key={option.value}
            htmlFor={id}
            className={cn(
              "flex cursor-pointer items-start gap-3 border p-3.5 transition-colors",
              selected ? "border-primary bg-secondary/60" : "hover:border-primary/40",
            )}
          >
            <RadioGroupItem id={id} value={option.value} className="mt-0.5" />
            <span className="flex flex-col">
              <span className="text-sm font-medium text-foreground">{option.label}</span>
              <span className="text-xs text-muted-foreground">{option.hint}</span>
            </span>
          </label>
        )
      })}
    </RadioGroup>
  )
}

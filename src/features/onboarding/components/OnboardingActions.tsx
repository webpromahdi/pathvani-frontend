"use client"

import type { ReactNode } from "react"
import { ArrowLeftIcon, ArrowRightIcon, Loader2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"

type OnboardingActionsProps = {
  onBack?: () => void
  backLabel?: string
  continueLabel?: string
  pending?: boolean
  disabled?: boolean
  /** Submit a form by id, or handle the click directly. */
  form?: string
  onContinue?: () => void
  status?: ReactNode
}

export default function OnboardingActions({
  onBack,
  backLabel = "Back",
  continueLabel = "Continue",
  pending,
  disabled,
  form,
  onContinue,
  status,
}: OnboardingActionsProps) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        {onBack ? (
          <Button type="button" variant="ghost" size="xl" className="w-full font-medium sm:w-auto" onClick={onBack}>
            <ArrowLeftIcon data-icon="inline-start" />
            {backLabel}
          </Button>
        ) : null}
        {status ? <span className="hidden text-xs text-muted-foreground sm:inline">{status}</span> : null}
      </div>
      <Button
        type={form ? "submit" : "button"}
        form={form}
        size="xl"
        className="w-full sm:w-auto sm:min-w-40"
        onClick={onContinue}
        disabled={disabled || pending}
        aria-busy={pending}
      >
        {pending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
        {continueLabel}
        {pending ? null : <ArrowRightIcon data-icon="inline-end" />}
      </Button>
    </div>
  )
}

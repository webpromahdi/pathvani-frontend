import type { ComponentProps, ReactNode } from "react"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export type TextFieldProps = ComponentProps<typeof Input> & {
  id: string
  label: string
  error?: string
  labelAction?: ReactNode
  hint?: ReactNode
  /** Replaces the default input, e.g. with PasswordInput. */
  control?: ReactNode
}

export default function TextField({ id, label, error, labelAction, hint, control, ...inputProps }: TextFieldProps) {
  const errorId = `${id}-error`
  return (
    <Field data-invalid={error ? true : undefined} className="gap-2">
      <div className="flex items-center justify-between gap-3">
        <FieldLabel htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </FieldLabel>
        {labelAction}
      </div>
      {control ?? (
        <Input id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} {...inputProps} />
      )}
      {hint}
      {error ? (
        <FieldError id={errorId} className="text-[13px]">
          {error}
        </FieldError>
      ) : null}
    </Field>
  )
}

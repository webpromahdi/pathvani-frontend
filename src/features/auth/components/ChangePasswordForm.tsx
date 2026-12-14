"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { changePasswordSchema, type ChangePasswordValues } from "@/features/auth/schemas"
import { useChangePasswordMutation } from "@/features/auth/hooks/use-auth-mutations"
import { getErrorMessage } from "@/features/auth/lib/errors"
import type { Session } from "@/types/auth"
import FormErrorAlert from "./FormErrorAlert"
import NewPasswordFields from "./NewPasswordFields"
import PasswordInput from "./PasswordInput"
import SubmitButton from "./SubmitButton"
import TextField from "./TextField"

type ChangePasswordFormProps = {
  mandatory: boolean
  onChanged: (session: Session) => void
  onCancel?: () => void
}

export default function ChangePasswordForm({ mandatory, onChanged, onCancel }: ChangePasswordFormProps) {
  const mutation = useChangePasswordMutation()
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit(({ currentPassword, password }) =>
    mutation.mutate({ currentPassword, newPassword: password }, { onSuccess: onChanged }),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormErrorAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />
      <FieldGroup className="gap-5">
        <TextField
          id="change-current"
          label={mandatory ? "Temporary password" : "Current password"}
          error={errors.currentPassword?.message}
          control={
            <PasswordInput
              id="change-current"
              autoComplete="current-password"
              placeholder={mandatory ? "Temporary password" : "Current password"}
              aria-invalid={errors.currentPassword ? true : undefined}
              aria-describedby={errors.currentPassword ? "change-current-error" : undefined}
              {...form.register("currentPassword")}
            />
          }
        />
        <NewPasswordFields
          idPrefix="change"
          register={form.register}
          errors={errors}
          password={form.watch("password")}
        />
      </FieldGroup>
      <div className="flex flex-col gap-3">
        <SubmitButton pending={mutation.isPending} pendingLabel="Updating password…">
          {mandatory ? "Set Password and Continue" : "Update Password"}
        </SubmitButton>
        {!mandatory && onCancel ? (
          <Button type="button" variant="ghost" size="xl" className="w-full font-medium" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  )
}

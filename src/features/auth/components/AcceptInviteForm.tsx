"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { FieldGroup } from "@/components/ui/field"
import { acceptInviteSchema, type AcceptInviteValues } from "@/features/auth/schemas"
import { useAcceptInviteMutation } from "@/features/auth/hooks/use-auth-mutations"
import { getErrorMessage } from "@/features/auth/lib/errors"
import type { PublicInvitation, Session } from "@/types/auth"
import FormErrorAlert from "./FormErrorAlert"
import PasswordInput from "./PasswordInput"
import SubmitButton from "./SubmitButton"
import TextField from "./TextField"

type AcceptInviteFormProps = {
  invitation: PublicInvitation
  onActivated: (session: Session) => void
}

export default function AcceptInviteForm({ invitation, onActivated }: AcceptInviteFormProps) {
  const mutation = useAcceptInviteMutation()
  const form = useForm<AcceptInviteValues>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { fullName: invitation.fullName, temporaryPassword: "" },
  })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) =>
    mutation.mutate({ token: invitation.token, ...values }, { onSuccess: onActivated }),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormErrorAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />
      <FieldGroup className="gap-5">
        <TextField id="invite-email" label="Email address" value={invitation.email} readOnly disabled />
        <TextField
          id="invite-name"
          label="Full name"
          autoComplete="name"
          error={errors.fullName?.message}
          {...form.register("fullName")}
        />
        <TextField
          id="invite-temp"
          label="Temporary password"
          error={errors.temporaryPassword?.message}
          hint={
            <p className="text-[13px] text-muted-foreground">
              Use the temporary password included in your invitation email. You&apos;ll set a new password next.
            </p>
          }
          control={
            <PasswordInput
              id="invite-temp"
              autoComplete="one-time-code"
              placeholder="Temporary password"
              aria-invalid={errors.temporaryPassword ? true : undefined}
              aria-describedby={errors.temporaryPassword ? "invite-temp-error" : undefined}
              {...form.register("temporaryPassword")}
            />
          }
        />
      </FieldGroup>
      <SubmitButton pending={mutation.isPending} pendingLabel="Activating account…">
        Activate Account
      </SubmitButton>
    </form>
  )
}

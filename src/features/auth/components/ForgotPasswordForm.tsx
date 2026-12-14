"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/features/auth/schemas"
import { useForgotPasswordMutation } from "@/features/auth/hooks/use-auth-mutations"
import { getErrorMessage } from "@/features/auth/lib/errors"
import FormErrorAlert from "./FormErrorAlert"
import SubmitButton from "./SubmitButton"
import TextField from "./TextField"

export default function ForgotPasswordForm({ onSubmitted }: { onSubmitted: (email: string) => void }) {
  const mutation = useForgotPasswordMutation()
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  })

  const onSubmit = form.handleSubmit(({ email }) =>
    mutation.mutate(email, { onSuccess: (result) => onSubmitted(result.email) }),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormErrorAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />
      <TextField
        id="forgot-email"
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <SubmitButton pending={mutation.isPending} pendingLabel="Sending link…">
        Send Reset Link
      </SubmitButton>
    </form>
  )
}

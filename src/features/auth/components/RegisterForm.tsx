"use client"

import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import AppLink from "@/components/shared/AppLink"
import { ROUTES } from "@/lib/routes"
import { registerSchema, type RegisterValues } from "@/features/auth/schemas"
import { useRegisterMutation } from "@/features/auth/hooks/use-auth-mutations"
import { getErrorMessage } from "@/features/auth/lib/errors"
import type { PendingVerification, Session } from "@/types/auth"
import AuthDivider from "./AuthDivider"
import FormErrorAlert from "./FormErrorAlert"
import GoogleSignInButton from "./GoogleSignInButton"
import PasswordInput from "./PasswordInput"
import PasswordRequirements from "./PasswordRequirements"
import SubmitButton from "./SubmitButton"
import TextField from "./TextField"

type RegisterFormProps = {
  onRegistered: (pending: PendingVerification) => void
  onGoogleSuccess: (session: Session) => void
}

export default function RegisterForm({ onRegistered, onGoogleSuccess }: RegisterFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const register = useRegisterMutation()
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "", acceptTerms: false },
  })
  const { errors } = form.formState
  const password = form.watch("password")

  const onSubmit = form.handleSubmit(({ fullName, email, password: value }) => {
    setFormError(null)
    register.mutate(
      { fullName, email, password: value },
      { onSuccess: onRegistered, onError: (error) => setFormError(getErrorMessage(error)) },
    )
  })

  return (
    <div className="flex flex-col gap-6">
      <GoogleSignInButton onSuccess={onGoogleSuccess} onError={setFormError} disabled={register.isPending} />
      <AuthDivider />
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
        <FormErrorAlert message={formError} />
        <FieldGroup className="gap-5">
          <TextField
            id="register-name"
            label="Full name"
            autoComplete="name"
            placeholder="Your full name"
            error={errors.fullName?.message}
            {...form.register("fullName")}
          />
          <TextField
            id="register-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            error={errors.email?.message}
            {...form.register("email")}
          />
          <TextField
            id="register-password"
            label="Password"
            error={errors.password?.message}
            hint={<PasswordRequirements id="register-password-rules" value={password} />}
            control={
              <PasswordInput
                id="register-password"
                autoComplete="new-password"
                placeholder="Create a password"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby="register-password-rules"
                {...form.register("password")}
              />
            }
          />
          <TextField
            id="register-confirm"
            label="Confirm password"
            error={errors.confirmPassword?.message}
            control={
              <PasswordInput
                id="register-confirm"
                autoComplete="new-password"
                placeholder="Repeat your password"
                aria-invalid={errors.confirmPassword ? true : undefined}
                aria-describedby={errors.confirmPassword ? "register-confirm-error" : undefined}
                {...form.register("confirmPassword")}
              />
            }
          />
          <Controller
            control={form.control}
            name="acceptTerms"
            render={({ field }) => (
              <Field orientation="horizontal" data-invalid={errors.acceptTerms ? true : undefined} className="items-start gap-3">
                <Checkbox
                  id="register-terms"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  aria-invalid={errors.acceptTerms ? true : undefined}
                  className="mt-0.5"
                />
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="register-terms" className="block text-[13px]/relaxed font-normal text-muted-foreground">
                    I agree to the{" "}
                    <AppLink href={ROUTES.terms} className="font-medium text-primary underline underline-offset-4">
                      Terms of Service
                    </AppLink>{" "}
                    and acknowledge the{" "}
                    <AppLink href={ROUTES.privacy} className="font-medium text-primary underline underline-offset-4">
                      Privacy Policy
                    </AppLink>
                    .
                  </FieldLabel>
                  {errors.acceptTerms ? (
                    <FieldError className="text-[13px]">{errors.acceptTerms.message}</FieldError>
                  ) : null}
                </div>
              </Field>
            )}
          />
        </FieldGroup>
        <SubmitButton pending={register.isPending} pendingLabel="Creating account…">
          Create Account
        </SubmitButton>
      </form>
    </div>
  )
}

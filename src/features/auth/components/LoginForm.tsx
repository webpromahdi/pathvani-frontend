"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { FieldGroup } from "@/components/ui/field"
import AppLink from "@/components/shared/AppLink"
import { ROUTES } from "@/lib/routes"
import { loginSchema, type LoginValues } from "@/features/auth/schemas"
import { useLoginMutation } from "@/features/auth/hooks/use-auth-mutations"
import { getErrorCode, getErrorMessage } from "@/features/auth/lib/errors"
import { isServiceError } from "@/services/mock-client"
import type { Session } from "@/types/auth"
import AuthDivider from "./AuthDivider"
import DemoAccountsPanel from "./DemoAccountsPanel"
import FormErrorAlert from "./FormErrorAlert"
import GoogleSignInButton from "./GoogleSignInButton"
import PasswordInput from "./PasswordInput"
import SubmitButton from "./SubmitButton"
import TextField from "./TextField"

type LoginFormProps = {
  onSuccess: (session: Session) => void
  onUnverified: (email: string) => void
  defaultEmail?: string
}

export default function LoginForm({ onSuccess, onUnverified, defaultEmail = "" }: LoginFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const login = useLoginMutation()
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: defaultEmail, password: "" },
  })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    login.mutate(values, {
      onSuccess,
      onError: (error) => {
        if (getErrorCode(error) === "email_not_verified" && isServiceError(error)) {
          onUnverified(error.details?.email ?? values.email)
          return
        }
        setFormError(getErrorMessage(error))
        form.setValue("password", "")
        form.setFocus("password")
      },
    })
  })

  return (
    <div className="flex flex-col gap-6">
      <GoogleSignInButton onSuccess={onSuccess} onError={setFormError} disabled={login.isPending} />
      <AuthDivider />
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
        <FormErrorAlert message={formError} />
        <FieldGroup className="gap-5">
          <TextField
            id="login-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            error={errors.email?.message}
            {...form.register("email")}
          />
          <TextField
            id="login-password"
            label="Password"
            error={errors.password?.message}
            labelAction={
              <AppLink
                href={ROUTES.forgotPassword}
                className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
              >
                Forgot password?
              </AppLink>
            }
            control={
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                placeholder="Enter your password"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? "login-password-error" : undefined}
                {...form.register("password")}
              />
            }
          />
        </FieldGroup>
        <SubmitButton pending={login.isPending} pendingLabel="Logging in…">
          Log In
        </SubmitButton>
      </form>
      <DemoAccountsPanel
        onSelect={(account) => {
          setFormError(null)
          form.reset({ email: account.email, password: account.password })
        }}
      />
    </div>
  )
}

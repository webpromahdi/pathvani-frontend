"use client"

import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { OTP_RESEND_SECONDS } from "@/data/mocks/accounts"
import { useCountdown } from "@/hooks/use-countdown"
import { otpSchema, type OtpValues } from "@/features/auth/schemas"
import { useResendCodeMutation, useVerifyEmailMutation } from "@/features/auth/hooks/use-auth-mutations"
import { getErrorCode, getErrorMessage } from "@/features/auth/lib/errors"
import type { Session } from "@/types/auth"
import FormErrorAlert from "./FormErrorAlert"
import SubmitButton from "./SubmitButton"

type OtpVerificationFormProps = {
  onVerified: (session: Session) => void
}

export default function OtpVerificationForm({ onVerified }: OtpVerificationFormProps) {
  const [error, setError] = useState<{ title: string; message: string } | null>(null)
  const verify = useVerifyEmailMutation()
  const resend = useResendCodeMutation()
  const countdown = useCountdown(OTP_RESEND_SECONDS)
  const form = useForm<OtpValues>({ resolver: zodResolver(otpSchema), defaultValues: { code: "" } })
  const fieldError = form.formState.errors.code?.message

  const onSubmit = form.handleSubmit(({ code }) => {
    setError(null)
    verify.mutate(code, {
      onSuccess: onVerified,
      onError: (err) => {
        const expired = getErrorCode(err) === "expired_code"
        setError({ title: expired ? "Code expired" : "Verification failed", message: getErrorMessage(err) })
        form.reset({ code: "" })
      },
    })
  })

  const onResend = () => {
    resend.mutate(undefined, {
      onSuccess: () => {
        setError(null)
        form.reset({ code: "" })
        countdown.restart()
        toast.success("A new verification code has been sent.")
      },
      onError: (err) => setError({ title: "Could not resend code", message: getErrorMessage(err) }),
    })
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormErrorAlert title={error?.title} message={error?.message ?? null} />
      <Controller
        control={form.control}
        name="code"
        render={({ field }) => (
          <Field data-invalid={fieldError ? true : undefined} className="gap-3">
            <FieldLabel htmlFor="otp-code" className="text-sm font-medium text-foreground">
              Verification code
            </FieldLabel>
            <InputOTP
              id="otp-code"
              maxLength={6}
              inputMode="numeric"
              pattern="^[0-9]*$"
              autoComplete="one-time-code"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-invalid={fieldError ? true : undefined}
              containerClassName="w-full"
            >
              <InputOTPGroup className="w-full">
                {Array.from({ length: 6 }, (_, index) => (
                  <InputOTPSlot
                    key={index}
                    index={index}
                    aria-invalid={fieldError ? true : undefined}
                    className="h-12 flex-1 font-mono text-lg sm:h-14"
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
            {fieldError ? <FieldError className="text-[13px]">{fieldError}</FieldError> : null}
          </Field>
        )}
      />
      <SubmitButton pending={verify.isPending} pendingLabel="Verifying…">
        Verify Email
      </SubmitButton>
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <span>Didn&apos;t receive a code?</span>
        {countdown.isRunning ? (
          <span aria-live="polite" className="font-mono text-[13px]">
            Resend in 0:{String(countdown.seconds).padStart(2, "0")}
          </span>
        ) : (
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-sm font-medium"
            onClick={onResend}
            disabled={resend.isPending}
          >
            {resend.isPending ? "Sending…" : "Resend code"}
          </Button>
        )}
      </div>
    </form>
  )
}

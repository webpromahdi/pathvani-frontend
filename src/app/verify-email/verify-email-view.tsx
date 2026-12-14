"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import ClientRedirect from "@/components/shared/ClientRedirect"
import { LoadingState } from "@/components/shared/QueryState"
import AuthFormHeader from "@/features/auth/components/AuthFormHeader"
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel"
import OtpVerificationForm from "@/features/auth/components/OtpVerificationForm"
import PrototypeNote from "@/features/auth/components/PrototypeNote"
import { useSession } from "@/features/auth/hooks/use-session"
import { MOCK_EXPIRED_OTP_CODE, MOCK_OTP_CODE } from "@/data/mocks/accounts"
import { maskEmail } from "@/lib/format"
import { LEARNER_ROUTES, ROUTES, getPostAuthDestination } from "@/lib/routes"
import { authService } from "@/services/auth-service"
import type { Session } from "@/types/auth"

export default function VerifyEmailView() {
  const router = useRouter()
  const { user, isHydrated } = useSession()
  const [verified, setVerified] = useState<Session | null>(null)

  if (verified) {
    return (
      <AuthStatusPanel
        tone="success"
        title="Email verified"
        description="Your learner account is active. Next, choose your Career Track, complete your profile and take your free diagnostic."
      >
        <Button size="xl" className="w-full" onClick={() => router.replace(LEARNER_ROUTES.onboardingTrack)}>
          Choose Career Track
        </Button>
      </AuthStatusPanel>
    )
  }

  if (!isHydrated) return <LoadingState className="py-16" />
  if (user) return <ClientRedirect to={getPostAuthDestination(user)} />

  const pending = authService.getPendingVerification()
  if (!pending) {
    return (
      <AuthStatusPanel
        tone="info"
        title="No verification in progress"
        description="Create an account or log in to receive a verification code."
      >
        <Button asChild size="xl" className="w-full">
          <AppLink href={ROUTES.register}>Create Account</AppLink>
        </Button>
        <Button asChild variant="outline" size="xl" className="w-full">
          <AppLink href={ROUTES.login}>Log In</AppLink>
        </Button>
      </AuthStatusPanel>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthFormHeader
        title="Verify your email"
        description={
          <>
            We sent a 6-digit code to <span className="font-medium break-all text-foreground">{maskEmail(pending.email)}</span>.
            Enter it below to activate your account.
          </>
        }
      />
      <OtpVerificationForm onVerified={setVerified} />
      <div className="flex flex-col gap-4 border-t pt-6">
        <Button
          type="button"
          variant="ghost"
          size="xl"
          className="w-full font-medium"
          onClick={() => {
            authService.cancelPendingVerification()
            router.push(ROUTES.register)
          }}
        >
          Use a different email
        </Button>
        <PrototypeNote>
          <p>
            Use <code>{MOCK_OTP_CODE}</code> to verify. Enter <code>{MOCK_EXPIRED_OTP_CODE}</code> to see the expired
            state; any other code is rejected.
          </p>
        </PrototypeNote>
      </div>
    </div>
  )
}

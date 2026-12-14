"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { InfoIcon } from "lucide-react"
import AppLink from "@/components/shared/AppLink"
import AuthFormHeader from "@/features/auth/components/AuthFormHeader"
import RegisterForm from "@/features/auth/components/RegisterForm"
import { ROUTES, resolveAuthRedirect } from "@/lib/routes"

export default function RegisterView() {
  const router = useRouter()
  const params = useSearchParams()
  const selectedPass = params.get("plan") === "three-month-pass"

  return (
    <div className="flex flex-col gap-8">
      <AuthFormHeader
        title="Create your learner account"
        description="Start with a free diagnostic. You'll choose your Career Track after signing up."
      />
      {selectedPass ? (
        <p className="flex gap-2.5 border-l-2 border-primary bg-secondary px-4 py-3 text-[13px]/relaxed text-secondary-foreground">
          <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          You selected the 3-Month Pass. Every learner begins with the free diagnostic, then upgrades when ready.
        </p>
      ) : null}
      <RegisterForm
        onRegistered={() => router.push(ROUTES.verifyEmail)}
        onGoogleSuccess={(session) => router.replace(resolveAuthRedirect(session.user, null))}
      />
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        <p>
          Already have an account?{" "}
          <AppLink href={ROUTES.login} className="font-medium text-primary underline-offset-4 hover:underline">
            Log in
          </AppLink>
        </p>
        <p className="text-[13px]">
          Mentor, Platform Admin and Recruiter accounts are created by invitation only.
        </p>
      </div>
    </div>
  )
}

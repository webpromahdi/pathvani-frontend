"use client"

import { CircleCheckIcon, KeyRoundIcon, LogOutIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import { ROUTES } from "@/lib/routes"
import type { Learner } from "@/types/learner"

export default function SecuritySettings({ learner, onLogout }: { learner: Learner; onLogout: () => void }) {
  return (
    <div className="flex max-w-xl flex-col gap-8">
      <dl className="flex flex-col divide-y border-y text-sm">
        <div className="flex items-center justify-between gap-4 py-4">
          <dt className="text-muted-foreground">Email verification</dt>
          <dd className="inline-flex items-center gap-1.5 font-medium text-success">
            <CircleCheckIcon className="size-4" aria-hidden="true" />
            {learner.emailVerified ? "Verified" : "Pending"}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-4">
          <dt className="text-muted-foreground">Sign-in method</dt>
          <dd className="font-medium text-foreground">{learner.provider === "google" ? "Google (simulated)" : "Email and password"}</dd>
        </div>
      </dl>
      <section aria-labelledby="password-title" className="flex flex-col gap-3">
        <h3 id="password-title" className="text-base font-semibold">
          Password
        </h3>
        <p className="text-sm text-muted-foreground">Change the password you use to log in to Pathvani.</p>
        <Button asChild variant="outline" size="xl" className="w-fit">
          <AppLink href={ROUTES.changePassword}>
            <KeyRoundIcon data-icon="inline-start" />
            Change Password
          </AppLink>
        </Button>
      </section>
      <section aria-labelledby="session-title" className="flex flex-col gap-3 border-t pt-8">
        <h3 id="session-title" className="text-base font-semibold">
          Session
        </h3>
        <p className="text-sm text-muted-foreground">Log out of Pathvani on this device.</p>
        <Button variant="outline" size="xl" className="w-fit text-destructive hover:text-destructive" onClick={onLogout}>
          <LogOutIcon data-icon="inline-start" />
          Log Out
        </Button>
      </section>
    </div>
  )
}

"use client"

import { ArrowRightIcon, CircleDashedIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import ClientRedirect from "@/components/shared/ClientRedirect"
import Eyebrow from "@/components/shared/Eyebrow"
import { useSession } from "@/features/auth/hooks/use-session"
import { useDocumentTitle } from "@/hooks/use-document-title"
import { ROLE_LABELS } from "@/lib/roles"
import { ROUTES, getPostAuthDestination, roleFromSegment } from "@/lib/routes"
import type { UserRole } from "@/types/auth"

const upcoming: Record<UserRole, string[]> = {
  learner: ["Onboarding and Career Track selection", "CV upload", "Free diagnostic assessment", "Skill-Gap Report and Skill Map"],
  mentor: ["Interview schedule", "Learner assessments", "Feedback and scoring"],
  platform_admin: ["User and invitation management", "Career Track content", "Platform settings"],
  recruiter: ["Verified candidate access", "Readiness Passport review", "Opportunity management"],
}

export default function WorkspacePlaceholderView({ segment }: { segment: string }) {
  const { user } = useSession()
  const role = roleFromSegment(segment)
  useDocumentTitle(role ? `${ROLE_LABELS[role]} Workspace` : "Workspace")

  if (!user) return null
  if (role === "learner" || role !== user.role) return <ClientRedirect to={getPostAuthDestination(user)} />

  const firstName = user.fullName.split(" ")[0]
  const details: [string, string][] = [
    ["Name", user.fullName],
    ["Email", user.email],
    ["Role", ROLE_LABELS[user.role]],
    ["Sign-in method", user.provider === "google" ? "Google (simulated)" : "Email and password"],
  ]

  return (
    <div className="container-site py-12 sm:py-16">
      <div className="flex max-w-3xl flex-col gap-4">
        <Eyebrow>{ROLE_LABELS[user.role]} workspace</Eyebrow>
        <h1 className="text-page font-semibold sm:text-section">Welcome, {firstName}</h1>
        <p className="text-lg/relaxed text-muted-foreground">
          You&apos;re signed in. This temporary destination confirms role-based routing while your workspace is
          being built.
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <section aria-labelledby="account-title" className="flex flex-col gap-4">
          <h2 id="account-title" className="text-base font-semibold">
            Account
          </h2>
          <dl className="divide-y border bg-background">
            {details.map(([label, value]) => (
              <div key={label} className="grid gap-1 px-5 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-sm font-medium break-all text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <Button asChild variant="outline" size="xl" className="w-fit">
            <AppLink href={ROUTES.changePassword}>Change password</AppLink>
          </Button>
        </section>

        <section aria-labelledby="upcoming-title" className="flex flex-col gap-4">
          <h2 id="upcoming-title" className="text-base font-semibold">
            Coming to this workspace
          </h2>
          <ul className="divide-y border-y">
            {upcoming[user.role].map((item) => (
              <li key={item} className="flex items-center gap-3 py-3.5 text-[15px] text-foreground">
                <CircleDashedIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <AppLink
            href={ROUTES.careerTracks}
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Browse Career Tracks
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </AppLink>
        </section>
      </div>
    </div>
  )
}

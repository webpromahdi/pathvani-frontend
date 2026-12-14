"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import { LoadingState } from "@/components/shared/QueryState"
import AcceptInviteForm from "@/features/auth/components/AcceptInviteForm"
import AuthFormHeader from "@/features/auth/components/AuthFormHeader"
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel"
import PrototypeNote from "@/features/auth/components/PrototypeNote"
import { useInvitation } from "@/features/auth/hooks/use-auth-queries"
import { getErrorCode } from "@/features/auth/lib/errors"
import { seedInvitations } from "@/data/mocks/accounts"
import { ROLE_LABELS } from "@/lib/roles"
import { ROUTES, resolveAuthRedirect } from "@/lib/routes"

function DemoInvites() {
  return (
    <PrototypeNote>
      <p>Demo invitations:</p>
      <p className="flex flex-wrap gap-x-3 gap-y-1">
        {seedInvitations.map((invite) => (
          <AppLink key={invite.token} href={`${ROUTES.acceptInvite}?token=${invite.token}`}>
            {invite.status === "expired" ? "Expired" : ROLE_LABELS[invite.role]}
          </AppLink>
        ))}
      </p>
    </PrototypeNote>
  )
}

const errorCopy = {
  expired_invite: {
    tone: "expired" as const,
    title: "Invitation expired",
    description: "This invitation is no longer valid. Ask your Pathvani administrator to send a new one.",
  },
  used_invite: {
    tone: "info" as const,
    title: "Invitation already activated",
    description: "This account has already been activated. Log in with your email and password.",
  },
  invalid_invite: {
    tone: "error" as const,
    title: "Invalid invitation",
    description: "This invitation link is invalid. Check the link in your invitation email or contact your administrator.",
  },
}

export default function AcceptInviteView() {
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get("token")
  const invitation = useInvitation(token)

  if (invitation.isPending) return <LoadingState label="Checking invitation" className="py-16" />

  if (invitation.isError) {
    const code = getErrorCode(invitation.error) as keyof typeof errorCopy | null
    const copy = (code && errorCopy[code]) || errorCopy.invalid_invite
    return (
      <AuthStatusPanel tone={copy.tone} title={copy.title} description={copy.description}>
        <Button asChild size="xl" className="w-full">
          <AppLink href={ROUTES.login}>Go to Log In</AppLink>
        </Button>
        <DemoInvites />
      </AuthStatusPanel>
    )
  }

  const invite = invitation.data
  return (
    <div className="flex flex-col gap-8">
      <AuthFormHeader
        title="Activate your account"
        description="You've been invited to join Pathvani. Confirm your details to activate your account."
      />
      <dl className="grid grid-cols-2 border text-sm">
        <div className="flex flex-col gap-1 border-r p-4">
          <dt className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Role</dt>
          <dd className="font-medium text-primary">{ROLE_LABELS[invite.role]}</dd>
        </div>
        <div className="flex flex-col gap-1 p-4">
          <dt className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Invited by</dt>
          <dd className="font-medium text-foreground">{invite.invitedBy}</dd>
        </div>
      </dl>
      <AcceptInviteForm
        invitation={invite}
        onActivated={(session) => router.replace(resolveAuthRedirect(session.user, null))}
      />
      <PrototypeNote>
        <p>
          Demo temporary password: <code>Invite@123</code>. You&apos;ll be asked to replace it immediately.
        </p>
      </PrototypeNote>
    </div>
  )
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { getAuthDemoHints } from "@/api/clients/auth.client";
import { getErrorCode } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import PrototypeNote from "@/components/shared/PrototypeNote";
import { LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { isAuthMockMode } from "@/config/env";
import { ROLE_LABELS } from "@/config/roles";
import { ROUTES, resolveAuthRedirect } from "@/config/routes";
import AcceptInviteForm from "@/features/auth/components/AcceptInviteForm";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel";
import { useInvitation } from "@/features/auth/hooks/use-auth-queries";

function DemoInvites() {
	const hints = getAuthDemoHints();
	if (!hints) return null;
	return (
		<PrototypeNote scope="auth">
			<p>Demo invitations:</p>
			<p className="flex flex-wrap gap-x-3 gap-y-1">
				{hints.sampleInvitations.map((invite) => (
					<AppLink
						key={invite.token}
						href={`${ROUTES.acceptInvite}?token=${invite.token}`}
					>
						{invite.status === "expired" ? "Expired" : ROLE_LABELS[invite.role]}
					</AppLink>
				))}
			</p>
		</PrototypeNote>
	);
}

const errorCopy = {
	expired_invite: {
		tone: "expired" as const,
		title: "Invitation expired",
		description:
			"This invitation is no longer valid. Ask your Pathvani administrator to send a new one.",
	},
	used_invite: {
		tone: "info" as const,
		title: "Invitation already activated",
		description:
			"This account has already been activated. Log in with your email and password.",
	},
	invalid_invite: {
		tone: "error" as const,
		title: "Invalid invitation",
		description:
			"This invitation link is invalid. Check the link in your invitation email or contact your administrator.",
	},
};

export default function AcceptInviteView() {
	const router = useRouter();
	const params = useSearchParams();
	const token = params.get("token") ?? params.get("inviteToken");
	const email = params.get("email") ?? "";
	const invitation = useInvitation(token);

	if (!isAuthMockMode) {
		const trimmedToken = token?.trim() ?? "";
		if (trimmedToken.length < 16) {
			return (
				<AuthStatusPanel
					tone="error"
					title="Invalid invitation"
					description="This invitation link is missing a valid token. Open the link from your Pathvani invitation email or contact your administrator."
				>
					<Button asChild size="xl" className="w-full">
						<AppLink href={ROUTES.login}>Go to Log In</AppLink>
					</Button>
				</AuthStatusPanel>
			);
		}

		return (
			<div className="flex flex-col gap-8">
				<AuthFormHeader
					title="Activate your account"
					description="You've been invited to join Pathvani. Set a strong password to activate your account."
				/>
				<AcceptInviteForm
					mode="http"
					defaultEmail={email}
					inviteToken={trimmedToken}
					onActivated={(session) => {
						router.replace(resolveAuthRedirect(session.user, null));
						router.refresh();
					}}
				/>
			</div>
		);
	}

	if (invitation.isPending)
		return <LoadingState label="Checking invitation" className="py-16" />;

	if (invitation.isError) {
		const code = getErrorCode(invitation.error) as
			| keyof typeof errorCopy
			| null;
		const copy = (code && errorCopy[code]) || errorCopy.invalid_invite;
		return (
			<AuthStatusPanel
				tone={copy.tone}
				title={copy.title}
				description={copy.description}
			>
				<Button asChild size="xl" className="w-full">
					<AppLink href={ROUTES.login}>Go to Log In</AppLink>
				</Button>
				<DemoInvites />
			</AuthStatusPanel>
		);
	}

	const invite = invitation.data;
	return (
		<div className="flex flex-col gap-8">
			<AuthFormHeader
				title="Activate your account"
				description="You've been invited to join Pathvani. Confirm your details to activate your account."
			/>
			<dl className="grid grid-cols-2 border text-sm">
				<div className="flex flex-col gap-1 border-r p-4">
					<dt className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
						Role
					</dt>
					<dd className="font-medium text-primary">
						{ROLE_LABELS[invite.role]}
					</dd>
				</div>
				<div className="flex flex-col gap-1 p-4">
					<dt className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
						Invited by
					</dt>
					<dd className="font-medium text-foreground">{invite.invitedBy}</dd>
				</div>
			</dl>
			<AcceptInviteForm
				mode="mock"
				invitation={invite}
				onActivated={(session) => {
					router.replace(resolveAuthRedirect(session.user, null));
					router.refresh();
				}}
			/>
			<PrototypeNote scope="auth">
				<p>
					Demo temporary password: <code>Invite@123</code>. You&apos;ll be asked
					to replace it immediately.
				</p>
			</PrototypeNote>
		</div>
	);
}

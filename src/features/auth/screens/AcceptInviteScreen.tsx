"use client";

import { useRouter, useSearchParams } from "next/navigation";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { ROUTES, resolveAuthRedirect } from "@/config/routes";
import AcceptInviteForm from "@/features/auth/components/AcceptInviteForm";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel";

export default function AcceptInviteView() {
	const router = useRouter();
	const params = useSearchParams();
	const token = params.get("token") ?? params.get("inviteToken");
	const email = params.get("email") ?? "";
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

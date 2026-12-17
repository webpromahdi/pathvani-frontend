"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { getAuthDemoHints } from "@/api/clients/auth.client";
import AppLink from "@/components/shared/AppLink";
import PrototypeNote from "@/components/shared/PrototypeNote";
import { LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";
import { useResetTokenStatus } from "@/features/auth/hooks/use-auth-queries";

function DemoLinks() {
	const hints = getAuthDemoHints();
	if (!hints) return null;
	return (
		<PrototypeNote>
			<p>
				Demo links:{" "}
				<AppLink
					href={`${ROUTES.resetPassword}?token=${hints.resetTokens.valid}`}
				>
					valid
				</AppLink>{" "}
				·{" "}
				<AppLink
					href={`${ROUTES.resetPassword}?token=${hints.resetTokens.expired}`}
				>
					expired
				</AppLink>{" "}
				·{" "}
				<AppLink href={`${ROUTES.resetPassword}?token=unknown`}>
					invalid
				</AppLink>
			</p>
		</PrototypeNote>
	);
}

export default function ResetPasswordView() {
	const params = useSearchParams();
	const token = params.get("token");
	const status = useResetTokenStatus(token);
	const [completed, setCompleted] = useState(false);

	if (completed) {
		return (
			<AuthStatusPanel
				tone="success"
				title="Password updated"
				description="Your password has been reset. Log in with your new password to continue."
			>
				<Button asChild size="xl" className="w-full">
					<AppLink href={ROUTES.login}>Log In</AppLink>
				</Button>
			</AuthStatusPanel>
		);
	}

	if (status.isPending)
		return <LoadingState label="Checking reset link" className="py-16" />;

	if (
		status.data === "expired" ||
		status.data === "invalid" ||
		status.isError
	) {
		const expired = status.data === "expired";
		return (
			<AuthStatusPanel
				tone={expired ? "expired" : "error"}
				title={expired ? "Reset link expired" : "Invalid reset link"}
				description={
					expired
						? "For your security, reset links expire after 30 minutes. Request a new link to continue."
						: "This password reset link is invalid or has already been used. Request a new link to continue."
				}
			>
				<Button asChild size="xl" className="w-full">
					<AppLink href={ROUTES.forgotPassword}>Request a New Link</AppLink>
				</Button>
				<Button
					asChild
					variant="ghost"
					size="xl"
					className="w-full font-medium"
				>
					<AppLink href={ROUTES.login}>Back to Log In</AppLink>
				</Button>
				<DemoLinks />
			</AuthStatusPanel>
		);
	}

	return (
		<div className="flex flex-col gap-8">
			<AuthFormHeader
				title="Set a new password"
				description="Choose a strong password you haven't used before."
			/>
			<ResetPasswordForm
				token={token ?? ""}
				onReset={() => setCompleted(true)}
			/>
		</div>
	);
}

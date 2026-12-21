"use client";

import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";

export default function ResetPasswordView() {
	const params = useSearchParams();
	const defaultEmail = params.get("email") ?? "";
	const [completedEmail, setCompletedEmail] = useState<string | null>(null);

	useLayoutEffect(() => {
		return () => {
			setCompletedEmail(null);
		};
	}, []);

	if (completedEmail !== null) {
		const loginHref = completedEmail
			? `${ROUTES.login}?email=${encodeURIComponent(completedEmail)}`
			: ROUTES.login;
		return (
			<AuthStatusPanel
				tone="success"
				title="Password updated"
				description="Your password has been reset and all active sessions were signed out. Log in with your new password to continue."
			>
				<Button asChild size="xl" className="w-full">
					<AppLink href={loginHref}>Log In</AppLink>
				</Button>
			</AuthStatusPanel>
		);
	}

	return (
		<div className="flex flex-col gap-8">
			<AuthFormHeader
				title="Set a new password"
				description="Enter the 6-digit code from your email and choose a strong new password."
			/>
			<ResetPasswordForm
				defaultEmail={defaultEmail}
				onReset={(email) => setCompletedEmail(email)}
			/>
			<p className="text-sm text-muted-foreground">
				Need a reset code?{" "}
				<AppLink
					href={ROUTES.forgotPassword}
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					Request one here
				</AppLink>
			</p>
		</div>
	);
}

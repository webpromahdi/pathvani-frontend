"use client";

import { useState } from "react";
import { getAuthDemoHints } from "@/api/clients/auth.client";
import AppLink from "@/components/shared/AppLink";
import PrototypeNote from "@/components/shared/PrototypeNote";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel";
import ForgotPasswordForm from "@/features/auth/components/ForgotPasswordForm";

export default function ForgotPasswordView() {
	const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
	const demoHints = getAuthDemoHints();

	if (submittedEmail) {
		return (
			<AuthStatusPanel
				tone="success"
				title="Check your email"
				description={
					<>
						If an account exists for{" "}
						<span className="font-medium break-all text-foreground">
							{submittedEmail}
						</span>
						, we&apos;ve sent a link to reset your password. The link expires in
						30 minutes.
					</>
				}
			>
				<Button asChild size="xl" className="w-full">
					<AppLink href={ROUTES.login}>Back to Log In</AppLink>
				</Button>
				<Button
					variant="ghost"
					size="xl"
					className="w-full font-medium"
					onClick={() => setSubmittedEmail(null)}
				>
					Try a different email
				</Button>
				{demoHints ? (
					<PrototypeNote>
						<p>
							No email is sent in this prototype.{" "}
							<AppLink
								href={`${ROUTES.resetPassword}?token=${demoHints.resetTokens.valid}`}
							>
								Open the reset link
							</AppLink>
						</p>
					</PrototypeNote>
				) : null}
			</AuthStatusPanel>
		);
	}

	return (
		<div className="flex flex-col gap-8">
			<AuthFormHeader
				title="Forgot your password?"
				description="Enter the email address for your account and we'll send you a link to reset your password."
			/>
			<ForgotPasswordForm onSubmitted={setSubmittedEmail} />
			<p className="text-sm text-muted-foreground">
				Remembered it?{" "}
				<AppLink
					href={ROUTES.login}
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					Back to log in
				</AppLink>
			</p>
		</div>
	);
}

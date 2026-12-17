"use client";

import { useState } from "react";
import { getAuthDemoHints } from "@/api/clients/auth.client";
import type { ForgotPasswordResult } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import PrototypeNote from "@/components/shared/PrototypeNote";
import { Button } from "@/components/ui/button";
import { isAuthMockMode } from "@/config/env";
import { ROUTES } from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel";
import ForgotPasswordForm from "@/features/auth/components/ForgotPasswordForm";

export default function ForgotPasswordView() {
	const [submitted, setSubmitted] = useState<ForgotPasswordResult | null>(null);
	const demoHints = getAuthDemoHints();

	if (submitted) {
		const expiryMinutes = Math.max(
			1,
			Math.round((submitted.expiresInSeconds ?? 300) / 60),
		);

		return (
			<AuthStatusPanel
				tone="success"
				title="Check your email"
				description={
					isAuthMockMode ? (
						<>
							If an account exists for{" "}
							<span className="font-medium break-all text-foreground">
								{submitted.email}
							</span>
							, we&apos;ve sent a link to reset your password. The link expires
							in 30 minutes.
						</>
					) : (
						<>
							If an eligible account exists for{" "}
							<span className="font-medium break-all text-foreground">
								{submitted.email}
							</span>
							, we&apos;ve sent a 6-digit password reset code. The code expires
							in {expiryMinutes} minutes.
						</>
					)
				}
			>
				{!isAuthMockMode ? (
					<Button asChild size="xl" className="w-full">
						<AppLink
							href={`${ROUTES.resetPassword}?email=${encodeURIComponent(submitted.email)}`}
						>
							Enter Reset Code
						</AppLink>
					</Button>
				) : null}
				<Button
					asChild
					variant={isAuthMockMode ? "default" : "outline"}
					size="xl"
					className="w-full"
				>
					<AppLink href={ROUTES.login}>Back to Log In</AppLink>
				</Button>
				<Button
					variant="ghost"
					size="xl"
					className="w-full font-medium"
					onClick={() => setSubmitted(null)}
				>
					Try a different email
				</Button>
				{demoHints ? (
					<PrototypeNote scope="auth">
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
				description={
					isAuthMockMode
						? "Enter the email address for your account and we'll send you a link to reset your password."
						: "Enter the email address for your account and we'll send you a 6-digit code to reset your password."
				}
			/>
			<ForgotPasswordForm onSubmitted={setSubmitted} />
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

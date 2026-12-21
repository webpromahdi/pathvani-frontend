"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import type { Session } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import ClientRedirect from "@/components/shared/ClientRedirect";
import { LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { OTP_RESEND_SECONDS } from "@/config/auth";
import {
	getPostAuthDestination,
	LEARNER_ROUTES,
	ROUTES,
} from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel";
import OtpVerificationForm from "@/features/auth/components/OtpVerificationForm";
import { usePendingVerification } from "@/features/auth/hooks/use-auth-queries";
import { useSession } from "@/features/auth/hooks/use-session";
import { maskEmail } from "@/lib/format";

export default function VerifyEmailView() {
	const router = useRouter();
	const params = useSearchParams();
	const { user, isHydrated } = useSession();
	const { pending, cancel: cancelPendingVerification } =
		usePendingVerification();
	const [verified, setVerified] = useState<Session | null>(null);

	const emailFromQuery = params.get("email")?.trim().toLowerCase() ?? "";
	const targetEmail = pending?.email ?? emailFromQuery;

	// Reset transient verified state when Next.js Activity hides this route so a
	// subsequent registration does not restore a stale "Email verified" panel.
	useLayoutEffect(() => {
		return () => {
			setVerified(null);
		};
	}, []);

	const isCurrentEmailVerified =
		verified !== null &&
		user !== null &&
		(!targetEmail || verified.user.email.toLowerCase() === targetEmail);

	if (isCurrentEmailVerified) {
		return (
			<AuthStatusPanel
				tone="success"
				title="Email verified"
				description="Your learner account is active. Next, choose your Career Track, complete your profile and take your free Skill Test."
			>
				<Button
					size="xl"
					className="w-full"
					onClick={() => {
						setVerified(null);
						router.replace(LEARNER_ROUTES.onboardingTrack);
						router.refresh();
					}}
				>
					Choose Career Track
				</Button>
			</AuthStatusPanel>
		);
	}

	if (!isHydrated) return <LoadingState className="py-16" />;
	if (user) return <ClientRedirect to={getPostAuthDestination(user)} />;

	if (!targetEmail) {
		return (
			<AuthStatusPanel
				tone="info"
				title="No verification in progress"
				description="Create an account or log in to receive a verification code."
			>
				<Button asChild size="xl" className="w-full">
					<AppLink href={ROUTES.register}>Create Account</AppLink>
				</Button>
				<Button asChild variant="outline" size="xl" className="w-full">
					<AppLink href={ROUTES.login}>Log In</AppLink>
				</Button>
			</AuthStatusPanel>
		);
	}

	const initialCooldownSeconds =
		pending?.resendAvailableInSeconds ?? OTP_RESEND_SECONDS;

	return (
		<div className="flex flex-col gap-8">
			<AuthFormHeader
				title="Verify your email"
				description={
					<>
						We sent a 6-digit code to{" "}
						<span className="font-medium break-all text-foreground">
							{maskEmail(targetEmail)}
						</span>
						. Enter it below to activate your account.
					</>
				}
			/>
			<OtpVerificationForm
				key={targetEmail}
				email={targetEmail}
				initialCooldownSeconds={initialCooldownSeconds}
				onVerified={setVerified}
			/>
			<div className="flex flex-col gap-4 border-t pt-6">
				<Button
					type="button"
					variant="ghost"
					size="xl"
					className="w-full font-medium"
					onClick={() => {
						cancelPendingVerification();
						router.push(ROUTES.register);
					}}
				>
					Use a different email
				</Button>
			</div>
		</div>
	);
}

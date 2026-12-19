"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import type { DemoAccountOption } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import { ROUTES, resolveAuthRedirect } from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import LoginForm from "@/features/auth/components/LoginForm";

export default function LoginView({
	demoAccounts = [],
}: {
	demoAccounts?: DemoAccountOption[];
}) {
	const router = useRouter();
	const params = useSearchParams();
	const redirect = params.get("redirect");
	const passwordChanged = params.get("reason") === "password_changed";

	return (
		<div className="flex flex-col gap-6">
			<AuthFormHeader
				title="Welcome back"
				description="Continue your preparation and pick up where you left off."
			/>
			{passwordChanged ? (
				<p
					role="status"
					className="flex gap-2.5 border-l-2 border-success bg-secondary px-4 py-3 text-[13px]/relaxed text-secondary-foreground"
				>
					<CheckCircle2Icon
						className="mt-0.5 size-4 shrink-0 text-success"
						aria-hidden="true"
					/>
					Your password was updated and all active sessions were signed out. Log
					in with your new password to continue.
				</p>
			) : null}
			<LoginForm
				defaultEmail={params.get("email") ?? ""}
				redirect={redirect}
				demoAccounts={demoAccounts}
				onSuccess={(session) => {
					router.replace(resolveAuthRedirect(session.user, redirect));
					router.refresh();
				}}
				onUnverified={(email) =>
					router.push(
						`${ROUTES.verifyEmail}?email=${encodeURIComponent(email)}`,
					)
				}
			/>
			<div className="text-sm text-muted-foreground">
				<p>
					New to Pathvani?{" "}
					<AppLink
						href={ROUTES.register}
						className="font-semibold text-primary underline-offset-4 hover:underline"
					>
						Create an account
					</AppLink>
				</p>
			</div>
		</div>
	);
}

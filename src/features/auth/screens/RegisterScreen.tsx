"use client";

import { InfoIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import AppLink from "@/components/shared/AppLink";
import { ROUTES, resolveAuthRedirect } from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import RegisterForm from "@/features/auth/components/RegisterForm";

export default function RegisterView() {
	const router = useRouter();
	const params = useSearchParams();
	const selectedPass = params.get("plan") === "three-month-pass";

	return (
		<div className="flex flex-col gap-6">
			<AuthFormHeader
				title="Create your learner account"
				description="Sign up for free and discover your skill gaps."
			/>
			{selectedPass ? (
				<p className="flex gap-2.5 border-l-2 border-primary bg-secondary px-4 py-3 text-[13px]/relaxed text-secondary-foreground">
					<InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
					You selected the 3-Month Pass. Every learner begins with the free
					Skill Test, then upgrades when ready.
				</p>
			) : null}
			<RegisterForm
				onRegistered={(pending) =>
					router.push(
						`${ROUTES.verifyEmail}?email=${encodeURIComponent(pending.email)}`,
					)
				}
				onGoogleSuccess={(session) => {
					router.replace(resolveAuthRedirect(session.user, null));
					router.refresh();
				}}
			/>
			<div className="text-sm text-muted-foreground">
				<p>
					Already have an account?{" "}
					<AppLink
						href={ROUTES.login}
						className="font-semibold text-primary underline-offset-4 hover:underline"
					>
						Log in
					</AppLink>
				</p>
			</div>
		</div>
	);
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import AppLink from "@/components/shared/AppLink";
import { ROUTES, resolveAuthRedirect } from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import LoginForm from "@/features/auth/components/LoginForm";

export default function LoginView() {
	const router = useRouter();
	const params = useSearchParams();

	return (
		<div className="flex flex-col gap-6">
			<AuthFormHeader
				title="Welcome back"
				description="Continue your preparation and pick up where you left off."
			/>
			<LoginForm
				defaultEmail={params.get("email") ?? ""}
				onSuccess={(session) =>
					router.replace(
						resolveAuthRedirect(session.user, params.get("redirect")),
					)
				}
				onUnverified={() => router.push(ROUTES.verifyEmail)}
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

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
	authClient,
	consumeOAuthRedirectHint,
} from "@/api/clients/auth.client";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { ROUTES, resolveAuthRedirect } from "@/config/routes";
import AuthStatusPanel from "@/features/auth/components/AuthStatusPanel";
import {
	authKeys,
	setAuthenticatedSessionCache,
} from "@/features/auth/lib/session-cache";

/**
 * Completes the backend Google OAuth redirect (`GET /api/v1/auth/google/callback` ->
 * `${FRONTEND_URL}/auth/google/callback?status=success`) by verifying the cookie-backed
 * session via `GET /api/v1/auth/me` and routing to the user's workspace.
 */
export default function GoogleCallbackScreen() {
	const router = useRouter();
	const params = useSearchParams();
	const queryClient = useQueryClient();
	const status = params.get("status");
	const errorParam = params.get("error");
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	useEffect(() => {
		if (errorParam || (status && status !== "success")) {
			setErrorMessage(
				errorParam ||
					"Google sign-in could not be completed. Please try again.",
			);
			return;
		}

		let cancelled = false;
		queryClient
			.fetchQuery({
				queryKey: authKeys.session(),
				queryFn: authClient.getMe,
			})
			.then((session) => {
				if (cancelled) return;
				if (!session) {
					setErrorMessage(
						"Google sign-in could not be verified. Please try again.",
					);
					return;
				}
				setAuthenticatedSessionCache(queryClient, session);
				const redirectHint = consumeOAuthRedirectHint();
				router.replace(resolveAuthRedirect(session.user, redirectHint));
			})
			.catch((error) => {
				if (cancelled) return;
				setErrorMessage(getErrorMessage(error));
			});

		return () => {
			cancelled = true;
		};
	}, [errorParam, queryClient, router, status]);

	if (errorMessage) {
		return (
			<AuthStatusPanel
				tone="error"
				title="Google sign-in failed"
				description={errorMessage}
			>
				<Button asChild size="xl" className="w-full">
					<AppLink href={ROUTES.login}>Back to Log In</AppLink>
				</Button>
			</AuthStatusPanel>
		);
	}

	return <LoadingState label="Completing Google sign-in" className="py-16" />;
}

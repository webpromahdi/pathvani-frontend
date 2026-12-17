"use client";

import { getPostAuthDestination, ROUTES } from "@/config/routes";
import { useSession } from "@/features/auth/hooks/use-session";

/** Destination for every "Start Free Diagnostic" action. Phase 02 points learners to onboarding. */
export function useDiagnosticHref() {
	const { user } = useSession();
	return user ? getPostAuthDestination(user) : ROUTES.register;
}

"use client";

import { useSession } from "@/features/auth/hooks/use-session";
import { getPostAuthDestination, ROUTES } from "@/lib/routes";

/** Destination for every "Start Free Diagnostic" action. Phase 02 points learners to onboarding. */
export function useDiagnosticHref() {
	const { user } = useSession();
	return user ? getPostAuthDestination(user) : ROUTES.register;
}

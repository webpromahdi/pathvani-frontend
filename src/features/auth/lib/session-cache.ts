import type { QueryClient } from "@tanstack/react-query";
import type { Session } from "@/api/contracts/auth";

export const authKeys = {
	all: ["auth"] as const,
	session: () => ["auth", "session"] as const,
	resetToken: (token: string | null) => ["auth", "reset-token", token] as const,
	invitation: (token: string | null) => ["auth", "invitation", token] as const,
};

const WORKSPACE_QUERY_KEYS = [
	["learner"],
	["mentor"],
	["admin"],
	["recruiter"],
] as const;

/** Clears user session & all role workspace caches cleanly on sign-out or session expiry. */
export function clearAuthAndWorkspaceCaches(queryClient: QueryClient): void {
	queryClient.setQueryData<Session | null>(authKeys.session(), null);
	for (const queryKey of WORKSPACE_QUERY_KEYS) {
		queryClient.removeQueries({ queryKey });
	}
}

/** Updates the active session in cache and clears stale caches if switching accounts. */
export function setAuthenticatedSessionCache(
	queryClient: QueryClient,
	session: Session,
): void {
	const previous = queryClient.getQueryData<Session | null>(authKeys.session());
	if (previous && previous.user.id !== session.user.id) {
		for (const queryKey of WORKSPACE_QUERY_KEYS) {
			queryClient.removeQueries({ queryKey });
		}
	}
	queryClient.setQueryData<Session | null>(authKeys.session(), session);
}

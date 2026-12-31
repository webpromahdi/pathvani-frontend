import type { QueryClient } from "@tanstack/react-query";
import { httpSessionStore } from "@/api/auth-session-store";
import {
	type BackendAuthUser,
	createSessionFromBackendUser,
	type Session,
} from "@/api/contracts/auth";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import type { MentorProfileResponse } from "@/api/contracts/mentor";

export const authKeys = {
	all: ["auth"] as const,
	session: () => ["auth", "session"] as const,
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

/**
 * Synchronizes the current user's updated profile or avatar immediately across:
 * - in-memory HTTP session store + BroadcastChannel cross-tab sync
 * - TanStack Query `["auth", "session"]`
 * - Learner journey cache (`["learner", userId, "journey"]`)
 * - Mentor profile drawer cache (`["mentor", userId, "profile"]`)
 */
export function syncAuthenticatedUserCaches(
	queryClient: QueryClient,
	rawUser: BackendAuthUser,
): Session {
	const nextSession = createSessionFromBackendUser(rawUser);
	const user = nextSession.user;

	httpSessionStore.setSession(nextSession, { broadcast: true });
	setAuthenticatedSessionCache(queryClient, nextSession);

	queryClient.setQueryData<LearnerJourney>(
		["learner", user.id, "journey"],
		(existing) => {
			if (!existing) return existing;
			return {
				...existing,
				learner: {
					...existing.learner,
					fullName: user.fullName,
					avatarUrl: user.avatarUrl ?? null,
					personal: {
						...existing.learner.personal,
						phone: user.phone ?? undefined,
					},
				},
			};
		},
	);

	queryClient.setQueryData<MentorProfileResponse>(
		["mentor", user.id, "profile"],
		(existing) => {
			if (!existing) return existing;
			return {
				...existing,
				account: {
					...existing.account,
					fullName: user.fullName,
					avatarUrl: user.avatarUrl ?? null,
					phone: user.phone ?? null,
				},
				profile: {
					...existing.profile,
					avatarUrl: user.avatarUrl ?? null,
				},
			};
		},
	);

	if (user.role === "learner") {
		void queryClient.invalidateQueries({
			queryKey: ["learner", user.id, "journey"],
		});
	} else if (user.role === "mentor") {
		void queryClient.invalidateQueries({
			queryKey: ["mentor", user.id, "profile"],
		});
	}

	return nextSession;
}

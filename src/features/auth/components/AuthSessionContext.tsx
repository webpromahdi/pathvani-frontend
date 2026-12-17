"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useRef,
	useSyncExternalStore,
} from "react";
import { httpSessionStore } from "@/api/auth-session-store";
import { authClient } from "@/api/clients/auth.client";
import type { Session } from "@/api/contracts/auth";
import { registerSessionExpiredHandler } from "@/api/http-client";
import { isAuthMockMode } from "@/config/env";
import {
	authKeys,
	clearAuthAndWorkspaceCaches,
	setAuthenticatedSessionCache,
} from "@/features/auth/lib/session-cache";

export interface AuthSessionState {
	session: Session | null;
	isHydrated: boolean;
}

const AuthSessionContext = createContext<AuthSessionState | null>(null);
const ServerSessionContext = createContext<Session | undefined>(undefined);

const emptySubscribe = () => () => {};

/**
 * Root runtime session manager.
 * - In mock auth mode: reads browser-local mock session via `useSyncExternalStore`.
 * - In HTTP auth mode: synchronizes cookie-backed session via TanStack Query (`GET /api/v1/auth/me`),
 *   wires centralized refresh-failure cleanup, and listens for cross-tab sign-out signals.
 */
export function AuthSessionProvider({ children }: { children: ReactNode }) {
	const queryClient = useQueryClient();

	const mockSession = useSyncExternalStore(
		isAuthMockMode ? authClient.subscribe : emptySubscribe,
		isAuthMockMode ? authClient.getSession : () => null,
		() => null,
	);
	const clientMounted = useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	);

	const httpSessionQuery = useQuery<Session | null>({
		queryKey: authKeys.session(),
		queryFn: authClient.fetchSession,
		enabled: !isAuthMockMode,
		staleTime: 5 * 60 * 1000,
		retry: false,
		refetchOnWindowFocus: false,
		refetchOnReconnect: true,
	});

	useEffect(() => {
		if (isAuthMockMode) return;

		const unsubscribeExpired = registerSessionExpiredHandler(() => {
			httpSessionStore.clearSession({ broadcast: true });
			clearAuthAndWorkspaceCaches(queryClient);
		});

		const unsubscribeCrossTab = httpSessionStore.subscribeCrossTab((event) => {
			if (event.type === "SIGNED_OUT") {
				clearAuthAndWorkspaceCaches(queryClient);
			} else if (event.type === "SESSION_UPDATED") {
				void queryClient.invalidateQueries({ queryKey: authKeys.session() });
			}
		});

		return () => {
			unsubscribeExpired();
			unsubscribeCrossTab();
		};
	}, [queryClient]);

	const value: AuthSessionState = isAuthMockMode
		? {
				session: mockSession,
				isHydrated: clientMounted,
			}
		: {
				session:
					httpSessionQuery.data !== undefined ? httpSessionQuery.data : null,
				isHydrated: clientMounted && !httpSessionQuery.isPending,
			};

	return (
		<AuthSessionContext.Provider value={value}>
			{children}
		</AuthSessionContext.Provider>
	);
}

/**
 * Hydrates the client TanStack Query & in-memory HTTP session store from an
 * authoritative Server Component DAL check (`src/server/auth-gate.tsx`).
 * When `needsRefresh` is true (expired accessToken + valid refreshToken cookie),
 * waits for the client query's single-flight refresh to finish and calls `router.refresh()`.
 */
export function AuthSessionHydrator({
	session,
	needsRefresh = false,
	children,
}: {
	session: Session | null;
	needsRefresh?: boolean;
	children: ReactNode;
}) {
	const queryClient = useQueryClient();
	const router = useRouter();
	const rootSession = useContext(AuthSessionContext);
	const refreshedAfterRotationRef = useRef(false);

	useEffect(() => {
		if (isAuthMockMode || !session) return;
		httpSessionStore.setSession(session);
		setAuthenticatedSessionCache(queryClient, session);
	}, [queryClient, session]);

	useEffect(() => {
		if (isAuthMockMode || !needsRefresh || refreshedAfterRotationRef.current) {
			return;
		}
		if (rootSession?.isHydrated && rootSession.session) {
			refreshedAfterRotationRef.current = true;
			router.refresh();
		}
	}, [needsRefresh, rootSession?.isHydrated, rootSession?.session, router]);

	return (
		<ServerSessionContext.Provider value={session ?? undefined}>
			{children}
		</ServerSessionContext.Provider>
	);
}

export function useAuthSessionContext(): AuthSessionState {
	const root = useContext(AuthSessionContext);
	const serverSeed = useContext(ServerSessionContext);

	if (!root) {
		return { session: serverSeed ?? null, isHydrated: Boolean(serverSeed) };
	}

	if (!isAuthMockMode && !root.isHydrated && serverSeed) {
		return { session: serverSeed, isHydrated: true };
	}

	return root;
}

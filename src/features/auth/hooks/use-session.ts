"use client";

import { useAuthSessionContext } from "@/features/auth/components/AuthSessionContext";

export function useSession() {
	const { session, isHydrated } = useAuthSessionContext();
	return {
		session,
		user: session?.user ?? null,
		isAuthenticated: session !== null,
		isHydrated,
	};
}

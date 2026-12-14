"use client";

import { useSyncExternalStore } from "react";
import { authService } from "@/services/auth-service";

const emptySubscribe = () => () => {};

export function useSession() {
	const session = useSyncExternalStore(
		authService.subscribe,
		authService.getSession,
		() => null,
	);
	const isHydrated = useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	);
	return {
		session,
		user: session?.user ?? null,
		isAuthenticated: session !== null,
		isHydrated,
	};
}

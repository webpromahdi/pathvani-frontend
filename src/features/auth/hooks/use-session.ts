"use client";

import { useSyncExternalStore } from "react";
import { authClient } from "@/api/clients/auth.client";

const emptySubscribe = () => () => {};

export function useSession() {
	const session = useSyncExternalStore(
		authClient.subscribe,
		authClient.getSession,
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

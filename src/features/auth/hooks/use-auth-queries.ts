"use client";

import { useSyncExternalStore } from "react";
import { httpSessionStore } from "@/api/auth-session-store";
import { authClient } from "@/api/clients/auth.client";

export function usePendingVerification() {
	const pending = useSyncExternalStore(
		httpSessionStore.subscribePendingVerification,
		httpSessionStore.getPendingVerification,
		() => null,
	);

	return {
		pending,
		cancel: () => authClient.cancelPendingVerification(),
	};
}

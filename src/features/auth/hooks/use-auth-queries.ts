"use client";

import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { httpSessionStore } from "@/api/auth-session-store";
import { authClient } from "@/api/clients/auth.client";
import { isAuthMockMode } from "@/config/env";
import { authKeys } from "@/features/auth/lib/session-cache";

const emptySubscribe = () => () => {};

export const useResetTokenStatus = (token: string | null) =>
	useQuery({
		queryKey: authKeys.resetToken(token),
		queryFn: () => authClient.checkResetToken(token),
		enabled: isAuthMockMode,
		staleTime: Infinity,
	});

export const useInvitation = (token: string | null) =>
	useQuery({
		queryKey: authKeys.invitation(token),
		queryFn: () => authClient.getInvitation(token),
		enabled: isAuthMockMode,
		retry: false,
		staleTime: Infinity,
	});

export function usePendingVerification() {
	const httpPending = useSyncExternalStore(
		isAuthMockMode
			? emptySubscribe
			: httpSessionStore.subscribePendingVerification,
		isAuthMockMode ? () => null : httpSessionStore.getPendingVerification,
		() => null,
	);

	return {
		pending: isAuthMockMode ? authClient.getPendingVerification() : httpPending,
		cancel: () => authClient.cancelPendingVerification(),
	};
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { authClient } from "@/api/clients/auth.client";

export const useResetTokenStatus = (token: string | null) =>
	useQuery({
		queryKey: ["auth", "reset-token", token],
		queryFn: () => authClient.checkResetToken(token),
		staleTime: Infinity,
	});

export const useInvitation = (token: string | null) =>
	useQuery({
		queryKey: ["auth", "invitation", token],
		queryFn: () => authClient.getInvitation(token),
		retry: false,
		staleTime: Infinity,
	});

export function usePendingVerification() {
	return {
		pending: authClient.getPendingVerification(),
		cancel: () => authClient.cancelPendingVerification(),
	};
}

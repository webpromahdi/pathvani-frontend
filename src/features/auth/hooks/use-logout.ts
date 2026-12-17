"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import { ROUTES } from "@/config/routes";
import {
	useLogoutAllMutation,
	useLogoutMutation,
} from "@/features/auth/hooks/use-auth-mutations";
import { clearAuthAndWorkspaceCaches } from "@/features/auth/lib/session-cache";

export function useLogout() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const mutation = useLogoutMutation();

	return () =>
		mutation.mutate(undefined, {
			onSuccess: () => {
				clearAuthAndWorkspaceCaches(queryClient);
				router.push(ROUTES.home);
				router.refresh();
				toast.success("You have been logged out.");
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		});
}

export function useLogoutAll() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const mutation = useLogoutAllMutation();

	return {
		logoutAll: () =>
			mutation.mutate(undefined, {
				onSuccess: () => {
					clearAuthAndWorkspaceCaches(queryClient);
					router.push(ROUTES.login);
					router.refresh();
					toast.success("Signed out from all devices.");
				},
				onError: (error) => {
					toast.error(getErrorMessage(error));
				},
			}),
		isPending: mutation.isPending,
	};
}

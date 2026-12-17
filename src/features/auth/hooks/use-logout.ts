"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ROUTES } from "@/config/routes";
import { useLogoutMutation } from "@/features/auth/hooks/use-auth-mutations";

export function useLogout() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const mutation = useLogoutMutation();
	return () =>
		mutation.mutate(undefined, {
			onSuccess: () => {
				queryClient.removeQueries({ queryKey: ["auth"] });
				queryClient.removeQueries({ queryKey: ["learner"] });
				queryClient.removeQueries({ queryKey: ["mentor"] });
				queryClient.removeQueries({ queryKey: ["admin"] });
				queryClient.removeQueries({ queryKey: ["recruiter"] });
				router.push(ROUTES.home);
				toast.success("You have been logged out.");
			},
		});
}

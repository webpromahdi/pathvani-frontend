"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import { useLogoutMutation } from "@/features/auth/hooks/use-auth-mutations"
import { ROUTES } from "@/lib/routes"

export function useLogout() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const mutation = useLogoutMutation()
  return () =>
    mutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.removeQueries({ queryKey: ["auth"] })
        queryClient.removeQueries({ queryKey: ["learner"] })
        router.push(ROUTES.home)
        toast.success("You have been logged out.")
      },
    })
}

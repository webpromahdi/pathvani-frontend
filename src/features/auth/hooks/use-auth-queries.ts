"use client"

import { useQuery } from "@tanstack/react-query"
import { authService } from "@/services/auth-service"

export const useResetTokenStatus = (token: string | null) =>
  useQuery({
    queryKey: ["auth", "reset-token", token],
    queryFn: () => authService.checkResetToken(token),
    staleTime: Infinity,
  })

export const useInvitation = (token: string | null) =>
  useQuery({
    queryKey: ["auth", "invitation", token],
    queryFn: () => authService.getInvitation(token),
    retry: false,
    staleTime: Infinity,
  })

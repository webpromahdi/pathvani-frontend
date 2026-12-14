"use client"

import { useEffect, type ReactNode } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { LoadingState } from "@/components/shared/QueryState"
import { useSession } from "@/features/auth/hooks/use-session"
import { ROUTES, getPostAuthDestination, resolveAuthRedirect } from "@/lib/routes"
import type { UserRole } from "@/types/auth"

/** Redirects anonymous visitors to login, preserving the intended destination. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isHydrated } = useSession()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()

  const search = searchParams.toString()
  const destination = search ? `${pathname}?${search}` : pathname

  useEffect(() => {
    if (!isHydrated) return
    if (!user) {
      const redirect = encodeURIComponent(destination)
      router.replace(`${ROUTES.login}?redirect=${redirect}`)
    }
  }, [destination, isHydrated, router, user])

  if (!isHydrated || !user) return <LoadingState className="min-h-svh" />
  return <>{children}</>
}

/** Blocks provisioned users from continuing until they replace their temporary password. */
export function RequirePasswordCurrent({ children }: { children: ReactNode }) {
  const { user, isHydrated } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (!isHydrated) return
    if (user?.mustChangePassword) {
      router.replace(ROUTES.changePassword)
    }
  }, [isHydrated, router, user])

  if (!isHydrated || user?.mustChangePassword) return <LoadingState className="min-h-svh" />
  return <>{children}</>
}

/** Keeps signed-in users out of guest-only authentication screens. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, isHydrated } = useSession()
  const searchParams = useSearchParams()
  const router = useRouter()
  const redirect = searchParams.get("redirect")

  useEffect(() => {
    if (!isHydrated) return
    if (user) {
      router.replace(resolveAuthRedirect(user, redirect))
    }
  }, [isHydrated, redirect, router, user])

  if (isHydrated && user) return <LoadingState className="min-h-svh" />
  return <>{children}</>
}

/** Restricts a route subtree to one role. Mock UI behavior only, not production security. */
export function RequireRole({ role, children }: { role: UserRole; children: ReactNode }) {
  const { user, isHydrated } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (!isHydrated) return
    if (user && user.role !== role) {
      router.replace(getPostAuthDestination(user))
    }
  }, [isHydrated, role, router, user])

  if (!isHydrated || (user && user.role !== role)) return <LoadingState className="min-h-svh" />
  return <>{children}</>
}

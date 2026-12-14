"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { useSession } from "@/features/auth/hooks/use-session"
import { useScrollToHash } from "@/hooks/use-scroll-to-hash"
import SiteFooter from "./components/SiteFooter"
import SiteHeader from "./components/SiteHeader"
import { useLogout } from "./use-logout"

export default function PublicLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { user } = useSession()
  const logout = useLogout()
  useScrollToHash(pathname)

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader pathname={pathname} user={user} onLogout={logout} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}

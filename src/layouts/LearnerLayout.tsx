"use client"

import { Fragment, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import AppLink from "@/components/shared/AppLink"
import BrandLogo from "@/components/shared/BrandLogo"
import MobileNavDrawer from "@/components/shared/MobileNavDrawer"
import WorkspaceSidebarNav from "@/components/shared/workspace/WorkspaceSidebarNav"
import { useSession } from "@/features/auth/hooks/use-session"
import { useLearnerJourney } from "@/features/learner/hooks/use-learner-queries"
import { learnerNavigation } from "@/features/learner/navigation"
import { useScrollToHash } from "@/hooks/use-scroll-to-hash"
import { LEARNER_ROUTES, ROUTES } from "@/lib/routes"
import type { WorkspaceNavItem } from "@/types/navigation"
import LearnerSidebarAccount from "./components/LearnerSidebarAccount"
import UserMenu from "./components/UserMenu"
import { getLearnerRouteHandle } from "./route-handle"
import { useLogout } from "./use-logout"

/** Reusable learner workspace: desktop sidebar, contextual header and main content. */
export default function LearnerLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { user } = useSession()
  const journey = useLearnerJourney()
  const logout = useLogout()
  useScrollToHash(pathname)
  if (!user) return null

  const handle = getLearnerRouteHandle(pathname)
  const title = handle.title ?? "Overview"
  const crumbs = handle.crumbs ?? []
  const accessTier = journey.data?.enrollment?.accessTier
  const planLabel = accessTier === "paid_pass" ? "3-Month Pass" : accessTier === "free" ? "Free plan" : undefined
  const isLocked = (item: WorkspaceNavItem) =>
    item.access === "eligibility" || (item.access === "paid_pass" && accessTier !== "paid_pass")
  const trackTitle = journey.data?.careerTrack?.title

  const nav = (onNavigate?: () => void) => (
    <WorkspaceSidebarNav
      groups={learnerNavigation}
      pathname={pathname}
      isLocked={isLocked}
      onNavigate={onNavigate}
      label="Learner navigation"
    />
  )

  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="hidden border-r bg-surface lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col">
        <div className="flex h-(--header-height) shrink-0 items-center border-b px-5">
          <AppLink href={LEARNER_ROUTES.home} aria-label="Pathvani learner overview">
            <BrandLogo size="sm" />
          </AppLink>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-4">{nav()}</div>
        <LearnerSidebarAccount user={user} planLabel={planLabel} onLogout={logout} />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b bg-background/95 supports-backdrop-filter:bg-background/85 supports-backdrop-filter:backdrop-blur">
          <div className="flex h-(--header-height) items-center gap-3 px-4 sm:px-6 lg:px-10">
            <div className="lg:hidden">
              <MobileNavDrawer
                title="Learner navigation"
                content={(close) => nav(close)}
                footer={() => (
                  <LearnerSidebarAccount user={user} planLabel={planLabel} onLogout={logout} className="border-t-0 p-0" />
                )}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              {crumbs.length > 0 ? (
                <Breadcrumb className="hidden sm:block">
                  <BreadcrumbList className="text-xs">
                    {crumbs.map((crumb) => (
                      <Fragment key={crumb.label}>
                        <BreadcrumbItem>
                          {crumb.href ? (
                            <BreadcrumbLink asChild>
                              <AppLink href={crumb.href}>{crumb.label}</AppLink>
                            </BreadcrumbLink>
                          ) : (
                            crumb.label
                          )}
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                      </Fragment>
                    ))}
                    <BreadcrumbItem>
                      <BreadcrumbPage>{title}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
              ) : null}
              <p className="truncate text-sm font-semibold text-foreground sm:text-base">{title}</p>
            </div>
            {trackTitle ? (
              <AppLink
                href={LEARNER_ROUTES.careerTrack}
                className="hidden items-center gap-2 border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 md:inline-flex"
              >
                <span aria-hidden="true" className="size-1.5 bg-highlight" />
                <span className="sr-only">Career Track: </span>
                {trackTitle}
              </AppLink>
            ) : null}
            <UserMenu user={user} onLogout={logout} showWorkspaceLink={false} settingsHref={LEARNER_ROUTES.settings} />
          </div>
        </header>
        <main id="main" className="flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
        <footer className="border-t px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-6xl flex-wrap gap-x-4 gap-y-1">
            <span>Pathvani prototype · Illustrative data only</span>
            <AppLink href={ROUTES.home} className="hover:text-foreground">
              Public website
            </AppLink>
            <AppLink href={ROUTES.devScenarios} className="font-mono hover:text-foreground">
              Dev: learner scenarios
            </AppLink>
          </div>
        </footer>
      </div>
    </div>
  )
}

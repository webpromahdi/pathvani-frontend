import { LEARNER_ROUTES } from "@/lib/routes"

/** Static route metadata read by workspace layouts for titles and breadcrumbs. */
export interface RouteHandle {
  title?: string
  crumbs?: { label: string; href?: string }[]
}

const LEARNER_ROUTE_HANDLES: Record<string, RouteHandle> = {
  [LEARNER_ROUTES.home]: { title: "Overview", crumbs: [] },
  [LEARNER_ROUTES.careerTrack]: {
    title: "My Career Track",
    crumbs: [{ label: "Preparation" }],
  },
  [LEARNER_ROUTES.diagnose]: {
    title: "Diagnose",
    crumbs: [{ label: "Overview", href: LEARNER_ROUTES.home }],
  },
  [LEARNER_ROUTES.report]: {
    title: "Skill-Gap Report",
    crumbs: [{ label: "Diagnose", href: LEARNER_ROUTES.diagnose }],
  },
  [LEARNER_ROUTES.settings]: {
    title: "Settings",
    crumbs: [{ label: "Account" }],
  },
}

export function getLearnerRouteHandle(pathname: string): RouteHandle {
  const normalized = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname
  return LEARNER_ROUTE_HANDLES[normalized] ?? { title: "Overview", crumbs: [] }
}

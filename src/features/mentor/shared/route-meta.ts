import type { RouteBreadcrumb } from "@/components/shells/AppShell";
import { MENTOR_ROUTES } from "@/config/routes";

export interface MentorRouteHandle {
	title: string;
	breadcrumbPage?: string;
	crumbs?: RouteBreadcrumb[];
}

export function getMentorRouteHandle(pathname: string): MentorRouteHandle {
	if (pathname === MENTOR_ROUTES.availability) {
		return { title: "My Availability" };
	}
	if (pathname === MENTOR_ROUTES.earnings) {
		return { title: "My Earnings" };
	}
	if (
		pathname === MENTOR_ROUTES.settings ||
		pathname.startsWith(`${MENTOR_ROUTES.settings}/`)
	) {
		return {
			title: "Settings",
			crumbs: [{ label: "Workspace", href: MENTOR_ROUTES.home }],
		};
	}
	return { title: "My Interviews" };
}

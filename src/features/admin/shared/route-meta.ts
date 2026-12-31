import { ADMIN_ROUTES } from "@/config/routes";

export interface AdminRouteHandle {
	title: string;
	breadcrumbPage?: string;
	crumbs?: { label: string; href?: string }[];
	showTrackFilter?: boolean;
}

export interface AdminBreadcrumbLookup {
	id: string;
	name: string;
}

export function getAdminRouteHandle(
	pathname: string,
	batches: readonly AdminBreadcrumbLookup[],
	tracks: readonly AdminBreadcrumbLookup[],
): AdminRouteHandle {
	const normalized =
		pathname.endsWith("/") && pathname.length > 1
			? pathname.slice(0, -1)
			: pathname;

	if (normalized === ADMIN_ROUTES.home) {
		return { title: "Overview", crumbs: [], showTrackFilter: true };
	}
	if (normalized === ADMIN_ROUTES.users) {
		return { title: "Users", crumbs: [], showTrackFilter: false };
	}
	if (normalized === ADMIN_ROUTES.batches) {
		return { title: "Batches", crumbs: [], showTrackFilter: false };
	}
	if (normalized.startsWith(`${ADMIN_ROUTES.batches}/`)) {
		const batchId = normalized.slice(`${ADMIN_ROUTES.batches}/`.length);
		const batch = batches.find((b) => b.id === batchId);
		return {
			title: batch?.name ?? "Batch Details",
			breadcrumbPage: batch?.name ?? "Batch Details",
			crumbs: [{ label: "Batches", href: ADMIN_ROUTES.batches }],
			showTrackFilter: false,
		};
	}
	if (normalized === ADMIN_ROUTES.interviews) {
		return { title: "Interviews", crumbs: [], showTrackFilter: false };
	}
	if (normalized === ADMIN_ROUTES.tracks) {
		return { title: "Tracks & Content", crumbs: [], showTrackFilter: false };
	}
	if (normalized.startsWith(`${ADMIN_ROUTES.tracks}/`)) {
		const trackId = normalized.slice(`${ADMIN_ROUTES.tracks}/`.length);
		const track = tracks.find((t) => t.id === trackId);
		return {
			title: track?.name ?? "Track Workspace",
			breadcrumbPage: track?.name ?? "Track Workspace",
			crumbs: [{ label: "Tracks & Content", href: ADMIN_ROUTES.tracks }],
			showTrackFilter: false,
		};
	}
	if (normalized === ADMIN_ROUTES.reviews) {
		return { title: "Reviews", crumbs: [], showTrackFilter: false };
	}
	if (normalized === ADMIN_ROUTES.payments) {
		return { title: "Payments & Passes", crumbs: [], showTrackFilter: false };
	}
	if (normalized === ADMIN_ROUTES.settings) {
		return { title: "Settings", crumbs: [], showTrackFilter: false };
	}

	return { title: "Overview", crumbs: [], showTrackFilter: true };
}

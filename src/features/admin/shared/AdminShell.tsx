"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useMemo } from "react";
import AppShell from "@/components/shells/AppShell";
import type { NotificationItem } from "@/components/shells/components/NotificationMenu";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { ADMIN_ROUTES } from "@/config/routes";
import { useAdminFilter } from "@/features/admin/shared/AdminFilterContext";
import {
	useAdminAttentionItems,
	useAdminBatchesList,
	useAdminNotifications,
	useAdminOverviewSummary,
	useAdminTracksList,
} from "@/features/admin/shared/hooks/use-admin-queries";
import {
	adminBottomNavItems,
	buildAdminNavigation,
} from "@/features/admin/shared/navigation";
import { getAdminRouteHandle } from "@/features/admin/shared/route-meta";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

/** Platform Admin workspace shell built directly on the shared `AppShell`. */
export default function AdminShell({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { user } = useSession();
	const logout = useLogout();
	const { selectedTrackId, setSelectedTrackId } = useAdminFilter();

	const summaryQuery = useAdminOverviewSummary();
	const tracksQuery = useAdminTracksList();
	const batchesQuery = useAdminBatchesList({ limit: 100 });
	const notificationsQuery = useAdminNotifications({ limit: 15 });
	const attentionQuery = useAdminAttentionItems();

	const tracks = tracksQuery.data?.items ?? [];
	const batches = batchesQuery.data?.items ?? [];
	const pendingReviewCount = summaryQuery.data?.pendingReviews ?? 0;

	const navGroups = useMemo(
		() => buildAdminNavigation(pendingReviewCount),
		[pendingReviewCount],
	);

	const notifications = useMemo<NotificationItem[]>(() => {
		const persisted = notificationsQuery.data?.items ?? [];
		if (persisted.length > 0) {
			return persisted.map((item) => ({
				id: item.id,
				title: item.title,
				description: item.message,
				timestamp: formatIsoTimestampInDhaka(item.createdAt),
				read: item.isRead,
			}));
		}
		const attention = attentionQuery.data?.items ?? [];
		return attention.map((item) => ({
			id: item.dedupeKey,
			title: item.title,
			description: item.message,
			timestamp:
				item.severity === "critical" ? "Action required" : "Operational alert",
			read: false,
		}));
	}, [attentionQuery.data?.items, notificationsQuery.data?.items]);

	if (!user) return null;

	const handle = getAdminRouteHandle(pathname, batches, tracks);

	const trackSelector = handle.showTrackFilter ? (
		<Select value={selectedTrackId} onValueChange={setSelectedTrackId}>
			<SelectTrigger
				aria-label="Filter by Career Track"
				className="h-9 max-w-44 gap-2 border-border bg-background px-3 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-sidebar-accent/40 sm:max-w-56"
			>
				<span className="flex min-w-0 items-center gap-2">
					<span aria-hidden="true" className="size-1.5 shrink-0 bg-highlight" />
					<span className="truncate">
						<SelectValue placeholder="All Career Tracks" />
					</span>
				</span>
			</SelectTrigger>
			<SelectContent position="popper" align="end">
				<SelectItem value="all">All Career Tracks</SelectItem>
				{tracks.map((track) => (
					<SelectItem key={track.id} value={track.id}>
						{track.name}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	) : null;

	return (
		<AppShell
			user={user}
			onLogout={logout}
			pathname={pathname}
			homeHref={ADMIN_ROUTES.home}
			homeLabel="Pathvani Platform Admin overview"
			navLabel="Platform Admin navigation"
			navGroups={navGroups}
			bottomNavItems={adminBottomNavItems}
			title={handle.title}
			breadcrumbPage={handle.breadcrumbPage}
			crumbs={handle.crumbs}
			accountSubtitle="Platform Admin"
			profileHref={ADMIN_ROUTES.settingsTab("permissions")}
			settingsHref={ADMIN_ROUTES.settings}
			notifications={notifications}
			headerRight={
				trackSelector ? (
					<div className="hidden sm:block">{trackSelector}</div>
				) : null
			}
			mobileNavHeader={
				handle.showTrackFilter
					? () => (
							<div className="flex flex-col gap-1.5">
								<span className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
									Career Track Filter
								</span>
								{trackSelector}
							</div>
						)
					: undefined
			}
		>
			{children}
		</AppShell>
	);
}

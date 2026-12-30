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
import {
	adminBottomNavItems,
	buildAdminNavigation,
} from "@/features/admin/shared/navigation";
import { getAdminRouteHandle } from "@/features/admin/shared/route-meta";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";

/** Platform Admin workspace shell built directly on the shared `AppShell`. */
export default function AdminShell({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { user } = useSession();
	const logout = useLogout();
	const {
		selectedTrackId,
		setSelectedTrackId,
		tracks,
		batches,
		pendingReviewCount,
		pendingPaymentsVerificationCount,
		pendingDisputesCount,
		mentorsNeedingRecalibrationCount,
	} = useAdminStore();

	const navGroups = useMemo(
		() => buildAdminNavigation(pendingReviewCount),
		[pendingReviewCount],
	);

	const notifications = useMemo<NotificationItem[]>(() => {
		const list: NotificationItem[] = [];
		if (pendingPaymentsVerificationCount > 0) {
			list.push({
				id: "notif-payments",
				title: `${pendingPaymentsVerificationCount} payments awaiting verification`,
				description:
					"SSLCommerz risk-held transactions require manual settlement confirmation.",
				timestamp: "Today · Asia/Dhaka",
			});
		}
		if (pendingDisputesCount > 0) {
			list.push({
				id: "notif-disputes",
				title: `${pendingDisputesCount} interview disputes pending`,
				description:
					"Scorecard disputes awaiting audit review and potential append-only correction.",
				timestamp: "Today · Asia/Dhaka",
			});
		}
		if (mentorsNeedingRecalibrationCount > 0) {
			list.push({
				id: "notif-mentors",
				title: `${mentorsNeedingRecalibrationCount} mentors need recalibration`,
				description:
					"Expired calibration blocks qualifying mentor scorecards until renewed.",
				timestamp: "Action required",
			});
		}
		return list;
	}, [
		mentorsNeedingRecalibrationCount,
		pendingDisputesCount,
		pendingPaymentsVerificationCount,
	]);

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

"use client";

import { UserIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import AppShell from "@/components/shells/AppShell";
import type { NotificationItem } from "@/components/shells/components/NotificationMenu";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { MENTOR_ROUTES } from "@/config/routes";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	useMentorActionRequired,
	useMentorNotifications,
	useMentorProfile,
	useSyncMentorNotifications,
} from "../hooks/use-mentor-queries";
import { useMentorUi } from "../MentorUiContext";
import { buildMentorNavigation } from "../navigation";
import { getMentorRouteHandle } from "../route-meta";
import ProfileVerificationSheet from "./ProfileVerificationSheet";

/** Live backend-integrated Mentor workspace shell built on the shared AppShell. */
export default function MentorShell({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { user } = useSession();
	const logout = useLogout();
	const { profileSheetOpen, setProfileSheetOpen } = useMentorUi();

	const profileQuery = useMentorProfile();
	const notificationsQuery = useMentorNotifications({ limit: 20 });
	const actionRequiredQuery = useMentorActionRequired();
	const syncNotificationsMutation = useSyncMentorNotifications();

	const syncedRef = useRef(false);
	useEffect(() => {
		if (!user || syncedRef.current) return;
		syncedRef.current = true;
		syncNotificationsMutation.mutate();
	}, [syncNotificationsMutation, user]);

	const navGroups = useMemo(() => buildMentorNavigation(), []);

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
		const actionItems = actionRequiredQuery.data?.items ?? [];
		return actionItems.map((item, idx) => ({
			id: `action-${item.type}-${item.targetId ?? idx}`,
			title: item.title,
			description: item.message,
			timestamp:
				item.severity === "critical" ? "Action required" : "Attention needed",
			read: false,
		}));
	}, [actionRequiredQuery.data?.items, notificationsQuery.data?.items]);

	if (!user) return null;

	const handle = getMentorRouteHandle(pathname);
	const calibration = profileQuery.data?.calibration;
	const needsAttention = Boolean(
		calibration?.recalibrationRequired ||
			(calibration && !calibration.isCalibrationActive),
	);

	return (
		<>
			<AppShell
				user={user}
				onLogout={logout}
				pathname={pathname}
				homeHref={MENTOR_ROUTES.home}
				homeLabel="Pathvani Mentor workspace"
				navLabel="Mentor navigation"
				navGroups={navGroups}
				title={handle.title}
				breadcrumbPage={handle.breadcrumbPage}
				crumbs={handle.crumbs}
				accountSubtitle="Mentor"
				profileHref={MENTOR_ROUTES.profile}
				settingsHref={MENTOR_ROUTES.settings}
				notifications={notifications}
				sidebarBottomSlot={({ collapsed, onNavigate }) => {
					const openSheet = () => {
						onNavigate?.();
						setProfileSheetOpen(true);
					};

					if (collapsed) {
						return (
							<div className="flex justify-center">
								<Tooltip>
									<TooltipTrigger asChild>
										<button
											type="button"
											onClick={openSheet}
											aria-label="Profile & Verification"
											className="relative flex size-10 items-center justify-center text-sidebar-foreground/85 transition-colors outline-none hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
										>
											<UserIcon
												className="size-[18px] shrink-0"
												aria-hidden="true"
											/>
											{needsAttention ? (
												<span
													aria-hidden="true"
													className="absolute top-2 right-2 size-2 bg-warning"
												/>
											) : null}
										</button>
									</TooltipTrigger>
									<TooltipContent side="right" sideOffset={10}>
										<span className="font-medium">
											Profile &amp; Verification
										</span>
									</TooltipContent>
								</Tooltip>
							</div>
						);
					}

					return (
						<button
							type="button"
							onClick={openSheet}
							className={cn(
								"group/nav flex min-h-9 w-full cursor-pointer items-center gap-2.5 border-l-[3px] border-transparent px-3 text-left text-[13px] font-medium text-sidebar-foreground/90 transition-colors outline-none hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
							)}
						>
							<UserIcon
								className="size-4 shrink-0 text-sidebar-foreground/75 transition-colors group-hover/nav:text-sidebar-accent-foreground"
								aria-hidden="true"
							/>
							<span className="flex-1 whitespace-nowrap">
								Profile &amp; Verification
							</span>
							{needsAttention ? (
								<>
									<span
										aria-hidden="true"
										className="size-2 shrink-0 bg-warning"
									/>
									<span className="sr-only">Calibration attention needed</span>
								</>
							) : null}
						</button>
					);
				}}
			>
				{children}
			</AppShell>

			<ProfileVerificationSheet
				open={profileSheetOpen}
				onOpenChange={setProfileSheetOpen}
			/>
		</>
	);
}

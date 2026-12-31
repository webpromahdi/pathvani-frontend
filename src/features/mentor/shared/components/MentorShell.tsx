"use client";

import { UserIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, useMemo } from "react";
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
import { cn } from "@/lib/utils";
import {
	formatRelativeInterviewDateTime,
	selectNextAndUpcomingInterviews,
} from "../../lib/schedule-utils";
import { useMentorStore } from "../../store/MentorStoreContext";
import { buildMentorNavigation } from "../navigation";
import { getMentorRouteHandle } from "../route-meta";
import ProfileVerificationSheet from "./ProfileVerificationSheet";

/** Mentor workspace shell built on the shared AppShell with Profile & Verification sheet. */
export default function MentorShell({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { user } = useSession();
	const logout = useLogout();
	const {
		profile,
		interviews,
		disputes,
		todayDhaka,
		profileSheetOpen,
		setProfileSheetOpen,
	} = useMentorStore();

	const navGroups = useMemo(() => buildMentorNavigation(), []);

	const pendingScorecardsCount = useMemo(
		() => interviews.filter((i) => i.status === "awaiting_scorecard").length,
		[interviews],
	);

	const { nextInterview } = useMemo(
		() => selectNextAndUpcomingInterviews(interviews),
		[interviews],
	);

	const notifications = useMemo<NotificationItem[]>(() => {
		const list: NotificationItem[] = [];
		if (nextInterview) {
			list.push({
				id: `notif-next-${nextInterview.id}`,
				title: `Upcoming: ${nextInterview.candidateName}`,
				description: `${nextInterview.trackName} · ${formatRelativeInterviewDateTime(nextInterview.date, nextInterview.startMinute, todayDhaka)}`,
				timestamp:
					nextInterview.startsInMinutes !== undefined
						? `Starts in ${nextInterview.startsInMinutes} min`
						: "Scheduled",
				read: false,
			});
		}
		if (pendingScorecardsCount > 0) {
			list.push({
				id: "notif-pending-scorecards",
				title: `${pendingScorecardsCount} ${pendingScorecardsCount === 1 ? "scorecard" : "scorecards"} awaiting submission`,
				description:
					"Submit pending Scorecards so candidate mastery and weekly earnings stay up to date.",
				timestamp: "Action required",
				read: false,
			});
		}
		if (profile.calibrationStatus === "recalibration_required") {
			list.push({
				id: "notif-calibration-due",
				title: "Calibration required",
				description:
					"Complete an assigned sample assessment in Profile & Verification to restore Scorecard submission.",
				timestamp: "Urgent",
				read: false,
			});
		}
		const activeDispute = disputes.find((d) => d.status !== "resolved");
		if (activeDispute) {
			list.push({
				id: `notif-dispute-${activeDispute.id}`,
				title: `Dispute under review · ${activeDispute.candidateName}`,
				description: activeDispute.reason,
				timestamp: activeDispute.interviewDateLabel,
				read: true,
			});
		}
		return list;
	}, [
		disputes,
		nextInterview,
		pendingScorecardsCount,
		profile.calibrationStatus,
		todayDhaka,
	]);

	if (!user) return null;

	const handle = getMentorRouteHandle(pathname);
	const needsAttention =
		profile.calibrationStatus === "recalibration_required" ||
		profile.calibrationStatus === "expiring_soon";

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
				accountName={user.fullName}
			/>
		</>
	);
}

"use client";

import {
	ArrowLeftToLineIcon,
	ArrowRightToLineIcon,
	MenuIcon,
	XIcon,
} from "lucide-react";
import { Fragment, type ReactNode, useEffect, useState } from "react";
import type { UserAccount } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import ModeToggle from "@/components/shared/ModeToggle";
import NotificationMenu, {
	type NotificationItem,
} from "@/components/shells/components/NotificationMenu";
import SidebarAccount from "@/components/shells/components/SidebarAccount";
import WorkspaceSidebarNav from "@/components/shells/components/WorkspaceSidebarNav";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
import { useSidebarPreference } from "@/hooks/use-sidebar-preference";
import { cn } from "@/lib/utils";
import type { WorkspaceNavGroup, WorkspaceNavItem } from "@/types/navigation";

export interface RouteBreadcrumb {
	label: string;
	href?: string;
}

export interface AppShellProps {
	user: UserAccount;
	onLogout: () => void;
	pathname: string;
	homeHref: string;
	homeLabel: string;
	navLabel: string;
	navGroups: WorkspaceNavGroup[];
	/** Optional navigation items pinned at the bottom of the sidebar above the account footer. */
	bottomNavItems?: WorkspaceNavItem[];
	/** Optional custom interactive slot rendered above the account footer across desktop, tablet, and mobile drawers. */
	sidebarBottomSlot?: (props: {
		collapsed: boolean;
		onNavigate?: () => void;
	}) => ReactNode;
	isLocked?: (item: WorkspaceNavItem) => boolean;
	onItemPrefetch?: (item: WorkspaceNavItem) => void;
	title: string;
	breadcrumbPage?: string;
	crumbs?: RouteBreadcrumb[];
	accountSubtitle?: string;
	profileHref?: string;
	subscriptionHref?: string;
	settingsHref?: string;
	headerRight?: ReactNode;
	notifications?: NotificationItem[];
	/** Optional compact slot rendered inside the mobile drawer (e.g. Career Track link). */
	mobileNavHeader?: (close: () => void) => ReactNode;
	footer?: ReactNode;
	children: ReactNode;
}

/**
 * Composable multi-role workspace shell:
 * - Desktop (`>= 1024px`): fixed/sticky collapsible sidebar (expanded by default, persisted).
 * - Tablet (`768px–1023px`): collapsed 68px icon-only rail by default, expandable as an overlay.
 * - Mobile (`< 768px`): hidden sidebar with left-side Sheet drawer triggered from topbar.
 */
export default function AppShell({
	user,
	onLogout,
	pathname,
	homeHref,
	homeLabel,
	navLabel,
	navGroups,
	bottomNavItems,
	sidebarBottomSlot,
	isLocked,
	onItemPrefetch,
	title,
	breadcrumbPage,
	crumbs = [],
	accountSubtitle,
	profileHref,
	subscriptionHref,
	settingsHref,
	headerRight,
	notifications,
	mobileNavHeader,
	footer,
	children,
}: AppShellProps) {
	useScrollToHash(pathname);

	const { collapsed: desktopCollapsed, toggle: toggleDesktopSidebar } =
		useSidebarPreference();
	const [tabletExpanded, setTabletExpanded] = useState(false);
	const [mobileOpen, setMobileOpen] = useState(false);

	// Close tablet overlay on Escape key press.
	useEffect(() => {
		if (!tabletExpanded) return;
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setTabletExpanded(false);
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [tabletExpanded]);

	const closeMobile = () => setMobileOpen(false);
	const closeTablet = () => setTabletExpanded(false);

	const bottomNavGroups: WorkspaceNavGroup[] =
		bottomNavItems && bottomNavItems.length > 0
			? [
					{
						id: "bottom-nav",
						label: bottomNavItems[0]?.label ?? "Settings",
						items: bottomNavItems,
					},
				]
			: [];

	const renderSidebarHeader = ({
		collapsed,
		onToggle,
		toggleLabel,
	}: {
		collapsed: boolean;
		onToggle: () => void;
		toggleLabel: string;
	}) => (
		<div
			className={cn(
				"flex h-(--header-height) shrink-0 items-center border-b border-sidebar-border",
				collapsed ? "justify-between px-1.5" : "justify-between px-4",
			)}
		>
			<AppLink
				href={homeHref}
				aria-label={homeLabel}
				className="inline-flex shrink-0 items-center outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
			>
				{collapsed ? (
					<BrandLogo variant="mark" decorative className="h-6 w-6" />
				) : (
					<BrandLogo decorative className="h-7" />
				)}
			</AppLink>
			<Tooltip>
				<TooltipTrigger asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						onClick={onToggle}
						aria-label={toggleLabel}
						aria-expanded={!collapsed}
						className="size-7 shrink-0 text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
					>
						{collapsed ? (
							<ArrowRightToLineIcon className="size-4" aria-hidden="true" />
						) : (
							<ArrowLeftToLineIcon className="size-4" aria-hidden="true" />
						)}
					</Button>
				</TooltipTrigger>
				<TooltipContent side="right" sideOffset={8}>
					{toggleLabel}
				</TooltipContent>
			</Tooltip>
		</div>
	);

	return (
		<div className="flex min-h-svh w-full bg-background">
			{/* Desktop Sidebar (>= 1024px): fixed/sticky, expanded by default, collapsible & persisted */}
			<aside
				aria-label={navLabel}
				className={cn(
					"hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col",
					desktopCollapsed ? "w-[68px]" : "w-64",
				)}
			>
				{renderSidebarHeader({
					collapsed: desktopCollapsed,
					onToggle: toggleDesktopSidebar,
					toggleLabel: desktopCollapsed ? "Expand sidebar" : "Collapse sidebar",
				})}
				<ScrollArea
					className="min-h-0 flex-1"
					viewportClassName={desktopCollapsed ? "px-2 py-3" : "px-2.5 py-3"}
				>
					<WorkspaceSidebarNav
						groups={navGroups}
						pathname={pathname}
						isLocked={isLocked}
						onItemPrefetch={onItemPrefetch}
						collapsed={desktopCollapsed}
						label={navLabel}
					/>
				</ScrollArea>
				{bottomNavGroups.length > 0 ? (
					<div
						className={cn(
							"shrink-0 pb-2",
							desktopCollapsed ? "px-2" : "px-2.5",
						)}
					>
						<WorkspaceSidebarNav
							groups={bottomNavGroups}
							pathname={pathname}
							isLocked={isLocked}
							onItemPrefetch={onItemPrefetch}
							collapsed={desktopCollapsed}
							label="Secondary navigation"
						/>
					</div>
				) : null}
				{sidebarBottomSlot ? (
					<div
						className={cn(
							"shrink-0 pb-2",
							desktopCollapsed ? "px-2" : "px-2.5",
						)}
					>
						{sidebarBottomSlot({ collapsed: desktopCollapsed })}
					</div>
				) : null}
				<SidebarAccount
					user={user}
					subtitle={accountSubtitle}
					onLogout={onLogout}
					profileHref={profileHref}
					subscriptionHref={subscriptionHref}
					settingsHref={settingsHref}
					collapsed={desktopCollapsed}
					dropdownSide="right"
				/>
			</aside>

			{/* Tablet Rail (768px–1023px): collapsed icon-only by default */}
			<aside
				aria-label={navLabel}
				className="hidden w-[68px] shrink-0 border-r border-sidebar-border bg-sidebar md:sticky md:top-0 md:flex md:h-svh md:flex-col lg:hidden"
			>
				{renderSidebarHeader({
					collapsed: true,
					onToggle: () => setTabletExpanded(true),
					toggleLabel: "Expand sidebar",
				})}
				<ScrollArea className="min-h-0 flex-1" viewportClassName="px-2 py-3">
					<WorkspaceSidebarNav
						groups={navGroups}
						pathname={pathname}
						isLocked={isLocked}
						onItemPrefetch={onItemPrefetch}
						collapsed
						label={navLabel}
					/>
				</ScrollArea>
				{bottomNavGroups.length > 0 ? (
					<div className="shrink-0 px-2 pb-2">
						<WorkspaceSidebarNav
							groups={bottomNavGroups}
							pathname={pathname}
							isLocked={isLocked}
							onItemPrefetch={onItemPrefetch}
							collapsed
							label="Secondary navigation"
						/>
					</div>
				) : null}
				{sidebarBottomSlot ? (
					<div className="shrink-0 px-2 pb-2">
						{sidebarBottomSlot({ collapsed: true })}
					</div>
				) : null}
				<SidebarAccount
					user={user}
					subtitle={accountSubtitle}
					onLogout={onLogout}
					profileHref={profileHref}
					subscriptionHref={subscriptionHref}
					settingsHref={settingsHref}
					collapsed
					dropdownSide="right"
				/>
			</aside>

			{/* Tablet Overlay Sidebar (768px–1023px) when expanded */}
			{tabletExpanded ? (
				<div className="fixed inset-0 z-50 hidden md:block lg:hidden">
					<button
						type="button"
						aria-label="Close sidebar overlay"
						onClick={closeTablet}
						className="fixed inset-0 bg-black/25 backdrop-blur-[1px] transition-opacity dark:bg-black/60"
					/>
					<aside
						aria-label={navLabel}
						className="fixed inset-y-0 left-0 z-10 flex h-svh w-64 flex-col border-r border-sidebar-border bg-sidebar shadow-xl"
					>
						{renderSidebarHeader({
							collapsed: false,
							onToggle: closeTablet,
							toggleLabel: "Collapse sidebar",
						})}
						<ScrollArea
							className="min-h-0 flex-1"
							viewportClassName="px-2.5 py-3"
						>
							<WorkspaceSidebarNav
								groups={navGroups}
								pathname={pathname}
								isLocked={isLocked}
								onNavigate={closeTablet}
								onItemPrefetch={onItemPrefetch}
								collapsed={false}
								label={navLabel}
							/>
						</ScrollArea>
						{bottomNavGroups.length > 0 ? (
							<div className="shrink-0 px-2.5 pb-2">
								<WorkspaceSidebarNav
									groups={bottomNavGroups}
									pathname={pathname}
									isLocked={isLocked}
									onNavigate={closeTablet}
									onItemPrefetch={onItemPrefetch}
									collapsed={false}
									label="Secondary navigation"
								/>
							</div>
						) : null}
						{sidebarBottomSlot ? (
							<div className="shrink-0 px-2.5 pb-2">
								{sidebarBottomSlot({
									collapsed: false,
									onNavigate: closeTablet,
								})}
							</div>
						) : null}
						<SidebarAccount
							user={user}
							subtitle={accountSubtitle}
							onLogout={onLogout}
							profileHref={profileHref}
							subscriptionHref={subscriptionHref}
							settingsHref={settingsHref}
							collapsed={false}
							dropdownSide="right"
							onAction={closeTablet}
						/>
					</aside>
				</div>
			) : null}

			{/* Main Column */}
			<div className="flex min-w-0 flex-1 flex-col">
				<header className="sticky top-0 z-30 border-b bg-background/95 supports-backdrop-filter:bg-background/85 supports-backdrop-filter:backdrop-blur">
					<div className="flex h-(--header-height) items-center gap-2.5 px-3 sm:gap-3 sm:px-6 lg:px-8">
						{/* Mobile Hamburger Drawer Trigger (< 768px) */}
						<div className="md:hidden">
							<Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
								<SheetTrigger asChild>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										className="size-9 text-foreground hover:bg-sidebar-accent/70"
										aria-label="Open navigation menu"
									>
										<MenuIcon className="size-5" aria-hidden="true" />
									</Button>
								</SheetTrigger>
								<SheetContent
									side="left"
									showCloseButton={false}
									className="flex h-full w-[min(18rem,85vw)] flex-col gap-0 border-sidebar-border bg-sidebar p-0 text-sm"
								>
									<SheetHeader className="flex h-(--header-height) shrink-0 flex-row items-center justify-between border-b border-sidebar-border px-4 py-0">
										<SheetTitle asChild>
											<AppLink
												href={homeHref}
												aria-label={homeLabel}
												onClick={closeMobile}
												className="inline-flex shrink-0 items-center"
											>
												<BrandLogo decorative className="h-7" />
											</AppLink>
										</SheetTitle>
										<SheetDescription className="sr-only">
											{navLabel}
										</SheetDescription>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											onClick={closeMobile}
											aria-label="Close navigation menu"
											className="size-8 shrink-0 text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
										>
											<XIcon className="size-4" aria-hidden="true" />
										</Button>
									</SheetHeader>

									{mobileNavHeader ? (
										<div className="shrink-0 border-b border-sidebar-border px-3 py-2.5">
											{mobileNavHeader(closeMobile)}
										</div>
									) : null}

									<ScrollArea
										className="min-h-0 flex-1"
										viewportClassName="px-2.5 py-3"
									>
										<WorkspaceSidebarNav
											groups={navGroups}
											pathname={pathname}
											isLocked={isLocked}
											onNavigate={closeMobile}
											onItemPrefetch={onItemPrefetch}
											collapsed={false}
											label={navLabel}
										/>
									</ScrollArea>
									{bottomNavGroups.length > 0 ? (
										<div className="shrink-0 px-2.5 pb-2">
											<WorkspaceSidebarNav
												groups={bottomNavGroups}
												pathname={pathname}
												isLocked={isLocked}
												onNavigate={closeMobile}
												onItemPrefetch={onItemPrefetch}
												collapsed={false}
												label="Secondary navigation"
											/>
										</div>
									) : null}
									{sidebarBottomSlot ? (
										<div className="shrink-0 px-2.5 pb-2">
											{sidebarBottomSlot({
												collapsed: false,
												onNavigate: closeMobile,
											})}
										</div>
									) : null}

									<SidebarAccount
										user={user}
										subtitle={accountSubtitle}
										onLogout={onLogout}
										profileHref={profileHref}
										subscriptionHref={subscriptionHref}
										settingsHref={settingsHref}
										collapsed={false}
										dropdownSide="top"
										onAction={closeMobile}
									/>
								</SheetContent>
							</Sheet>
						</div>

						{/* Left: Breadcrumbs + Page Title */}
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
											<BreadcrumbPage>{breadcrumbPage ?? title}</BreadcrumbPage>
										</BreadcrumbItem>
									</BreadcrumbList>
								</Breadcrumb>
							) : null}
							<p className="truncate text-sm font-semibold text-foreground sm:text-base">
								{title}
							</p>
						</div>

						{/* Right: Career Track Selector + Theme Toggle + Notification Bell */}
						<div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
							{headerRight}
							<ModeToggle className="size-9" />
							<NotificationMenu items={notifications} className="size-9" />
						</div>
					</div>
				</header>

				<main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
					<div className="mx-auto w-full max-w-7xl">{children}</div>
				</main>

				{footer ? (
					<footer className="border-t px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
						<div className="mx-auto flex max-w-7xl flex-wrap gap-x-4 gap-y-1">
							{footer}
						</div>
					</footer>
				) : null}
			</div>
		</div>
	);
}

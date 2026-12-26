"use client";

import { Fragment, type ReactNode } from "react";
import type { UserAccount } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import MobileNavDrawer from "@/components/shared/MobileNavDrawer";
import ModeToggle from "@/components/shared/ModeToggle";
import SidebarAccount from "@/components/shells/components/SidebarAccount";
import UserMenu from "@/components/shells/components/UserMenu";
import WorkspaceSidebarNav from "@/components/shells/components/WorkspaceSidebarNav";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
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
	isLocked?: (item: WorkspaceNavItem) => boolean;
	onItemPrefetch?: (item: WorkspaceNavItem) => void;
	title: string;
	breadcrumbPage?: string;
	crumbs?: RouteBreadcrumb[];
	accountSubtitle?: string;
	profileHref?: string;
	settingsHref?: string;
	headerRight?: ReactNode;
	footer?: ReactNode;
	children: ReactNode;
}

/**
 * Composable multi-role workspace shell (desktop sticky sidebar, mobile drawer,
 * contextual breadcrumb header, and main content container).
 * Shared across Learner, Mentor, Platform Admin, and Recruiter workspaces.
 */
export default function AppShell({
	user,
	onLogout,
	pathname,
	homeHref,
	homeLabel,
	navLabel,
	navGroups,
	isLocked,
	onItemPrefetch,
	title,
	breadcrumbPage,
	crumbs = [],
	accountSubtitle,
	profileHref,
	settingsHref,
	headerRight,
	footer,
	children,
}: AppShellProps) {
	useScrollToHash(pathname);

	const nav = (onNavigate?: () => void) => (
		<WorkspaceSidebarNav
			groups={navGroups}
			pathname={pathname}
			isLocked={isLocked}
			onNavigate={onNavigate}
			onItemPrefetch={onItemPrefetch}
			label={navLabel}
		/>
	);

	return (
		<div className="min-h-svh bg-background lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
			<aside className="hidden border-r bg-surface lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col">
				<div className="flex h-(--header-height) shrink-0 items-center border-b px-5">
					<AppLink
						href={homeHref}
						aria-label={homeLabel}
						className="inline-flex w-fit shrink-0 items-center"
					>
						<BrandLogo decorative className="h-7" />
					</AppLink>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto px-2 py-4">{nav()}</div>
				<SidebarAccount
					user={user}
					subtitle={accountSubtitle}
					onLogout={onLogout}
				/>
			</aside>

			<div className="flex min-w-0 flex-col">
				<header className="sticky top-0 z-30 border-b bg-background/95 supports-backdrop-filter:bg-background/85 supports-backdrop-filter:backdrop-blur">
					<div className="flex h-(--header-height) items-center gap-3 px-4 sm:px-6 lg:px-10">
						<div className="lg:hidden">
							<MobileNavDrawer
								title={navLabel}
								content={(close) => nav(close)}
								footer={() => (
									<SidebarAccount
										user={user}
										subtitle={accountSubtitle}
										onLogout={onLogout}
										className="border-t-0 p-0"
									/>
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
											<BreadcrumbPage>{breadcrumbPage ?? title}</BreadcrumbPage>
										</BreadcrumbItem>
									</BreadcrumbList>
								</Breadcrumb>
							) : null}
							<p className="truncate text-sm font-semibold text-foreground sm:text-base">
								{title}
							</p>
						</div>
						{headerRight}
						<ModeToggle className="size-9" />
						<UserMenu
							user={user}
							onLogout={onLogout}
							showWorkspaceLink={false}
							profileHref={profileHref}
							settingsHref={settingsHref}
						/>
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

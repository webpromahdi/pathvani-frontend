"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import MobileNavDrawer from "@/components/shared/MobileNavDrawer";
import ModeToggle from "@/components/shared/ModeToggle";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS } from "@/config/roles";
import { getPostAuthDestination, ROUTES } from "@/config/routes";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import { cn } from "@/lib/utils";
import UserMenu from "./components/UserMenu";

/**
 * Temporary workspace shell. Later phases extend `items` with role-specific
 * navigation while keeping the same header and drawer pattern.
 */
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { user } = useSession();
	const logout = useLogout();
	if (!user) return null;

	const items = [
		{ label: "Overview", href: getPostAuthDestination(user) },
		{ label: "Account security", href: ROUTES.changePassword },
	];
	const isActive = (href: string) => pathname === href;

	return (
		<div className="flex min-h-svh flex-col bg-surface">
			<header className="sticky top-0 z-40 border-b bg-background">
				<div className="container-site flex h-(--header-height) items-center justify-between gap-4">
					<div className="flex min-w-0 items-center gap-4">
						<AppLink
							href={ROUTES.home}
							aria-label="Pathvani home"
							className="inline-flex w-fit shrink-0 items-center"
						>
							<BrandLogo decorative className="h-7 sm:h-8" />
						</AppLink>
						<span
							className="hidden h-6 w-px bg-border sm:block"
							aria-hidden="true"
						/>
						<span className="hidden font-mono text-xs tracking-[0.12em] text-highlight-strong uppercase sm:inline">
							{ROLE_LABELS[user.role]}
						</span>
					</div>
					<nav
						aria-label="Workspace"
						className="hidden items-center gap-1 md:flex"
					>
						{items.map((item) => (
							<AppLink
								key={item.href}
								href={item.href}
								aria-current={isActive(item.href) ? "page" : undefined}
								className={cn(
									"px-3 py-2 text-sm font-medium transition-colors",
									isActive(item.href)
										? "text-primary"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								{item.label}
							</AppLink>
						))}
					</nav>
					<div className="flex items-center gap-2">
						<ModeToggle className="size-9" />
						<div className="hidden md:block">
							<UserMenu
								user={user}
								onLogout={logout}
								showWorkspaceLink={false}
								profileHref={ROUTES.profile(user.role)}
								settingsHref={ROUTES.settings(user.role)}
							/>
						</div>
						<div className="md:hidden">
							<MobileNavDrawer
								items={items}
								isActive={isActive}
								title="Workspace navigation"
								footer={(close) => (
									<Button
										variant="outline"
										size="xl"
										className="w-full"
										onClick={() => {
											close();
											logout();
										}}
									>
										Log Out
									</Button>
								)}
							/>
						</div>
					</div>
				</div>
			</header>
			<main id="main" className="flex-1">
				{children}
			</main>
		</div>
	);
}

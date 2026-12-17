"use client";

import {
	ArrowRightIcon,
	CalendarRangeIcon,
	ChevronDownIcon,
	type LucideIcon,
	NetworkIcon,
	ScanSearchIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { type MouseEvent, useEffect, useState } from "react";
import type { UserAccount } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import MobileNavDrawer from "@/components/shared/MobileNavDrawer";
import ModeToggle from "@/components/shared/ModeToggle";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
	navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { getPostAuthDestination, ROUTES } from "@/config/routes";
import { primaryNav } from "@/config/site";
import {
	getHashFromHref,
	scrollToHashTarget,
} from "@/hooks/use-scroll-to-hash";
import { cn } from "@/lib/utils";
import type {
	FeatureNavIcon,
	FeatureNavItem,
	PrimaryNavItem,
} from "@/types/content";
import UserMenu from "./UserMenu";

type SiteHeaderProps = {
	pathname: string;
	user: UserAccount | null;
	onLogout: () => void;
	onLogoutAll?: () => void;
};

const featureIcons: Record<FeatureNavIcon, LucideIcon> = {
	"scan-search": ScanSearchIcon,
	"calendar-range": CalendarRangeIcon,
	network: NetworkIcon,
	"shield-check": ShieldCheckIcon,
};

const homeSectionIds = primaryNav
	.map((item) => getHashFromHref(item.href))
	.filter((id): id is string => id !== null);

const SHEET_CLOSE_DELAY_MS = 180;

export default function SiteHeader({
	pathname,
	user,
	onLogout,
	onLogoutAll,
}: SiteHeaderProps) {
	const [menuValue, setMenuValue] = useState("");
	const [mobileFeaturesOpen, setMobileFeaturesOpen] = useState(false);
	const [activeSection, setActiveSection] = useState<string | null>(null);

	useEffect(() => {
		if (pathname !== ROUTES.home) {
			setActiveSection(null);
			return;
		}

		const syncHash = () => {
			const hashId = getHashFromHref(window.location.hash);
			if (hashId && homeSectionIds.includes(hashId)) {
				setActiveSection(hashId);
			}
		};

		syncHash();

		const elements = homeSectionIds
			.map((id) => document.getElementById(id))
			.filter((el): el is HTMLElement => el !== null);

		if (elements.length === 0) return;

		const observer = new IntersectionObserver(
			(entries) => {
				const visible = entries
					.filter((entry) => entry.isIntersecting)
					.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
				if (visible[0]?.target.id) {
					setActiveSection(visible[0].target.id);
				}
			},
			{
				rootMargin: "-20% 0px -65% 0px",
				threshold: 0,
			},
		);

		for (const el of elements) {
			observer.observe(el);
		}

		const handleScrollTop = () => {
			if (window.scrollY < 160) {
				setActiveSection(null);
			}
		};

		window.addEventListener("scroll", handleScrollTop, { passive: true });
		window.addEventListener("hashchange", syncHash);

		return () => {
			observer.disconnect();
			window.removeEventListener("scroll", handleScrollTop);
			window.removeEventListener("hashchange", syncHash);
		};
	}, [pathname]);

	const isHrefActive = (href: string) => {
		const hashId = getHashFromHref(href);
		if (hashId) {
			return pathname === ROUTES.home && activeSection === hashId;
		}
		if (href === ROUTES.home) return pathname === ROUTES.home;
		return pathname === href || pathname.startsWith(`${href}/`);
	};

	const isItemActive = (item: PrimaryNavItem) => isHrefActive(item.href);

	const handleNavClick = (
		event: MouseEvent<HTMLAnchorElement>,
		href: string,
		closeDrawer?: () => void,
	) => {
		setMenuValue("");
		const hashId = getHashFromHref(href);
		const isHomeAnchor = Boolean(hashId && href.startsWith("/#"));

		if (isHomeAnchor && hashId && pathname === ROUTES.home) {
			event.preventDefault();
			setActiveSection(hashId);
			if (closeDrawer) {
				closeDrawer();
				const prefersReducedMotion = window.matchMedia(
					"(prefers-reduced-motion: reduce)",
				).matches;
				window.setTimeout(
					() => {
						scrollToHashTarget(hashId, { updateHistory: true });
					},
					prefersReducedMotion ? 0 : SHEET_CLOSE_DELAY_MS,
				);
			} else {
				scrollToHashTarget(hashId, { updateHistory: true });
			}
			return;
		}

		closeDrawer?.();
	};

	const handleLogoClick = (event: MouseEvent<HTMLAnchorElement>) => {
		setMenuValue("");
		if (pathname !== ROUTES.home) return;
		event.preventDefault();
		setActiveSection(null);
		if (window.location.hash) {
			window.history.pushState(null, "", ROUTES.home);
		}
		const prefersReducedMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		window.scrollTo({
			top: 0,
			behavior: prefersReducedMotion ? "auto" : "smooth",
		});
	};

	return (
		<header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 supports-backdrop-filter:bg-background/85 supports-backdrop-filter:backdrop-blur">
			<div className="container-site flex h-(--header-height) items-center justify-between gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
				<AppLink
					href={ROUTES.home}
					aria-label="Pathvani home"
					onClick={handleLogoClick}
					className="inline-flex w-fit shrink-0 items-center"
				>
					<BrandLogo decorative className="h-7 sm:h-8" />
				</AppLink>

				<NavigationMenu
					aria-label="Primary"
					value={menuValue}
					onValueChange={setMenuValue}
					className="hidden lg:flex"
				>
					<NavigationMenuList className="gap-1">
						{primaryNav.map((item) => {
							const active = isItemActive(item);
							const isHash = getHashFromHref(item.href) !== null;

							if (item.children?.length) {
								return (
									<NavigationMenuItem key={item.label} value={item.label}>
										<NavigationMenuTrigger
											className={cn(
												"relative bg-transparent hover:bg-muted/70 focus:bg-muted/70 data-open:bg-muted/70",
												active
													? "text-primary hover:text-primary"
													: "text-foreground/80 hover:text-foreground",
											)}
										>
											{item.label}
											{active ? (
												<span
													aria-hidden="true"
													className="absolute bottom-0.5 left-1/2 h-0.5 w-6 -translate-x-1/2 bg-highlight"
												/>
											) : null}
										</NavigationMenuTrigger>
										<NavigationMenuContent className="p-0">
											<div className="w-[540px] xl:w-[580px]">
												<ul className="grid grid-cols-2 gap-1 p-2">
													{item.children.map((child: FeatureNavItem) => {
														const Icon = featureIcons[child.icon];
														const childActive = isHrefActive(child.href);
														return (
															<li key={child.label}>
																<NavigationMenuLink
																	asChild
																	active={childActive}
																	className={cn(
																		"group/item flex flex-row items-start gap-3 p-3 transition-colors",
																		childActive
																			? "bg-secondary/80 text-primary"
																			: "hover:bg-surface",
																	)}
																>
																	<AppLink
																		href={child.href}
																		onClick={(event) =>
																			handleNavClick(event, child.href)
																		}
																	>
																		<span className="mt-0.5 flex size-8 shrink-0 items-center justify-center border border-border bg-surface text-primary transition-colors group-hover/item:border-primary/30 group-hover/item:bg-secondary">
																			<Icon
																				className="size-4"
																				aria-hidden="true"
																			/>
																		</span>
																		<span className="flex min-w-0 flex-col gap-0.5">
																			<span className="text-sm font-medium text-foreground group-hover/item:text-primary">
																				{child.label}
																			</span>
																			<span className="line-clamp-2 text-xs/relaxed text-muted-foreground">
																				{child.description}
																			</span>
																		</span>
																	</AppLink>
																</NavigationMenuLink>
															</li>
														);
													})}
												</ul>
												<div className="flex items-center justify-between border-t border-border bg-surface px-4 py-2.5">
													<span className="text-xs text-muted-foreground">
														Structured AI prep and expert verification.
													</span>
													<NavigationMenuLink
														asChild
														className="inline-flex flex-row items-center gap-1 p-0 text-xs font-semibold text-primary hover:bg-transparent hover:underline focus:bg-transparent"
													>
														<AppLink
															href={item.href}
															onClick={(event) =>
																handleNavClick(event, item.href)
															}
														>
															Explore all features
															<ArrowRightIcon
																className="size-3.5"
																aria-hidden="true"
															/>
														</AppLink>
													</NavigationMenuLink>
												</div>
											</div>
										</NavigationMenuContent>
									</NavigationMenuItem>
								);
							}

							return (
								<NavigationMenuItem key={item.href}>
									<NavigationMenuLink
										asChild
										active={active}
										className={cn(
											navigationMenuTriggerStyle(),
											"relative bg-transparent hover:bg-muted/70 focus:bg-muted/70",
											active
												? "text-primary hover:text-primary"
												: "text-foreground/80 hover:text-foreground",
										)}
									>
										<AppLink
											href={item.href}
											aria-current={
												active ? (isHash ? "location" : "page") : undefined
											}
											onClick={(event) => handleNavClick(event, item.href)}
										>
											{item.label}
											{active ? (
												<span
													aria-hidden="true"
													className="absolute bottom-0.5 left-1/2 h-0.5 w-6 -translate-x-1/2 bg-highlight"
												/>
											) : null}
										</AppLink>
									</NavigationMenuLink>
								</NavigationMenuItem>
							);
						})}
					</NavigationMenuList>
				</NavigationMenu>

				<div className="hidden items-center justify-end gap-2 lg:flex">
					<ModeToggle className="size-10" />
					{user ? (
						<>
							<Button
								asChild
								variant="ghost"
								size="lg"
								className="h-10 px-3 text-sm"
							>
								<AppLink href={getPostAuthDestination(user)}>Workspace</AppLink>
							</Button>
							<UserMenu
								user={user}
								onLogout={onLogout}
								onLogoutAll={onLogoutAll}
							/>
						</>
					) : (
						<>
							<Button
								asChild
								variant="ghost"
								size="lg"
								className="h-10 px-4 text-sm font-medium text-foreground"
							>
								<AppLink href={ROUTES.login}>Log In</AppLink>
							</Button>
							<Button
								asChild
								size="lg"
								className="h-10 gap-1.5 px-4 text-sm font-semibold"
							>
								<AppLink href={ROUTES.register}>
									Start Free
									<ArrowRightIcon
										aria-hidden="true"
										data-icon="inline-end"
										className="size-4 transition-transform group-hover/button:translate-x-0.5"
									/>
								</AppLink>
							</Button>
						</>
					)}
				</div>

				<div className="flex items-center gap-1.5 lg:hidden">
					<ModeToggle className="size-10" />
					<MobileNavDrawer
						title="Main navigation"
						content={(close) => (
							<nav aria-label="Main navigation" className="flex flex-col">
								{primaryNav.map((item) => {
									const active = isItemActive(item);
									const isHash = getHashFromHref(item.href) !== null;

									if (item.children?.length) {
										return (
											<Collapsible
												key={item.label}
												open={mobileFeaturesOpen}
												onOpenChange={setMobileFeaturesOpen}
											>
												<CollapsibleTrigger
													type="button"
													className={cn(
														"flex min-h-12 w-full items-center justify-between border-l-2 px-4 text-left text-base font-medium transition-colors",
														active
															? "border-primary bg-secondary text-primary"
															: "border-transparent text-foreground hover:bg-muted",
													)}
												>
													<span>{item.label}</span>
													<ChevronDownIcon
														aria-hidden="true"
														className={cn(
															"size-4 text-muted-foreground transition-transform duration-200",
															mobileFeaturesOpen && "rotate-180 text-primary",
														)}
													/>
												</CollapsibleTrigger>
												<CollapsibleContent className="border-l-2 border-border/80 bg-surface/60 pl-2">
													<ul className="flex flex-col py-1">
														{item.children.map((child: FeatureNavItem) => {
															const Icon = featureIcons[child.icon];
															const childActive = isHrefActive(child.href);
															return (
																<li key={child.label}>
																	<AppLink
																		href={child.href}
																		onClick={(event) =>
																			handleNavClick(event, child.href, close)
																		}
																		className={cn(
																			"flex items-start gap-3 px-3 py-2.5 transition-colors",
																			childActive
																				? "bg-secondary text-primary"
																				: "text-foreground hover:bg-muted",
																		)}
																	>
																		<span className="mt-0.5 flex size-7 shrink-0 items-center justify-center border border-border bg-background text-primary">
																			<Icon
																				className="size-3.5"
																				aria-hidden="true"
																			/>
																		</span>
																		<span className="flex min-w-0 flex-col gap-0.5">
																			<span className="text-sm font-medium">
																				{child.label}
																			</span>
																			<span className="text-xs/snug text-muted-foreground">
																				{child.description}
																			</span>
																		</span>
																	</AppLink>
																</li>
															);
														})}
														<li className="border-t border-border/60 pt-1">
															<AppLink
																href={item.href}
																onClick={(event) =>
																	handleNavClick(event, item.href, close)
																}
																className="flex min-h-10 items-center gap-1.5 px-3 text-xs font-semibold text-primary hover:bg-muted"
															>
																Explore all features
																<ArrowRightIcon
																	className="size-3.5"
																	aria-hidden="true"
																/>
															</AppLink>
														</li>
													</ul>
												</CollapsibleContent>
											</Collapsible>
										);
									}

									return (
										<AppLink
											key={item.href}
											href={item.href}
											onClick={(event) =>
												handleNavClick(event, item.href, close)
											}
											aria-current={
												active ? (isHash ? "location" : "page") : undefined
											}
											className={cn(
												"flex min-h-12 items-center border-l-2 px-4 text-base font-medium transition-colors",
												active
													? "border-primary bg-secondary text-primary"
													: "border-transparent text-foreground hover:bg-muted",
											)}
										>
											{item.label}
										</AppLink>
									);
								})}
							</nav>
						)}
						footer={(close) =>
							user ? (
								<>
									<p className="truncate text-sm text-muted-foreground">
										Signed in as{" "}
										<span className="font-medium text-foreground">
											{user.fullName}
										</span>
									</p>
									<Button asChild size="xl" className="w-full">
										<AppLink
											href={getPostAuthDestination(user)}
											onClick={close}
										>
											Go to Workspace
										</AppLink>
									</Button>
									<Button
										variant="outline"
										size="xl"
										className="w-full"
										onClick={() => {
											close();
											onLogout();
										}}
									>
										Log Out
									</Button>
								</>
							) : (
								<>
									<Button asChild size="xl" className="w-full">
										<AppLink href={ROUTES.register} onClick={close}>
											Start Free
											<ArrowRightIcon
												aria-hidden="true"
												data-icon="inline-end"
											/>
										</AppLink>
									</Button>
									<Button
										asChild
										variant="outline"
										size="xl"
										className="w-full"
									>
										<AppLink href={ROUTES.login} onClick={close}>
											Log In
										</AppLink>
									</Button>
								</>
							)
						}
					/>
				</div>
			</div>
		</header>
	);
}

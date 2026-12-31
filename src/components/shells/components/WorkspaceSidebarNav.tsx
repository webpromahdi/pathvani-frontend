"use client";

import { ChevronDownIcon, LockIcon } from "lucide-react";
import { Fragment, useState } from "react";
import AppLink from "@/components/shared/AppLink";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { WorkspaceNavGroup, WorkspaceNavItem } from "@/types/navigation";

type WorkspaceSidebarNavProps = {
	groups: WorkspaceNavGroup[];
	pathname: string;
	/** Whether an item's access rule is currently unmet for this user. */
	isLocked?: (item: WorkspaceNavItem) => boolean;
	onNavigate?: () => void;
	onItemPrefetch?: (item: WorkspaceNavItem) => void;
	collapsed?: boolean;
	label?: string;
};

export function isNavItemActive(item: WorkspaceNavItem, pathname: string) {
	if (!item.href) return false;
	const matchesHref = item.exact
		? pathname === item.href
		: pathname === item.href || pathname.startsWith(`${item.href}/`);
	return (
		matchesHref ||
		(item.match ?? []).some((prefix) => pathname.startsWith(prefix))
	);
}

const lockLabel = (item: WorkspaceNavItem) =>
	item.lockLabel ??
	(item.access === "eligibility"
		? "Unlocks through eligibility"
		: "Requires the 3-Month Pass");

function NavItem({
	item,
	active,
	locked,
	collapsed,
	onNavigate,
	onPrefetch,
}: {
	item: WorkspaceNavItem;
	active: boolean;
	locked: boolean;
	collapsed: boolean;
	onNavigate?: () => void;
	onPrefetch?: (item: WorkspaceNavItem) => void;
}) {
	const Icon = item.icon;
	const isUpcoming = item.status === "upcoming" || !item.href;
	// Never display both a lock icon and a Soon badge on the same item.
	const showLock = !isUpcoming && locked;
	const hasBadge =
		!isUpcoming &&
		!showLock &&
		item.badge !== undefined &&
		item.badge !== 0 &&
		item.badge !== "";

	if (collapsed) {
		const tooltipMeta = isUpcoming
			? "Soon"
			: showLock
				? lockLabel(item)
				: hasBadge
					? `${item.badge}`
					: null;

		const triggerEl = isUpcoming ? (
			<button
				type="button"
				aria-disabled="true"
				aria-label={`${item.label} (coming soon)`}
				className="relative flex size-10 cursor-default items-center justify-center text-muted-foreground/75 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
			>
				<Icon className="size-[18px] shrink-0" aria-hidden="true" />
			</button>
		) : (
			<AppLink
				href={item.href ?? "#"}
				onClick={onNavigate}
				onMouseEnter={onPrefetch ? () => onPrefetch(item) : undefined}
				onFocus={onPrefetch ? () => onPrefetch(item) : undefined}
				aria-current={active ? "page" : undefined}
				aria-label={item.label}
				className={cn(
					"relative flex size-10 items-center justify-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
					active
						? "bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-1 before:left-0 before:w-[3px] before:bg-primary"
						: "text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
				)}
			>
				<Icon className="size-[18px] shrink-0" aria-hidden="true" />
				{showLock ? (
					<LockIcon
						className="absolute right-1.5 bottom-1.5 size-2.5 text-muted-foreground"
						aria-hidden="true"
					/>
				) : hasBadge ? (
					<span
						aria-hidden="true"
						className="absolute top-1 right-1 flex min-w-4 items-center justify-center bg-primary px-1 py-px font-mono text-[9px] font-semibold leading-none text-primary-foreground"
					>
						{item.badge}
					</span>
				) : null}
			</AppLink>
		);

		return (
			<li className="flex justify-center">
				<Tooltip>
					<TooltipTrigger asChild>{triggerEl}</TooltipTrigger>
					<TooltipContent side="right" sideOffset={10}>
						<span className="font-medium">{item.label}</span>
						{tooltipMeta ? (
							<span className="ml-1.5 text-[11px] opacity-75">
								· {tooltipMeta}
							</span>
						) : null}
					</TooltipContent>
				</Tooltip>
			</li>
		);
	}

	const content = (
		<>
			<Icon
				className={cn(
					"size-4 shrink-0 transition-colors",
					active
						? "text-sidebar-accent-foreground"
						: "text-sidebar-foreground/75 group-hover/nav:text-sidebar-accent-foreground",
				)}
				aria-hidden="true"
			/>
			<span className="flex-1 whitespace-nowrap">{item.label}</span>
			{isUpcoming ? (
				<span className="shrink-0 bg-secondary px-1.5 py-0.5 text-[11px] font-medium leading-none text-primary">
					Soon
				</span>
			) : showLock ? (
				<LockIcon
					className="size-3.5 shrink-0 text-muted-foreground"
					aria-label={lockLabel(item)}
				/>
			) : hasBadge ? (
				<span className="shrink-0 bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none text-primary tabular-nums">
					{item.badge}
				</span>
			) : null}
		</>
	);

	if (isUpcoming) {
		return (
			<li>
				<span
					aria-disabled="true"
					title={`${item.label} is coming in a later release`}
					className="flex min-h-9 cursor-default items-center gap-2.5 border-l-[3px] border-transparent px-3 text-[13px] font-medium text-muted-foreground/85"
				>
					{content}
					<span className="sr-only">(coming soon)</span>
				</span>
			</li>
		);
	}

	return (
		<li>
			<AppLink
				href={item.href ?? "#"}
				onClick={onNavigate}
				onMouseEnter={onPrefetch ? () => onPrefetch(item) : undefined}
				onFocus={onPrefetch ? () => onPrefetch(item) : undefined}
				aria-current={active ? "page" : undefined}
				className={cn(
					"group/nav flex min-h-9 items-center gap-2.5 border-l-[3px] px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
					active
						? "border-primary bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
						: "border-transparent text-sidebar-foreground/90 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
				)}
			>
				{content}
			</AppLink>
		</li>
	);
}

/** Grouped, collapsible workspace navigation shared by the desktop sidebar, tablet rail, and mobile drawer. */
export default function WorkspaceSidebarNav({
	groups,
	pathname,
	isLocked,
	onNavigate,
	onItemPrefetch,
	collapsed = false,
	label = "Workspace",
}: WorkspaceSidebarNavProps) {
	const activeGroupId = groups.find((group) =>
		group.items.some((item) => isNavItemActive(item, pathname)),
	)?.id;
	const [open, setOpen] = useState<Set<string>>(
		() => new Set(groups.map((group) => group.id)),
	);
	const [lastActiveGroupId, setLastActiveGroupId] = useState(activeGroupId);

	if (activeGroupId !== lastActiveGroupId) {
		setLastActiveGroupId(activeGroupId);
		if (activeGroupId && !open.has(activeGroupId)) {
			setOpen(new Set(open).add(activeGroupId));
		}
	}

	const toggle = (id: string, next: boolean) =>
		setOpen((current) => {
			const updated = new Set(current);
			if (next) updated.add(id);
			else updated.delete(id);
			return updated;
		});

	if (collapsed) {
		return (
			<nav aria-label={label} className="flex flex-col items-center gap-1.5">
				{groups.map((group, index) => (
					<Fragment key={group.id}>
						{index > 0 ? (
							<Separator className="my-1 w-8 bg-sidebar-border" />
						) : null}
						<ul className="flex w-full flex-col gap-1">
							{group.items.map((item) => (
								<NavItem
									key={item.id}
									item={item}
									active={isNavItemActive(item, pathname)}
									locked={isLocked?.(item) ?? false}
									collapsed
									onNavigate={onNavigate}
									onPrefetch={onItemPrefetch}
								/>
							))}
						</ul>
					</Fragment>
				))}
			</nav>
		);
	}

	return (
		<nav aria-label={label} className="flex flex-col gap-1.5">
			{groups.map((group) => {
				const items = (
					<ul className="flex flex-col gap-0.5">
						{group.items.map((item) => (
							<NavItem
								key={item.id}
								item={item}
								active={isNavItemActive(item, pathname)}
								locked={isLocked?.(item) ?? false}
								collapsed={false}
								onNavigate={onNavigate}
								onPrefetch={onItemPrefetch}
							/>
						))}
					</ul>
				);

				if (group.items.length === 1 && group.items[0]?.label === group.label) {
					return (
						<div key={group.id} className="pb-1">
							{items}
						</div>
					);
				}

				if (group.collapsible === false) {
					return (
						<div key={group.id} className="pt-2">
							<p className="flex min-h-7 items-center px-3 font-mono text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
								<span className="whitespace-nowrap">{group.label}</span>
							</p>
							<div className="pt-0.5 pb-1">{items}</div>
						</div>
					);
				}

				return (
					<Collapsible
						key={group.id}
						open={open.has(group.id)}
						onOpenChange={(next) => toggle(group.id, next)}
						className="pt-1"
					>
						<CollapsibleTrigger className="group/trigger flex min-h-8 w-full cursor-pointer items-center justify-between px-3 font-mono text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase transition-colors outline-none hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset">
							<span className="whitespace-nowrap">{group.label}</span>
							<ChevronDownIcon
								className="size-3.5 shrink-0 transition-transform duration-150 group-data-[state=open]/trigger:rotate-180"
								aria-hidden="true"
							/>
						</CollapsibleTrigger>
						<CollapsibleContent className="pt-0.5 pb-1">
							{items}
						</CollapsibleContent>
					</Collapsible>
				);
			})}
		</nav>
	);
}

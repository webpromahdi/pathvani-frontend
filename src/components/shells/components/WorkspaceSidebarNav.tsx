"use client";

import { ChevronDownIcon, LockIcon } from "lucide-react";
import { useState } from "react";
import AppLink from "@/components/shared/AppLink";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type { WorkspaceNavGroup, WorkspaceNavItem } from "@/types/navigation";

type WorkspaceSidebarNavProps = {
	groups: WorkspaceNavGroup[];
	pathname: string;
	/** Whether an item's access rule is currently unmet for this user. */
	isLocked?: (item: WorkspaceNavItem) => boolean;
	onNavigate?: () => void;
	onItemPrefetch?: (item: WorkspaceNavItem) => void;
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
	item.access === "eligibility"
		? "Unlocks through eligibility"
		: "Requires the 3-Month Pass";

function NavItem({
	item,
	active,
	locked,
	onNavigate,
	onPrefetch,
}: {
	item: WorkspaceNavItem;
	active: boolean;
	locked: boolean;
	onNavigate?: () => void;
	onPrefetch?: (item: WorkspaceNavItem) => void;
}) {
	const Icon = item.icon;
	const content = (
		<>
			<Icon className="size-4 shrink-0" aria-hidden="true" />
			<span className="min-w-0 flex-1 truncate">{item.label}</span>
			{locked ? (
				<LockIcon
					className="size-3.5 shrink-0 text-muted-foreground"
					aria-label={lockLabel(item)}
				/>
			) : null}
			{item.status === "upcoming" ? (
				<span className="shrink-0 font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
					Soon
				</span>
			) : null}
		</>
	);

	if (item.status === "upcoming" || !item.href) {
		return (
			<li>
				<span
					aria-disabled="true"
					title={`${item.label} is coming in a later release${locked ? `. ${lockLabel(item)}.` : ""}`}
					className="flex min-h-9 cursor-default items-center gap-2.5 border-l-2 border-transparent px-3 text-[13px] text-muted-foreground/80"
				>
					{content}
					<span className="sr-only">
						(coming soon{locked ? `, ${lockLabel(item).toLowerCase()}` : ""})
					</span>
				</span>
			</li>
		);
	}

	return (
		<li>
			<AppLink
				href={item.href}
				onClick={onNavigate}
				onMouseEnter={onPrefetch ? () => onPrefetch(item) : undefined}
				onFocus={onPrefetch ? () => onPrefetch(item) : undefined}
				aria-current={active ? "page" : undefined}
				className={cn(
					"flex min-h-9 items-center gap-2.5 border-l-2 px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring",
					active
						? "border-primary bg-secondary text-primary"
						: "border-transparent text-foreground hover:bg-muted",
				)}
			>
				{content}
			</AppLink>
		</li>
	);
}

/** Grouped, collapsible workspace navigation shared by the desktop sidebar and mobile drawer. */
export default function WorkspaceSidebarNav({
	groups,
	pathname,
	isLocked,
	onNavigate,
	onItemPrefetch,
	label = "Workspace",
}: WorkspaceSidebarNavProps) {
	const activeGroupId = groups.find((group) =>
		group.items.some((item) => isNavItemActive(item, pathname)),
	)?.id;
	const [open, setOpen] = useState<Set<string>>(
		() => new Set(activeGroupId ? [activeGroupId] : []),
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

	return (
		<nav aria-label={label} className="flex flex-col gap-1">
			{groups.map((group) => {
				const items = (
					<ul className="flex flex-col gap-0.5">
						{group.items.map((item) => (
							<NavItem
								key={item.id}
								item={item}
								active={isNavItemActive(item, pathname)}
								locked={isLocked?.(item) ?? false}
								onNavigate={onNavigate}
								onPrefetch={onItemPrefetch}
							/>
						))}
					</ul>
				);

				if (group.items.length === 1 && group.items[0]?.label === group.label) {
					return (
						<div key={group.id} className="pb-2">
							{items}
						</div>
					);
				}

				return (
					<Collapsible
						key={group.id}
						open={open.has(group.id)}
						onOpenChange={(next) => toggle(group.id, next)}
					>
						<CollapsibleTrigger className="group/trigger flex min-h-9 w-full items-center justify-between px-3 font-mono text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring">
							{group.label}
							<ChevronDownIcon
								className="size-3.5 transition-transform group-data-[state=open]/trigger:rotate-180"
								aria-hidden="true"
							/>
						</CollapsibleTrigger>
						<CollapsibleContent className="pb-2">{items}</CollapsibleContent>
					</Collapsible>
				);
			})}
		</nav>
	);
}

import type { LucideIcon } from "lucide-react";

/** `upcoming` marks modules not built yet; `access` marks genuine learner eligibility rules. */
export interface WorkspaceNavItem {
	id: string;
	label: string;
	icon: LucideIcon;
	href?: string;
	status: "available" | "upcoming";
	access?: "paid_pass" | "eligibility";
	/** Optional custom tooltip/aria-label when `isLocked` returns true. */
	lockLabel?: string;
	/** Optional numeric or short text badge (e.g. pending review count). */
	badge?: number | string;
	/** Additional path prefixes that mark this item active. */
	match?: string[];
	exact?: boolean;
}

export interface WorkspaceNavGroup {
	id: string;
	label: string;
	items: WorkspaceNavItem[];
	/** Defaults to true; set false for static uppercase section headers. */
	collapsible?: boolean;
}

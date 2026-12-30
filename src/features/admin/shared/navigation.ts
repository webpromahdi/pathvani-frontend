import {
	BookOpenIcon,
	ClipboardListIcon,
	CreditCardIcon,
	LayersIcon,
	LayoutGridIcon,
	SettingsIcon,
	UsersIcon,
	VideoIcon,
} from "lucide-react";
import { ADMIN_ROUTES } from "@/config/routes";
import type { WorkspaceNavGroup, WorkspaceNavItem } from "@/types/navigation";

export function buildAdminNavigation(
	pendingReviewCount: number,
): WorkspaceNavGroup[] {
	return [
		{
			id: "overview",
			label: "Overview",
			items: [
				{
					id: "admin-overview",
					label: "Overview",
					icon: LayoutGridIcon,
					href: ADMIN_ROUTES.home,
					status: "available",
					exact: true,
				},
			],
		},
		{
			id: "operations",
			label: "Operations",
			collapsible: false,
			items: [
				{
					id: "admin-users",
					label: "Users",
					icon: UsersIcon,
					href: ADMIN_ROUTES.users,
					status: "available",
				},
				{
					id: "admin-batches",
					label: "Batches",
					icon: LayersIcon,
					href: ADMIN_ROUTES.batches,
					status: "available",
				},
				{
					id: "admin-interviews",
					label: "Interviews",
					icon: VideoIcon,
					href: ADMIN_ROUTES.interviews,
					status: "available",
				},
			],
		},
		{
			id: "learning",
			label: "Learning",
			collapsible: false,
			items: [
				{
					id: "admin-tracks",
					label: "Tracks & Content",
					icon: BookOpenIcon,
					href: ADMIN_ROUTES.tracks,
					status: "available",
				},
			],
		},
		{
			id: "administration",
			label: "Administration",
			collapsible: false,
			items: [
				{
					id: "admin-reviews",
					label: "Reviews",
					icon: ClipboardListIcon,
					href: ADMIN_ROUTES.reviews,
					status: "available",
					badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
				},
				{
					id: "admin-payments",
					label: "Payments & Passes",
					icon: CreditCardIcon,
					href: ADMIN_ROUTES.payments,
					status: "available",
				},
			],
		},
	];
}

export const adminBottomNavItems: WorkspaceNavItem[] = [
	{
		id: "admin-settings",
		label: "Settings",
		icon: SettingsIcon,
		href: ADMIN_ROUTES.settings,
		status: "available",
	},
];

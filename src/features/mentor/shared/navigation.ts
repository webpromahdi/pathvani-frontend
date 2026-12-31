import { CalendarDaysIcon, VideoIcon, WalletIcon } from "lucide-react";
import { MENTOR_ROUTES } from "@/config/routes";
import type { WorkspaceNavGroup } from "@/types/navigation";

export function buildMentorNavigation(): WorkspaceNavGroup[] {
	return [
		{
			id: "workspace",
			label: "Workspace",
			collapsible: false,
			items: [
				{
					id: "mentor-interviews",
					label: "My Interviews",
					icon: VideoIcon,
					href: MENTOR_ROUTES.home,
					status: "available",
					exact: true,
				},
				{
					id: "mentor-availability",
					label: "My Availability",
					icon: CalendarDaysIcon,
					href: MENTOR_ROUTES.availability,
					status: "available",
					lockLabel: "Unlocks after mentor verification and calibration",
				},
			],
		},
		{
			id: "payments",
			label: "Payments",
			collapsible: false,
			items: [
				{
					id: "mentor-earnings",
					label: "My Earnings",
					icon: WalletIcon,
					href: MENTOR_ROUTES.earnings,
					status: "available",
				},
			],
		},
	];
}

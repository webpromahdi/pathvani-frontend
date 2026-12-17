import {
	BriefcaseIcon,
	CalendarClockIcon,
	ClipboardCheckIcon,
	CompassIcon,
	IdCardIcon,
	LayoutDashboardIcon,
	SettingsIcon,
	ShieldCheckIcon,
	UserCheckIcon,
	UsersIcon,
} from "lucide-react";
import type { UserRole } from "@/api/contracts/auth";
import {
	ADMIN_ROUTES,
	MENTOR_ROUTES,
	RECRUITER_ROUTES,
	ROUTES,
} from "@/config/routes";
import type { WorkspaceNavGroup } from "@/types/navigation";

export type NonLearnerRole = Exclude<UserRole, "learner">;

export const ROLE_WORKSPACE_NAV: Record<NonLearnerRole, WorkspaceNavGroup[]> = {
	mentor: [
		{
			id: "overview",
			label: "Overview",
			items: [
				{
					id: "mentor-home",
					label: "Overview",
					icon: LayoutDashboardIcon,
					href: MENTOR_ROUTES.home,
					status: "available",
					exact: true,
				},
			],
		},
		{
			id: "mentoring",
			label: "Mentoring",
			items: [
				{
					id: "schedule",
					label: "Interview Schedule",
					icon: CalendarClockIcon,
					status: "upcoming",
				},
				{
					id: "assessments",
					label: "Learner Assessments",
					icon: ClipboardCheckIcon,
					status: "upcoming",
				},
			],
		},
		{
			id: "account",
			label: "Account",
			items: [
				{
					id: "security",
					label: "Account Security",
					icon: ShieldCheckIcon,
					href: ROUTES.changePassword,
					status: "available",
				},
			],
		},
	],
	platform_admin: [
		{
			id: "overview",
			label: "Overview",
			items: [
				{
					id: "admin-home",
					label: "Overview",
					icon: LayoutDashboardIcon,
					href: ADMIN_ROUTES.home,
					status: "available",
					exact: true,
				},
			],
		},
		{
			id: "operations",
			label: "Platform",
			items: [
				{
					id: "users",
					label: "Users & Invitations",
					icon: UsersIcon,
					status: "upcoming",
				},
				{
					id: "tracks",
					label: "Career Track Content",
					icon: CompassIcon,
					status: "upcoming",
				},
				{
					id: "platform-settings",
					label: "Platform Settings",
					icon: SettingsIcon,
					status: "upcoming",
				},
			],
		},
		{
			id: "account",
			label: "Account",
			items: [
				{
					id: "security",
					label: "Account Security",
					icon: ShieldCheckIcon,
					href: ROUTES.changePassword,
					status: "available",
				},
			],
		},
	],
	recruiter: [
		{
			id: "overview",
			label: "Overview",
			items: [
				{
					id: "recruiter-home",
					label: "Overview",
					icon: LayoutDashboardIcon,
					href: RECRUITER_ROUTES.home,
					status: "available",
					exact: true,
				},
			],
		},
		{
			id: "hiring",
			label: "Hiring",
			items: [
				{
					id: "candidates",
					label: "Verified Candidates",
					icon: UserCheckIcon,
					status: "upcoming",
				},
				{
					id: "passports",
					label: "Readiness Passports",
					icon: IdCardIcon,
					status: "upcoming",
				},
				{
					id: "jobs",
					label: "Opportunities",
					icon: BriefcaseIcon,
					status: "upcoming",
				},
			],
		},
		{
			id: "account",
			label: "Account",
			items: [
				{
					id: "security",
					label: "Account Security",
					icon: ShieldCheckIcon,
					href: ROUTES.changePassword,
					status: "available",
				},
			],
		},
	],
};

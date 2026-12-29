import {
	AwardIcon,
	CalendarRangeIcon,
	CompassIcon,
	FileTextIcon,
	GaugeIcon,
	IdCardIcon,
	LayoutGridIcon,
	MapIcon,
	TrendingUpIcon,
	UserRoundCheckIcon,
	UsersIcon,
} from "lucide-react";
import { LEARNER_ROUTES } from "@/config/routes";
import type { WorkspaceNavGroup } from "@/types/navigation";

/**
 * Centralized learner navigation. Flip `status` to "available" and add `href`
 * as later phases deliver each module.
 */
export const learnerNavigation: WorkspaceNavGroup[] = [
	{
		id: "overview",
		label: "Overview",
		items: [
			{
				id: "overview",
				label: "Overview",
				icon: LayoutGridIcon,
				href: LEARNER_ROUTES.home,
				status: "available",
				exact: true,
			},
		],
	},
	{
		id: "preparation",
		label: "Preparation",
		items: [
			{
				id: "career-track",
				label: "Career Track",
				icon: CompassIcon,
				href: LEARNER_ROUTES.careerTrack,
				status: "available",
				match: [LEARNER_ROUTES.onboarding, LEARNER_ROUTES.diagnose],
			},
			{
				id: "sprint",
				label: "Sprint",
				icon: CalendarRangeIcon,
				href: LEARNER_ROUTES.sprint,
				status: "available",
				access: "paid_pass",
			},
			{
				id: "career-quest",
				label: "Career Quest",
				icon: MapIcon,
				href: LEARNER_ROUTES.careerQuest,
				status: "available",
				access: "paid_pass",
			},
		],
	},
	{
		id: "mock-interviews",
		label: "Mock Interviews",
		items: [
			{
				id: "peer-interviews",
				label: "With Peers",
				icon: UsersIcon,
				href: LEARNER_ROUTES.peerInterviews,
				status: "available",
			},
			{
				id: "pro-interviews",
				label: "With Experts",
				icon: UserRoundCheckIcon,
				href: LEARNER_ROUTES.proInterviews,
				status: "available",
			},
		],
	},
	{
		id: "progress",
		label: "Progress",
		items: [
			{
				id: "skill-map",
				label: "Skill Progress",
				icon: TrendingUpIcon,
				href: LEARNER_ROUTES.skillMap,
				status: "available",
			},
			{
				id: "readiness",
				label: "Readiness Score",
				icon: GaugeIcon,
				href: LEARNER_ROUTES.readiness,
				status: "available",
			},
			{
				id: "achievements",
				label: "Career Milestones",
				icon: AwardIcon,
				href: LEARNER_ROUTES.achievements,
				status: "available",
			},
			{
				id: "passport",
				label: "Passport",
				icon: IdCardIcon,
				status: "upcoming",
				access: "eligibility",
			},
		],
	},
	{
		id: "tools",
		label: "Career Tools",
		items: [
			{
				id: "cv-studio",
				label: "CV Studio",
				icon: FileTextIcon,
				status: "upcoming",
				access: "paid_pass",
			},
		],
	},
];

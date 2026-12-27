import {
	AwardIcon,
	BotIcon,
	BriefcaseIcon,
	CalendarRangeIcon,
	CompassIcon,
	CreditCardIcon,
	FileTextIcon,
	GaugeIcon,
	IdCardIcon,
	LayoutDashboardIcon,
	MapIcon,
	MessagesSquareIcon,
	SettingsIcon,
	TrendingUpIcon,
	UserRoundCheckIcon,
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
				icon: LayoutDashboardIcon,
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
				label: "My Career Track",
				icon: CompassIcon,
				href: LEARNER_ROUTES.careerTrack,
				status: "available",
				match: ["/learner/onboarding", LEARNER_ROUTES.diagnose],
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
			{
				id: "skill-map",
				label: "My Skill Progress",
				icon: TrendingUpIcon,
				href: LEARNER_ROUTES.skillMap,
				status: "available",
			},
		],
	},
	{
		id: "interviews",
		label: "Interviews",
		items: [
			{
				id: "peer-interviews",
				label: "Peer Mock Interviews",
				icon: MessagesSquareIcon,
				href: LEARNER_ROUTES.peerInterviews,
				status: "available",
			},
			{
				id: "pro-interviews",
				label: "Professional Mock Interviews",
				icon: UserRoundCheckIcon,
				href: LEARNER_ROUTES.proInterviews,
				status: "available",
			},
		],
	},
	{
		id: "progress",
		label: "My Progress",
		items: [
			{
				id: "readiness",
				label: "Readiness Score",
				icon: GaugeIcon,
				href: LEARNER_ROUTES.readiness,
				status: "available",
			},
			{
				id: "achievements",
				label: "Achievements and Career Road",
				icon: AwardIcon,
				href: LEARNER_ROUTES.achievements,
				status: "available",
			},
			{
				id: "passport",
				label: "Readiness Passport",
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
				id: "ai-coach",
				label: "AI Coach",
				icon: BotIcon,
				status: "upcoming",
				access: "paid_pass",
			},
			{
				id: "cv-studio",
				label: "CV Studio",
				icon: FileTextIcon,
				status: "upcoming",
				access: "paid_pass",
			},
			{
				id: "verified-jobs",
				label: "Verified Jobs",
				icon: BriefcaseIcon,
				status: "upcoming",
				access: "eligibility",
			},
		],
	},
	{
		id: "account",
		label: "Account",
		items: [
			{
				id: "subscription",
				label: "Subscription",
				icon: CreditCardIcon,
				href: LEARNER_ROUTES.subscription,
				status: "available",
				match: [LEARNER_ROUTES.account],
			},
			{
				id: "settings",
				label: "Settings",
				icon: SettingsIcon,
				href: LEARNER_ROUTES.settings,
				status: "available",
			},
		],
	},
];

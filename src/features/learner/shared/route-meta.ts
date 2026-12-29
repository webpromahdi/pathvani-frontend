import { LEARNER_ROUTES } from "@/config/routes";

/** Static route metadata read by workspace layouts for titles and breadcrumbs. */
export interface RouteHandle {
	title?: string;
	breadcrumbPage?: string;
	crumbs?: { label: string; href?: string }[];
}

const LEARNER_ROUTE_HANDLES: Record<string, RouteHandle> = {
	[LEARNER_ROUTES.home]: { title: "Overview", crumbs: [] },
	[LEARNER_ROUTES.careerTrack]: {
		title: "My Career Track",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.onboardingTrack]: {
		title: "My Career Track",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.onboardingProfile]: {
		title: "My Career Track",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.onboardingCv]: {
		title: "My Career Track",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.diagnose]: {
		title: "Test instructions",
		breadcrumbPage: "Free Skill Test",
		crumbs: [{ label: "My Career Track", href: LEARNER_ROUTES.careerTrack }],
	},
	[LEARNER_ROUTES.report]: {
		title: "Skill Test Results",
		breadcrumbPage: "Skill Test Results",
		crumbs: [{ label: "My Career Track", href: LEARNER_ROUTES.careerTrack }],
	},
	[LEARNER_ROUTES.sprint]: {
		title: "Sprint",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.sprintSchedule]: {
		title: "Sprint",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.sprintPauses]: {
		title: "Sprint",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.careerQuest]: {
		title: "Career Quest",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.careerQuestReview]: {
		title: "Targeted Review Queue",
		crumbs: [{ label: "Career Quest", href: LEARNER_ROUTES.careerQuest }],
	},
	[LEARNER_ROUTES.skillMap]: {
		title: "My Skill Progress",
		crumbs: [{ label: "Preparation" }],
	},
	[LEARNER_ROUTES.peerInterviews]: {
		title: "Peer Mock Interviews",
		crumbs: [{ label: "Interviews" }],
	},
	[LEARNER_ROUTES.proInterviews]: {
		title: "Professional Mock Interviews",
		crumbs: [{ label: "Interviews" }],
	},
	[LEARNER_ROUTES.readiness]: {
		title: "Readiness Score",
		crumbs: [{ label: "My Progress" }],
	},
	[LEARNER_ROUTES.readinessLedger]: {
		title: "Score Ledger",
		crumbs: [{ label: "Readiness Score", href: LEARNER_ROUTES.readiness }],
	},
	[LEARNER_ROUTES.achievements]: {
		title: "Achievements & Career Road",
		crumbs: [{ label: "My Progress" }],
	},
	[LEARNER_ROUTES.subscription]: {
		title: "Subscription",
		crumbs: [{ label: "Account" }],
	},
	[LEARNER_ROUTES.account]: {
		title: "Subscription",
		crumbs: [{ label: "Account" }],
	},
	[LEARNER_ROUTES.accountPayments]: {
		title: "Payment History",
		crumbs: [{ label: "Subscription", href: LEARNER_ROUTES.subscription }],
	},
	[LEARNER_ROUTES.accountBatch]: {
		title: "My Batch",
		crumbs: [{ label: "Subscription", href: LEARNER_ROUTES.subscription }],
	},
	[LEARNER_ROUTES.settings]: {
		title: "Settings",
		crumbs: [{ label: "Account" }],
	},
};

export function getLearnerRouteHandle(pathname: string): RouteHandle {
	const normalized =
		pathname.endsWith("/") && pathname.length > 1
			? pathname.slice(0, -1)
			: pathname;
	if (LEARNER_ROUTE_HANDLES[normalized]) {
		return LEARNER_ROUTE_HANDLES[normalized];
	}
	if (normalized.startsWith(`${LEARNER_ROUTES.careerQuest}/skills/`)) {
		return {
			title: "Skill Pathway",
			crumbs: [
				{ label: "Preparation" },
				{ label: "Career Quest", href: LEARNER_ROUTES.careerQuest },
			],
		};
	}
	if (normalized.startsWith(`${LEARNER_ROUTES.careerQuest}/chapters/`)) {
		return {
			title: "Chapter Pathway",
			crumbs: [
				{ label: "Preparation" },
				{ label: "Career Quest", href: LEARNER_ROUTES.careerQuest },
			],
		};
	}
	return { title: "Overview", crumbs: [] };
}

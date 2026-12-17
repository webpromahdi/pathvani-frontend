import type { UserAccount, UserRole } from "@/api/contracts/auth";

export const LEARNER_ROUTES = {
	home: "/learner",
	onboardingTrack: "/learner/onboarding/career-track",
	onboardingProfile: "/learner/onboarding/profile",
	onboardingCv: "/learner/onboarding/cv",
	diagnose: "/learner/diagnose",
	assessment: "/learner/diagnose/assessment",
	report: "/learner/diagnose/report",
	careerTrack: "/learner/career-track",
	sprint: "/learner/sprint",
	sprintSchedule: "/learner/sprint/schedule",
	sprintPauses: "/learner/sprint/pauses",
	careerQuest: "/learner/career-quest",
	careerQuestSkill: (skillId: string) =>
		`/learner/career-quest/skills/${skillId}`,
	careerQuestChapter: (chapterId: string) =>
		`/learner/career-quest/chapters/${chapterId}`,
	careerQuestMission: (missionId: string) =>
		`/learner/career-quest/missions/${missionId}`,
	careerQuestReview: "/learner/career-quest/review",
	skillMap: "/learner/skill-map",
	readiness: "/learner/readiness",
	readinessLedger: "/learner/readiness/ledger",
	achievements: "/learner/achievements",
	account: "/learner/account",
	accountPayments: "/learner/account/payments",
	accountBatch: "/learner/account/batch",
	checkout: "/learner/checkout",
	checkoutPayment: "/learner/checkout/payment",
	checkoutStatus: "/learner/checkout/status",
	settings: "/learner/settings",
} as const;

export const MENTOR_ROUTES = {
	home: "/mentor",
} as const;

export const ADMIN_ROUTES = {
	home: "/admin",
} as const;

export const RECRUITER_ROUTES = {
	home: "/recruiter",
} as const;

export const ROUTES = {
	home: "/",
	howItWorks: "/#how-it-works",
	features: "/#features",
	faqs: "/#faq",
	about: "/#why-title",
	careerTracks: "/career-tracks",
	careerTrack: (slug: string) => `/career-tracks/${slug}`,
	pricing: "/pricing",
	login: "/login",
	register: "/register",
	verifyEmail: "/verify-email",
	forgotPassword: "/forgot-password",
	resetPassword: "/reset-password",
	acceptInvite: "/accept-invite",
	changePassword: "/change-password",
	terms: "/terms",
	privacy: "/privacy",
	contact: "/contact",
	workspace: (role: UserRole) => {
		switch (role) {
			case "learner":
				return LEARNER_ROUTES.home;
			case "mentor":
				return MENTOR_ROUTES.home;
			case "platform_admin":
				return ADMIN_ROUTES.home;
			case "recruiter":
				return RECRUITER_ROUTES.home;
		}
	},
	learner: LEARNER_ROUTES,
	mentor: MENTOR_ROUTES,
	admin: ADMIN_ROUTES,
	recruiter: RECRUITER_ROUTES,
	devScenarios: "/dev/scenarios",
} as const;

export const ROLE_SEGMENTS: Record<UserRole, string> = {
	learner: "learner",
	mentor: "mentor",
	platform_admin: "admin",
	recruiter: "recruiter",
};

export function roleFromSegment(segment: string | undefined): UserRole | null {
	const match = Object.entries(ROLE_SEGMENTS).find(
		([, value]) => value === segment,
	);
	return match ? (match[0] as UserRole) : null;
}

/**
 * Central post-authentication routing.
 */
export function getPostAuthDestination(user: UserAccount): string {
	if (user.mustChangePassword) return ROUTES.changePassword;
	return ROUTES.workspace(user.role);
}

const AUTH_PATHS = [
	"/login",
	"/register",
	"/verify-email",
	"/forgot-password",
	"/reset-password",
	"/accept-invite",
	"/change-password",
];

/** Resolves where a freshly authenticated user should land, honouring a safe `redirect` value. */
export function resolveAuthRedirect(
	user: UserAccount,
	redirect: string | null | undefined,
): string {
	if (user.mustChangePassword) return ROUTES.changePassword;
	const safe = getSafeRedirect(redirect);
	if (safe && !AUTH_PATHS.some((path) => safe.startsWith(path))) return safe;
	return getPostAuthDestination(user);
}

/** Only allow same-app relative redirects. */
export function getSafeRedirect(
	value: string | null | undefined,
): string | null {
	if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
	return value;
}

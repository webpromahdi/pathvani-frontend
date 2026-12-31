import type { UserAccount, UserRole } from "@/api/contracts/auth";

export const LEARNER_ROUTES = {
	home: "/learner",
	onboarding: "/learner/onboarding",
	onboardingTrack: "/learner/onboarding/career-track",
	onboardingProfile: "/learner/onboarding/profile",
	onboardingCv: "/learner/onboarding/cv",
	diagnose: "/learner/diagnose",
	assessment: "/learner/diagnose/assessment",
	report: "/learner/diagnose/report",
	reportSection: (
		section: "report" | "strengths" | "priorities" | "skill-map" | "feedback",
	) => `/learner/diagnose/report#${section}`,
	reportTab: (tab: "report" | "skill-map" | "priorities") =>
		`/learner/diagnose/report?tab=${tab}`,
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
	peerInterviews: "/learner/interviews/peer",
	proInterviews: "/learner/interviews/professional",
	interviewRoom: (roomId: string) => `/learner/interviews/room/${roomId}`,
	readiness: "/learner/readiness",
	readinessLedger: "/learner/readiness/ledger",
	achievements: "/learner/achievements",
	subscription: "/learner/subscription",
	account: "/learner/account",
	accountPayments: "/learner/account/payments",
	accountBatch: "/learner/account/batch",
	settings: "/learner/settings",
	profile: "/learner/settings?tab=profile",
	settingsTab: (tab: "profile" | "preferences" | "appearance" | "security") =>
		`/learner/settings?tab=${tab}`,
} as const;

export const MENTOR_ROUTES = {
	home: "/mentor",
	availability: "/mentor/availability",
	earnings: "/mentor/earnings",
	interviewRoom: (interviewId: string) =>
		`/mentor/interviews/${interviewId}/room`,
	scorecard: (interviewId: string) =>
		`/mentor/interviews/${interviewId}/scorecard`,
	settings: "/mentor/settings",
	profile: "/mentor/settings?tab=profile",
	settingsTab: (tab: "profile" | "appearance" | "security") =>
		`/mentor/settings?tab=${tab}`,
} as const;

export const ADMIN_ROUTES = {
	home: "/admin",
	users: "/admin/users",
	batches: "/admin/batches",
	batchDetail: (batchId: string) => `/admin/batches/${batchId}`,
	interviews: "/admin/interviews",
	tracks: "/admin/tracks",
	trackDetail: (trackId: string) => `/admin/tracks/${trackId}`,
	reviews: "/admin/reviews",
	payments: "/admin/payments",
	settings: "/admin/settings",
	profile: "/admin/settings?tab=scoring",
	settingsTab: (tab: "scoring" | "preparation" | "permissions" | "audit") =>
		`/admin/settings?tab=${tab}`,
} as const;

export const RECRUITER_ROUTES = {
	home: "/recruiter",
	settings: "/recruiter/settings",
	profile: "/recruiter/settings?tab=profile",
	settingsTab: (tab: "profile" | "appearance" | "security") =>
		`/recruiter/settings?tab=${tab}`,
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
	googleCallback: "/auth/google/callback",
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
	settings: (role: UserRole) => {
		switch (role) {
			case "learner":
				return LEARNER_ROUTES.settings;
			case "mentor":
				return MENTOR_ROUTES.settings;
			case "platform_admin":
				return ADMIN_ROUTES.settings;
			case "recruiter":
				return RECRUITER_ROUTES.settings;
		}
	},
	profile: (role: UserRole) => {
		switch (role) {
			case "learner":
				return LEARNER_ROUTES.profile;
			case "mentor":
				return MENTOR_ROUTES.profile;
			case "platform_admin":
				return ADMIN_ROUTES.profile;
			case "recruiter":
				return RECRUITER_ROUTES.profile;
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

export const PROTECTED_ROUTE_PREFIXES = [
	"/learner",
	"/mentor",
	"/admin",
	"/recruiter",
	"/workspace",
	"/change-password",
] as const;

export const DEV_ROUTE_PREFIX = "/dev";

const AUTH_PATHS = [
	ROUTES.login,
	ROUTES.register,
	ROUTES.verifyEmail,
	ROUTES.forgotPassword,
	ROUTES.resetPassword,
	ROUTES.acceptInvite,
	ROUTES.changePassword,
	ROUTES.googleCallback,
] as const;

function matchesPrefix(pathname: string, prefix: string): boolean {
	return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedPath(pathname: string): boolean {
	return PROTECTED_ROUTE_PREFIXES.some((prefix) =>
		matchesPrefix(pathname, prefix),
	);
}

export function isDevPath(pathname: string): boolean {
	return matchesPrefix(pathname, DEV_ROUTE_PREFIX);
}

export function isAuthPath(pathname: string): boolean {
	return AUTH_PATHS.some((path) => matchesPrefix(pathname, path));
}

/**
 * Central post-authentication routing.
 */
export function getPostAuthDestination(user: UserAccount): string {
	if (user.mustChangePassword) return ROUTES.changePassword;
	return ROUTES.workspace(user.role);
}

/** Resolves where a freshly authenticated user should land, honouring a safe `redirect` value. */
export function resolveAuthRedirect(
	user: UserAccount,
	redirect: string | null | undefined,
): string {
	if (user.mustChangePassword) return ROUTES.changePassword;
	const safe = getSafeRedirect(redirect);
	if (safe && !isAuthPath(safe.split("?")[0] ?? safe)) return safe;
	return getPostAuthDestination(user);
}

function hasControlCharacter(value: string): boolean {
	for (let i = 0; i < value.length; i += 1) {
		const code = value.charCodeAt(i);
		if (code < 0x20 || code === 0x7f) return true;
	}
	return false;
}

/**
 * Only allow same-app relative redirects.
 * Rejects protocol-relative URLs (`//evil.com`), backslashes, and control characters.
 */
export function getSafeRedirect(
	value: string | null | undefined,
): string | null {
	if (!value) return null;
	if (!value.startsWith("/") || value.startsWith("//")) return null;
	if (value.includes("\\") || hasControlCharacter(value)) return null;
	return value;
}

/** Builds a safe `/login?redirect=...` URL without looping onto auth routes. */
export function buildLoginRedirectPath(
	destination: string | null | undefined,
): string {
	const safe = getSafeRedirect(destination);
	if (!safe || isAuthPath(safe.split("?")[0] ?? safe)) {
		return ROUTES.login;
	}
	return `${ROUTES.login}?redirect=${encodeURIComponent(safe)}`;
}

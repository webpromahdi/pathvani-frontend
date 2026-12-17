import type { DemoAccountOption, UserRole } from "@/api/contracts/auth";

interface DemoAccountDefinition extends DemoAccountOption {
	passwordEnvKey:
		| "DEMO_ADMIN_PASSWORD"
		| "DEMO_LEARNER_PASSWORD"
		| "DEMO_MENTOR_PASSWORD"
		| "DEMO_RECRUITER_PASSWORD";
}

/**
 * Real backend-seeded accounts for local development testing.
 * Passwords are NEVER hardcoded here and are read strictly from server-only
 * environment variables (`DEMO_*_PASSWORD`) when `NODE_ENV !== "production"`
 * and `ENABLE_DEMO_ACCOUNTS === "true"`.
 */
const DEMO_ACCOUNT_DEFINITIONS: readonly DemoAccountDefinition[] = [
	{
		label: "Learner",
		description: "Seeded learner workspace",
		email: "learner@pathvani.local",
		role: "learner",
		passwordEnvKey: "DEMO_LEARNER_PASSWORD",
	},
	{
		label: "Mentor",
		description: "Seeded calibrated mentor",
		email: "mentor@pathvani.local",
		role: "mentor",
		passwordEnvKey: "DEMO_MENTOR_PASSWORD",
	},
	{
		label: "Platform Admin",
		description: "Seeded platform administrator",
		email: "admin@pathvani.local",
		role: "platform_admin",
		passwordEnvKey: "DEMO_ADMIN_PASSWORD",
	},
	{
		label: "Recruiter",
		description: "Seeded verified partner recruiter",
		email: "recruiter@pathvani-partner.local",
		role: "recruiter",
		passwordEnvKey: "DEMO_RECRUITER_PASSWORD",
	},
] as const;

export interface DemoAccountEnv {
	NODE_ENV?: string;
	ENABLE_DEMO_ACCOUNTS?: string;
	DEMO_ADMIN_PASSWORD?: string;
	DEMO_LEARNER_PASSWORD?: string;
	DEMO_MENTOR_PASSWORD?: string;
	DEMO_RECRUITER_PASSWORD?: string;
}

/**
 * Strictly disables Demo Accounts in production and requires explicit opt-in
 * (`ENABLE_DEMO_ACCOUNTS=true`) in non-production environments.
 */
export function isDemoAccountsFeatureEnabled(
	envSource: DemoAccountEnv = process.env,
): boolean {
	if (envSource.NODE_ENV === "production") {
		return false;
	}
	return envSource.ENABLE_DEMO_ACCOUNTS === "true";
}

/**
 * Returns credential-free metadata for locally configured demo accounts.
 * Accounts without a configured server-only password env var are omitted.
 */
export function getPublicDemoAccounts(
	envSource: DemoAccountEnv = process.env,
): DemoAccountOption[] {
	if (!isDemoAccountsFeatureEnabled(envSource)) {
		return [];
	}

	const configured: DemoAccountOption[] = [];
	for (const def of DEMO_ACCOUNT_DEFINITIONS) {
		const secret = envSource[def.passwordEnvKey]?.trim();
		if (secret && secret.length > 0) {
			configured.push({
				label: def.label,
				description: def.description,
				email: def.email,
				role: def.role,
			});
		}
	}
	return configured;
}

/**
 * Server-only credential lookup for `/api/auth/demo-login`.
 * Never import or call this from Client Components.
 */
export function resolveDemoAccountCredentials(
	rawEmail: string,
	envSource: DemoAccountEnv = process.env,
): { email: string; password: string; role: UserRole } | null {
	if (!isDemoAccountsFeatureEnabled(envSource)) {
		return null;
	}

	const normalized = rawEmail.trim().toLowerCase();
	const match = DEMO_ACCOUNT_DEFINITIONS.find(
		(def) => def.email.toLowerCase() === normalized,
	);
	if (!match) {
		return null;
	}

	const password = envSource[match.passwordEnvKey]?.trim();
	if (!password) {
		return null;
	}

	return {
		email: match.email,
		password,
		role: match.role,
	};
}

import { redirect } from "next/navigation";
import { cache } from "react";
import type { Session, UserRole } from "@/api/contracts/auth";
import { getServerApiBaseUrl, isAuthMockMode } from "@/config/env";
import {
	buildLoginRedirectPath,
	getPostAuthDestination,
	ROUTES,
} from "@/config/routes";
import {
	type ServerAuthVerification,
	verifyServerAuthWithDeps,
} from "@/server/auth-core";
import { getAuthCookies } from "@/server/session";

export { type ServerAuthVerification, verifyServerAuthWithDeps };

/**
 * Memoized per-request authoritative session check (Data Access Layer).
 * Always call behind a `<Suspense>` boundary to preserve Next.js 16 `cacheComponents`.
 */
export const verifyServerAuth = cache(
	async (): Promise<ServerAuthVerification> => {
		if (isAuthMockMode) {
			return { status: "mock", session: null };
		}

		const authCookies = await getAuthCookies();
		return verifyServerAuthWithDeps({
			apiBaseUrl: getServerApiBaseUrl(),
			cookies: authCookies,
		});
	},
);

export const getServerSession = cache(async (): Promise<Session | null> => {
	const result = await verifyServerAuth();
	return result.status === "authenticated" ? result.session : null;
});

export interface RequireServerSessionOptions {
	allowMustChangePassword?: boolean;
	redirectTo?: string;
}

/**
 * Authoritative session guard for Server Components and Server Actions.
 * Enforces valid backend session and mandatory temporary-password replacement.
 */
export async function requireServerSession(
	options: RequireServerSessionOptions = {},
): Promise<Session> {
	const { allowMustChangePassword = false, redirectTo } = options;
	const session = await getServerSession();

	if (!session) {
		redirect(buildLoginRedirectPath(redirectTo));
	}

	if (session.user.mustChangePassword && !allowMustChangePassword) {
		redirect(ROUTES.changePassword);
	}

	return session;
}

/**
 * Authoritative role-based access control guard for Server Components and Server Actions.
 */
export async function requireServerRole(
	roles: UserRole | readonly UserRole[],
	options: RequireServerSessionOptions = {},
): Promise<Session> {
	const session = await requireServerSession(options);
	const allowed = Array.isArray(roles) ? roles : [roles];

	if (!allowed.includes(session.user.role)) {
		redirect(getPostAuthDestination(session.user));
	}

	return session;
}

import { redirect } from "next/navigation";
import { cache } from "react";
import type { Session, UserRole } from "@/api/contracts/auth";
import { isMockMode } from "@/config/env";
import { getPostAuthDestination, ROUTES } from "@/config/routes";
import { getSessionCookie } from "@/server/session";

/**
 * Server-side Data Access Layer (DAL) scaffold for Next.js 16 + `cacheComponents: true`.
 *
 * In `mock` mode, authentication remains browser-local via `useSession()`.
 * In `http` mode, validate the HttpOnly session cookie against `/api/v1/auth/me`
 * inside a `use cache: private` or React `cache()` boundary behind `<Suspense>`.
 */
export const getServerSession = cache(async (): Promise<Session | null> => {
	if (isMockMode) return null;

	const token = await getSessionCookie();
	if (!token) return null;

	// TODO(backend): Exchange/verify `token` with `${env.apiBaseUrl}/api/v1/auth/me`
	// and return the verified `Session` payload.
	return null;
});

export async function requireServerSession(): Promise<Session> {
	const session = await getServerSession();
	if (!session) redirect(ROUTES.login);
	return session;
}

export async function requireServerRole(role: UserRole): Promise<Session> {
	const session = await requireServerSession();
	if (session.user.role !== role) {
		redirect(getPostAuthDestination(session.user));
	}
	return session;
}

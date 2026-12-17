import type { BackendMeData, Session } from "@/api/contracts/auth";
import { createSessionFromBackendUser } from "@/api/contracts/auth";
import {
	ACCESS_TOKEN_COOKIE_NAME,
	REFRESH_TOKEN_COOKIE_NAME,
} from "@/config/auth";

export { ACCESS_TOKEN_COOKIE_NAME, REFRESH_TOKEN_COOKIE_NAME };

export interface AuthCookieSnapshot {
	accessToken: string | null;
	refreshToken: string | null;
	hasAnyAuthCookie: boolean;
	cookieHeader: string | null;
}

export interface CookieLookup {
	get(name: string): { value: string } | undefined;
}

export type ServerAuthVerification =
	| { status: "mock"; session: null }
	| { status: "authenticated"; session: Session }
	| { status: "needs_refresh"; session: null }
	| { status: "unauthenticated"; session: null };

export interface VerifyServerAuthDeps {
	apiBaseUrl: string;
	cookies: AuthCookieSnapshot;
	fetchImpl?: typeof fetch;
}

const REFRESHABLE_ME_ERROR_CODES = new Set([
	"TOKEN_EXPIRED",
	"UNAUTHENTICATED",
	"INVALID_TOKEN",
]);

export function normalizeCookieValue(value: string | undefined): string | null {
	const trimmed = value?.trim();
	return trimmed && trimmed.length > 0 ? trimmed : null;
}

/** Builds a minimal `Cookie` header containing only Pathvani auth cookies. */
export function buildAuthCookieHeader(tokens: {
	accessToken: string | null;
	refreshToken: string | null;
}): string | null {
	const parts: string[] = [];
	if (tokens.accessToken) {
		parts.push(`${ACCESS_TOKEN_COOKIE_NAME}=${tokens.accessToken}`);
	}
	if (tokens.refreshToken) {
		parts.push(`${REFRESH_TOKEN_COOKIE_NAME}=${tokens.refreshToken}`);
	}
	return parts.length > 0 ? parts.join("; ") : null;
}

/**
 * Lightweight cookie presence check used by Next.js 16 Proxy (`src/proxy.ts`).
 * Returns true if either `accessToken` or `refreshToken` is present so an expired
 * short-lived access token can seamlessly rotate using a valid refresh token.
 */
export function hasOptimisticAuthCookie(cookieStore: CookieLookup): boolean {
	const accessToken = normalizeCookieValue(
		cookieStore.get(ACCESS_TOKEN_COOKIE_NAME)?.value,
	);
	const refreshToken = normalizeCookieValue(
		cookieStore.get(REFRESH_TOKEN_COOKIE_NAME)?.value,
	);
	return Boolean(accessToken || refreshToken);
}

/**
 * Authoritative server-side verification routine against `GET /api/v1/auth/me`.
 *
 * OWASP refresh-rotation invariant:
 * Server Components cannot forward rotated `Set-Cookie` headers to the browser.
 * If `accessToken` is missing or rejected with a refreshable 401 while a
 * `refreshToken` cookie is present, return `{ status: "needs_refresh" }` so the
 * browser performs single-flight cookie rotation without risking reuse detection.
 */
export async function verifyServerAuthWithDeps({
	apiBaseUrl,
	cookies,
	fetchImpl = fetch,
}: VerifyServerAuthDeps): Promise<ServerAuthVerification> {
	if (!cookies.hasAnyAuthCookie) {
		return { status: "unauthenticated", session: null };
	}

	if (!cookies.accessToken) {
		return cookies.refreshToken
			? { status: "needs_refresh", session: null }
			: { status: "unauthenticated", session: null };
	}

	const normalizedBase = apiBaseUrl.trim().replace(/\/+$/, "");
	if (!normalizedBase) {
		return { status: "unauthenticated", session: null };
	}

	try {
		const response = await fetchImpl(`${normalizedBase}/api/v1/auth/me`, {
			method: "GET",
			headers: {
				Accept: "application/json",
				...(cookies.cookieHeader ? { Cookie: cookies.cookieHeader } : {}),
			},
			cache: "no-store",
		});

		let payload: unknown = null;
		try {
			const text = await response.text();
			payload = text.length > 0 ? JSON.parse(text) : null;
		} catch {
			payload = null;
		}

		if (
			response.ok &&
			payload &&
			typeof payload === "object" &&
			"success" in payload &&
			(payload as { success?: boolean }).success === true
		) {
			const data = (payload as { data?: BackendMeData }).data;
			if (data?.user?.id) {
				return {
					status: "authenticated",
					session: createSessionFromBackendUser(data.user),
				};
			}
		}

		const errorCode =
			payload &&
			typeof payload === "object" &&
			"error" in payload &&
			typeof (payload as { error?: { code?: unknown } }).error?.code ===
				"string"
				? ((payload as { error: { code: string } }).error.code as string)
				: null;

		if (
			response.status === 401 &&
			cookies.refreshToken &&
			(!errorCode || REFRESHABLE_ME_ERROR_CODES.has(errorCode))
		) {
			return { status: "needs_refresh", session: null };
		}

		return { status: "unauthenticated", session: null };
	} catch {
		return cookies.refreshToken
			? { status: "needs_refresh", session: null }
			: { status: "unauthenticated", session: null };
	}
}

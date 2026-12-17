import { cookies } from "next/headers";
import {
	ACCESS_TOKEN_COOKIE_NAME,
	type AuthCookieSnapshot,
	buildAuthCookieHeader,
	hasOptimisticAuthCookie,
	normalizeCookieValue,
	REFRESH_TOKEN_COOKIE_NAME,
} from "@/server/auth-core";

export {
	ACCESS_TOKEN_COOKIE_NAME,
	type AuthCookieSnapshot,
	buildAuthCookieHeader,
	hasOptimisticAuthCookie,
	REFRESH_TOKEN_COOKIE_NAME,
};

/**
 * Reads the backend-issued HttpOnly auth cookies (`accessToken`, `refreshToken`)
 * on the server inside a request/Suspense boundary.
 */
export async function getAuthCookies(): Promise<AuthCookieSnapshot> {
	const cookieStore = await cookies();
	const accessToken = normalizeCookieValue(
		cookieStore.get(ACCESS_TOKEN_COOKIE_NAME)?.value,
	);
	const refreshToken = normalizeCookieValue(
		cookieStore.get(REFRESH_TOKEN_COOKIE_NAME)?.value,
	);

	return {
		accessToken,
		refreshToken,
		hasAnyAuthCookie: Boolean(accessToken || refreshToken),
		cookieHeader: buildAuthCookieHeader({ accessToken, refreshToken }),
	};
}

export async function getAccessTokenCookie(): Promise<string | null> {
	const { accessToken } = await getAuthCookies();
	return accessToken;
}

export async function getRefreshTokenCookie(): Promise<string | null> {
	const { refreshToken } = await getAuthCookies();
	return refreshToken;
}

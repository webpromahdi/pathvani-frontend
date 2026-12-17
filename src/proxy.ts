import { type NextRequest, NextResponse } from "next/server";
import { env, isAuthMockMode } from "@/config/env";
import {
	buildLoginRedirectPath,
	isDevPath,
	isProtectedPath,
	ROUTES,
} from "@/config/routes";
import { hasOptimisticAuthCookie } from "@/server/auth-core";

/**
 * Next.js 16 Request Proxy (`src/proxy.ts`).
 *
 * Responsibilities (fast, synchronous, zero external API calls):
 * 1. Block `/dev/*` routes whenever dev tools are disabled.
 * 2. In HTTP auth mode, optimistically redirect unauthenticated requests to
 *    protected routes to `/login` with a validated relative `redirect` param
 *    when neither `accessToken` nor `refreshToken` HttpOnly cookie is present.
 *
 * Authoritative session verification, RBAC, and `mustChangePassword` enforcement
 * happen in `src/server/dal.ts` and backend route middleware.
 */
export function proxy(request: NextRequest) {
	const { pathname, search } = request.nextUrl;

	if (isDevPath(pathname) && !env.enableDevTools) {
		return NextResponse.redirect(new URL(ROUTES.home, request.url));
	}

	if (
		!isAuthMockMode &&
		isProtectedPath(pathname) &&
		!hasOptimisticAuthCookie(request.cookies)
	) {
		const destination = search ? `${pathname}${search}` : pathname;
		const loginPath = buildLoginRedirectPath(destination);
		return NextResponse.redirect(new URL(loginPath, request.url));
	}

	return NextResponse.next();
}

export const config = {
	matcher: [
		/*
		 * Run Proxy on page navigations while excluding API routes, Next.js static/image
		 * internals, metadata files, and public static assets.
		 */
		"/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?)$).*)",
	],
};

import { type NextRequest, NextResponse } from "next/server";
import { env, isMockMode } from "@/config/env";
import { ROUTES } from "@/config/routes";
import { SESSION_COOKIE_NAME } from "@/server/session";

const PROTECTED_PREFIXES = [
	"/learner",
	"/mentor",
	"/admin",
	"/recruiter",
	"/workspace",
	"/change-password",
] as const;

function isProtectedPath(pathname: string): boolean {
	return PROTECTED_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
	);
}

/**
 * Next.js 16 Request Proxy.
 * - Blocks `/dev/*` when dev tools are disabled.
 * - In `http` mode, performs fast optimistic session-cookie checks before protected routes render.
 *   (Full session and role verification still lives in the server Data Access Layer.)
 */
export function proxy(request: NextRequest) {
	const { pathname, search } = request.nextUrl;

	if (
		(pathname === "/dev" || pathname.startsWith("/dev/")) &&
		!env.enableDevTools
	) {
		return NextResponse.redirect(new URL(ROUTES.home, request.url));
	}

	if (!isMockMode && isProtectedPath(pathname)) {
		const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
		if (!sessionCookie) {
			const loginUrl = new URL(ROUTES.login, request.url);
			const destination = search ? `${pathname}${search}` : pathname;
			loginUrl.searchParams.set("redirect", destination);
			return NextResponse.redirect(loginUrl);
		}
	}

	return NextResponse.next();
}

export const config = {
	matcher: [
		"/dev/:path*",
		"/learner/:path*",
		"/mentor/:path*",
		"/admin/:path*",
		"/recruiter/:path*",
		"/workspace/:path*",
		"/change-password",
	],
};

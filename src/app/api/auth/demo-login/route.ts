import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerApiBaseUrl } from "@/config/env";
import {
	isDemoAccountsFeatureEnabled,
	resolveDemoAccountCredentials,
} from "@/server/demo-accounts";

const demoLoginRequestSchema = z.object({
	email: z.string().trim().toLowerCase().email(),
});

/**
 * Local development-only Route Handler that authenticates a configured
 * backend-seeded demo account using its server-only `DEMO_*_PASSWORD` env var
 * against the real backend `POST /api/v1/auth/login` endpoint and forwards the
 * backend's `HttpOnly` auth cookies (`accessToken`, `refreshToken`) to the browser.
 *
 * Strictly disabled in production (`NODE_ENV === "production"`).
 */
export async function POST(request: Request) {
	if (!isDemoAccountsFeatureEnabled()) {
		return NextResponse.json(
			{
				success: false,
				message: "Demo accounts are disabled.",
				error: { code: "DEMO_ACCOUNTS_DISABLED" },
			},
			{ status: 404 },
		);
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{
				success: false,
				message: "Invalid request body.",
				error: { code: "INVALID_JSON" },
			},
			{ status: 400 },
		);
	}

	const parsed = demoLoginRequestSchema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json(
			{
				success: false,
				message: "Please select a valid demo account.",
				error: { code: "VALIDATION_ERROR" },
			},
			{ status: 422 },
		);
	}

	const credentials = resolveDemoAccountCredentials(parsed.data.email);
	if (!credentials) {
		return NextResponse.json(
			{
				success: false,
				message:
					"This demo account is not configured in the local server environment.",
				error: { code: "DEMO_ACCOUNT_NOT_CONFIGURED" },
			},
			{ status: 400 },
		);
	}

	const backendBase = getServerApiBaseUrl();
	if (!backendBase) {
		return NextResponse.json(
			{
				success: false,
				message: "Backend API URL is not configured.",
				error: { code: "API_URL_NOT_CONFIGURED" },
			},
			{ status: 500 },
		);
	}

	let backendResponse: Response;
	try {
		backendResponse = await fetch(`${backendBase}/api/v1/auth/login`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json",
			},
			body: JSON.stringify({
				email: credentials.email,
				password: credentials.password,
			}),
			cache: "no-store",
		});
	} catch {
		return NextResponse.json(
			{
				success: false,
				message: "Unable to reach the authentication server.",
				error: { code: "BACKEND_UNREACHABLE" },
			},
			{ status: 502 },
		);
	}

	let payload: unknown = null;
	try {
		payload = await backendResponse.json();
	} catch {
		payload = null;
	}

	// Strip raw accessToken from JSON payload; HttpOnly cookies carry the session.
	let responseBody = payload;
	if (backendResponse.ok && payload && typeof payload === "object") {
		const envelope = payload as {
			success?: boolean;
			message?: unknown;
			data?: { user?: unknown };
		};
		if (envelope.success === true && envelope.data && "user" in envelope.data) {
			responseBody = {
				success: true,
				message:
					typeof envelope.message === "string"
						? envelope.message
						: "Logged in successfully.",
				data: {
					user: envelope.data.user,
				},
			};
		}
	}

	const response = NextResponse.json(
		responseBody ?? {
			success: false,
			message: "Authentication failed.",
			error: { code: "DEMO_LOGIN_FAILED" },
		},
		{ status: backendResponse.status },
	);

	// Forward backend HttpOnly Set-Cookie headers (`accessToken`, `refreshToken`).
	const setCookies =
		typeof backendResponse.headers.getSetCookie === "function"
			? backendResponse.headers.getSetCookie()
			: [];
	for (const cookie of setCookies) {
		response.headers.append("Set-Cookie", cookie);
	}

	return response;
}

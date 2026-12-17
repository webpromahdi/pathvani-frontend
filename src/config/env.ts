export type ApiMode = "mock" | "http";

export function resolveApiMode(raw: string | undefined): ApiMode {
	return raw === "http" ? "http" : "mock";
}

export function resolveAuthApiMode(
	rawAuthMode: string | undefined,
	fallbackApiMode: ApiMode,
): ApiMode {
	if (rawAuthMode === "http") return "http";
	if (rawAuthMode === "mock") return "mock";
	return fallbackApiMode;
}

function normalizeBaseUrl(raw: string | undefined): string {
	return (raw ?? "").trim().replace(/\/+$/, "");
}

const apiMode = resolveApiMode(process.env.NEXT_PUBLIC_API_MODE);
const authApiMode = resolveAuthApiMode(
	process.env.NEXT_PUBLIC_AUTH_API_MODE,
	apiMode,
);
const apiBaseUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL);

/**
 * Runtime environment configuration shared safely across client and server code.
 * - `apiMode` defaults to `"mock"` for unfinished domain modules.
 * - `authApiMode` can be switched to `"http"` independently so Phase 01 real
 *   authentication runs against the Express backend while unfinished modules stay mock-backed.
 */
export const env = {
	apiMode,
	authApiMode,
	apiBaseUrl,
	enableDevTools:
		process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS !== undefined
			? process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === "true"
			: process.env.NODE_ENV !== "production" || apiMode !== "http",
} as const;

export const isMockMode = env.apiMode === "mock";
export const isAuthMockMode = env.authApiMode === "mock";
export const isHttpAuthMode = env.authApiMode === "http";

/**
 * Server-side backend origin resolution. Allows private/container network overrides
 * via `API_INTERNAL_URL` while falling back to `NEXT_PUBLIC_API_URL`.
 */
export function getServerApiBaseUrl(): string {
	return (
		normalizeBaseUrl(process.env.API_INTERNAL_URL) ||
		normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL)
	);
}

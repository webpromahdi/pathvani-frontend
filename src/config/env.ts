export type ApiMode = "mock" | "http";

export function resolveApiMode(raw: string | undefined): ApiMode {
	return raw === "mock" ? "mock" : "http";
}

function normalizeBaseUrl(raw: string | undefined): string {
	return (raw ?? "").trim().replace(/\/+$/, "");
}

const apiMode = resolveApiMode(process.env.NEXT_PUBLIC_API_MODE);
const apiBaseUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL);

/**
 * Runtime environment configuration shared safely across client and server code.
 * - Integrated modules (Auth, Tracks, Pricing, Enrollment, Profile, CV, Diagnostics,
 *   Subscription/Payments, Batches, and Sprint) always use the real backend at `apiBaseUrl`.
 * - `apiMode` defaults to `"http"` and only gates deferred Career Quest & Scoring mock clients.
 */
export const env = {
	apiMode,
	apiBaseUrl,
	enableDevTools:
		process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS !== undefined
			? process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === "true"
			: process.env.NODE_ENV !== "production",
} as const;

export const isMockMode = env.apiMode === "mock";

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

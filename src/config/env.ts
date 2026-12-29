function normalizeBaseUrl(raw: string | undefined): string {
	return (raw ?? "").trim().replace(/\/+$/, "");
}

const apiBaseUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL);

/**
 * Runtime environment configuration shared safely across client and server code.
 * All implemented Pathvani modules (Auth, Tracks, Pricing, Enrollment, Profile, CV,
 * Diagnostics, Subscription/Payments, Batches, Sprint, Career Quest, Skill Map,
 * Readiness, Score Ledger, and Achievements) run against the live backend at `apiBaseUrl`.
 */
export const env = {
	apiBaseUrl,
	enableDevTools:
		process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS !== undefined
			? process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === "true"
			: process.env.NODE_ENV !== "production",
} as const;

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

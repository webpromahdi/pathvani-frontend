export type ApiMode = "mock" | "http";

const rawApiMode = process.env.NEXT_PUBLIC_API_MODE;

/**
 * Runtime environment configuration shared safely across client and server code.
 * Defaults to `mock` mode until the REST backend is connected.
 */
export const env = {
	apiMode: (rawApiMode === "http" ? "http" : "mock") as ApiMode,
	apiBaseUrl: process.env.NEXT_PUBLIC_API_URL ?? "",
	enableDevTools:
		process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS !== undefined
			? process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === "true"
			: process.env.NODE_ENV !== "production" || rawApiMode !== "http",
} as const;

export const isMockMode = env.apiMode === "mock";

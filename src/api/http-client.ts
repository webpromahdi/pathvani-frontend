import type { ApiResponse } from "@/api/contracts/api";
import { ServiceError } from "@/api/errors";
import { env } from "@/config/env";

export interface HttpRequestOptions
	extends Omit<RequestInit, "body" | "headers"> {
	body?: unknown;
	headers?: HeadersInit;
	query?: Record<string, string | number | boolean | null | undefined>;
}

function buildUrl(path: string, query?: HttpRequestOptions["query"]): string {
	const base = env.apiBaseUrl.replace(/\/+$/, "");
	const normalizedPath = path.startsWith("/") ? path : `/${path}`;
	const url = `${base}${normalizedPath}`;

	if (!query) return url;
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(query)) {
		if (value !== undefined && value !== null && value !== "") {
			params.set(key, String(value));
		}
	}
	const qs = params.toString();
	return qs ? `${url}?${qs}` : url;
}

/**
 * Unified REST transport for backend `/api/v1/*` endpoints.
 * Automatically unwraps `ApiResponse<T>` envelopes and throws `ServiceError`
 * on API or HTTP failures so React Query hooks consume `Promise<T>` directly.
 */
export async function httpRequest<T>(
	path: string,
	options: HttpRequestOptions = {},
): Promise<T> {
	const { body, headers, query, ...rest } = options;
	const requestHeaders = new Headers(headers);
	if (body !== undefined && !requestHeaders.has("Content-Type")) {
		requestHeaders.set("Content-Type", "application/json");
	}

	const response = await fetch(buildUrl(path, query), {
		credentials: "include",
		...rest,
		headers: requestHeaders,
		body: body !== undefined ? JSON.stringify(body) : undefined,
	});

	let payload: ApiResponse<T> | null = null;
	try {
		payload = (await response.json()) as ApiResponse<T>;
	} catch {
		payload = null;
	}

	if (payload && typeof payload === "object" && "success" in payload) {
		if (payload.success) return payload.data;
		throw new ServiceError(payload.error.code, payload.message);
	}

	if (!response.ok) {
		throw new ServiceError(
			`HTTP_${response.status}`,
			response.statusText || "Request failed.",
		);
	}

	return payload as T;
}

/**
 * Unwraps a mock or REST `ApiResponse<T>` envelope into `Promise<T>`,
 * throwing `ServiceError` on failure.
 */
export async function unwrapEnvelope<T>(
	request: Promise<ApiResponse<T>>,
): Promise<T> {
	const response = await request;
	if (response.success) return response.data;
	throw new ServiceError(response.error.code, response.message);
}

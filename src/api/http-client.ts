import type {
	ApiFailure,
	ApiResponse,
	PaginatedResult,
	PaginationMeta,
} from "@/api/contracts/api";
import type { RefreshTokenResult } from "@/api/contracts/auth";
import { ServiceError } from "@/api/errors";
import { env } from "@/config/env";

export type { PaginatedResult, PaginationMeta };

export interface HttpRequestOptions
	extends Omit<RequestInit, "body" | "headers"> {
	body?: unknown;
	headers?: HeadersInit;
	query?: Record<string, string | number | boolean | null | undefined>;
	/** Disables automatic 401 token refresh + retry for this request. */
	skipAuthRefresh?: boolean;
	/** Prevents triggering the global session-expired handler when refresh fails. */
	suppressSessionExpiredHandler?: boolean;
	/** Optional explicit base URL override (used primarily for tests). */
	baseUrl?: string;
}

export interface HttpResponseEnvelope<T> {
	data: T;
	message: string;
	meta?: PaginationMeta;
}

type FetchFn = typeof fetch;
type SessionExpiredHandler = (error: ServiceError) => void;

const REFRESH_ENDPOINT = "/api/v1/auth/refresh-token";

/**
 * Auth endpoints where 401 indicates invalid credentials, invalid OTP/invite, or
 * a refresh attempt itself — never trigger automatic token refresh on these paths.
 */
const NON_REFRESHABLE_PATHS = new Set([
	"/api/v1/auth/login",
	"/api/v1/auth/register",
	"/api/v1/auth/verify-email",
	"/api/v1/auth/resend-otp",
	"/api/v1/auth/refresh-token",
	"/api/v1/auth/forgot-password",
	"/api/v1/auth/reset-password",
	"/api/v1/auth/accept-invite",
]);

/**
 * Only these 401 codes signify a missing/expired/invalid access token that can
 * legitimately be recovered via refresh-token rotation.
 * Deliberately excludes `INVALID_CREDENTIALS` and `INVALID_CURRENT_PASSWORD`.
 */
const REFRESHABLE_AUTH_ERROR_CODES = new Set([
	"TOKEN_EXPIRED",
	"UNAUTHENTICATED",
	"INVALID_TOKEN",
]);

const TERMINAL_SESSION_ERROR_CODES = new Set([
	"REFRESH_TOKEN_MISSING",
	"REFRESH_TOKEN_EXPIRED",
	"INVALID_REFRESH_TOKEN",
	"SESSION_REVOKED",
	"REFRESH_TOKEN_REUSE_DETECTED",
	"ACCOUNT_SUSPENDED",
	"ACCOUNT_DELETED",
	"ACCOUNT_INVITE_PENDING",
]);

let customFetchImpl: FetchFn | null = null;
let activeRefreshPromise: Promise<RefreshTokenResult> | null = null;
const sessionExpiredHandlers = new Set<SessionExpiredHandler>();

function getFetchImpl(): FetchFn {
	return customFetchImpl ?? fetch;
}

/** Test-only helper for injecting a deterministic mock `fetch` implementation. */
export function setHttpClientFetchForTests(fetchImpl: FetchFn | null): void {
	customFetchImpl = fetchImpl;
	activeRefreshPromise = null;
}

/** Registers a listener invoked whenever centralized token refresh terminates unrecoverably. */
export function registerSessionExpiredHandler(
	handler: SessionExpiredHandler,
): () => void {
	sessionExpiredHandlers.add(handler);
	return () => {
		sessionExpiredHandlers.delete(handler);
	};
}

function notifySessionExpired(error: ServiceError): void {
	for (const handler of sessionExpiredHandlers) {
		handler(error);
	}
}

function normalizePath(path: string): string {
	return path.startsWith("/") ? path : `/${path}`;
}

export function buildApiUrl(
	path: string,
	query?: HttpRequestOptions["query"],
	baseUrlOverride?: string,
): string {
	const base = (baseUrlOverride ?? env.apiBaseUrl).replace(/\/+$/, "");
	const normalizedPath = normalizePath(path);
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

function createServiceErrorFromFailure(
	failure: ApiFailure,
	status?: number,
): ServiceError {
	return new ServiceError(
		failure.error?.code || (status ? `HTTP_${status}` : "API_ERROR"),
		failure.message || "Request failed.",
		{
			status,
			fieldErrors: failure.error?.details,
		},
	);
}

async function executeRawFetch<T>(
	path: string,
	options: HttpRequestOptions = {},
): Promise<HttpResponseEnvelope<T>> {
	const {
		body,
		headers,
		query,
		skipAuthRefresh: _skipAuthRefresh,
		suppressSessionExpiredHandler: _suppress,
		baseUrl,
		...rest
	} = options;
	void _skipAuthRefresh;
	void _suppress;

	const isFormData =
		typeof FormData !== "undefined" && body instanceof FormData;
	const requestHeaders = new Headers(headers);
	if (!requestHeaders.has("Accept")) {
		requestHeaders.set("Accept", "application/json");
	}
	if (isFormData) {
		// Let fetch attach the multipart boundary automatically.
		requestHeaders.delete("Content-Type");
	} else if (body !== undefined && !requestHeaders.has("Content-Type")) {
		requestHeaders.set("Content-Type", "application/json");
	}

	let response: Response;
	try {
		response = await getFetchImpl()(buildApiUrl(path, query, baseUrl), {
			credentials: "include",
			...rest,
			headers: requestHeaders,
			body:
				body === undefined
					? undefined
					: isFormData
						? body
						: JSON.stringify(body),
		});
	} catch {
		throw new ServiceError(
			"NETWORK_ERROR",
			"Unable to reach the server. Check your connection and try again.",
		);
	}

	let payload: unknown = null;
	try {
		const text = await response.text();
		payload = text.length > 0 ? JSON.parse(text) : null;
	} catch {
		payload = null;
	}

	if (payload && typeof payload === "object" && "success" in payload) {
		const envelope = payload as {
			success: boolean;
			message?: string;
			data?: T;
			meta?: { page: number; limit: number; total: number };
			error?: ApiFailure["error"];
		};
		if (envelope.success) {
			return {
				data: envelope.data as T,
				message: envelope.message ?? "",
				meta: envelope.meta,
			};
		}
		throw createServiceErrorFromFailure(
			envelope as ApiFailure,
			response.status,
		);
	}

	if (!response.ok) {
		throw new ServiceError(
			`HTTP_${response.status}`,
			response.statusText || "Request failed.",
			{ status: response.status },
		);
	}

	return {
		data: payload as T,
		message: "",
	};
}

/**
 * Single-flight refresh token rotation.
 * Concurrent callers share the exact same in-flight `POST /api/v1/auth/refresh-token`
 * request so an already-rotated refresh token is never replayed (avoiding OWASP
 * refresh-token reuse detection and family revocation on the backend).
 */
export function refreshAuthSession(options?: {
	suppressSessionExpiredHandler?: boolean;
	baseUrl?: string;
}): Promise<RefreshTokenResult> {
	if (activeRefreshPromise) {
		return activeRefreshPromise;
	}

	const suppress = options?.suppressSessionExpiredHandler ?? false;

	const promise = executeRawFetch<RefreshTokenResult>(REFRESH_ENDPOINT, {
		method: "POST",
		skipAuthRefresh: true,
		baseUrl: options?.baseUrl,
	})
		.then((envelope) => envelope.data ?? {})
		.catch((error: unknown) => {
			if (
				!suppress &&
				error instanceof ServiceError &&
				(error.status === 401 ||
					error.status === 403 ||
					TERMINAL_SESSION_ERROR_CODES.has(error.code))
			) {
				notifySessionExpired(error);
			}
			throw error;
		})
		.finally(() => {
			activeRefreshPromise = null;
		});

	activeRefreshPromise = promise;
	return promise;
}

function shouldAttemptAuthRefresh(
	path: string,
	options: HttpRequestOptions,
	error: unknown,
): boolean {
	if (options.skipAuthRefresh) return false;
	if (NON_REFRESHABLE_PATHS.has(normalizePath(path))) return false;
	if (!(error instanceof ServiceError)) return false;
	if (error.status !== 401) return false;
	return REFRESHABLE_AUTH_ERROR_CODES.has(error.code);
}

/**
 * Unified REST transport for backend `/api/v1/*` endpoints returning both `data` and `message`.
 * Automatically handles single-flight 401 token refresh + one-time retry, envelope unwrapping,
 * and structured `ServiceError` creation.
 */
export async function httpRequestWithMeta<T>(
	path: string,
	options: HttpRequestOptions = {},
): Promise<HttpResponseEnvelope<T>> {
	try {
		return await executeRawFetch<T>(path, options);
	} catch (error) {
		if (!shouldAttemptAuthRefresh(path, options, error)) {
			throw error;
		}

		await refreshAuthSession({
			suppressSessionExpiredHandler: options.suppressSessionExpiredHandler,
			baseUrl: options.baseUrl,
		});

		return executeRawFetch<T>(path, {
			...options,
			skipAuthRefresh: true,
		});
	}
}

/**
 * Unified REST transport for backend `/api/v1/*` endpoints.
 * Automatically unwraps `ApiResponse<T>` envelopes and throws `ServiceError`
 * on API or HTTP failures so TanStack Query hooks consume `Promise<T>` directly.
 */
export async function httpRequest<T>(
	path: string,
	options: HttpRequestOptions = {},
): Promise<T> {
	const envelope = await httpRequestWithMeta<T>(path, options);
	return envelope.data;
}

/**
 * Unified REST transport for paginated backend `/api/v1/*` list endpoints
 * returning `{ success, message, data: T[], meta: { page, limit, total } }`.
 */
export async function httpRequestPaginated<T>(
	path: string,
	options: HttpRequestOptions = {},
): Promise<PaginatedResult<T>> {
	const envelope = await httpRequestWithMeta<T[]>(path, options);
	const items = Array.isArray(envelope.data) ? envelope.data : [];
	const meta: PaginationMeta = envelope.meta ?? {
		page: 1,
		limit: items.length > 0 ? items.length : 20,
		total: items.length,
	};
	return { items, meta };
}

/**
 * Unwraps a mock or REST `ApiResponse<T>` envelope into `Promise<T>`,
 * throwing `ServiceError` (including structured error details) on failure.
 */
export async function unwrapEnvelope<T>(
	request: Promise<ApiResponse<T>>,
): Promise<T> {
	const response = await request;
	if (response.success) return response.data;
	throw createServiceErrorFromFailure(response);
}

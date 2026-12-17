import type { ApiErrorDetail } from "@/api/contracts/api";

export interface ServiceErrorOptions {
	details?: Record<string, string>;
	fieldErrors?: ApiErrorDetail[];
	status?: number;
}

/**
 * Converts backend `error.details` (`[{ path, message }]` or `[{ field, message }]`)
 * into a flat field-keyed map while keeping the first error per path.
 */
export function normalizeErrorDetails(
	details: ApiErrorDetail[] | Record<string, string> | undefined,
): {
	detailsMap?: Record<string, string>;
	fieldErrors?: ApiErrorDetail[];
} {
	if (!details) return {};

	if (Array.isArray(details)) {
		if (details.length === 0) return {};
		const map: Record<string, string> = {};
		const normalizedList: ApiErrorDetail[] = [];

		for (const item of details) {
			if (!item || typeof item.message !== "string") continue;
			const key = (item.path ?? item.field ?? "request").trim() || "request";
			if (!(key in map)) {
				map[key] = item.message;
			}
			normalizedList.push({
				path: item.path ?? item.field,
				field: item.field ?? item.path,
				message: item.message,
			});
		}

		return {
			detailsMap: Object.keys(map).length > 0 ? map : undefined,
			fieldErrors: normalizedList.length > 0 ? normalizedList : undefined,
		};
	}

	const entries = Object.entries(details).filter(
		([, value]) => typeof value === "string" && value.length > 0,
	);
	if (entries.length === 0) return {};

	const map = Object.fromEntries(entries);
	const fieldErrors: ApiErrorDetail[] = entries.map(([path, message]) => ({
		path,
		field: path,
		message,
	}));

	return { detailsMap: map, fieldErrors };
}

export class ServiceError<TCode extends string = string> extends Error {
	readonly code: TCode;
	readonly status?: number;
	readonly details?: Record<string, string>;
	readonly fieldErrors?: ApiErrorDetail[];

	constructor(
		code: TCode,
		message: string,
		detailsOrOptions?:
			| Record<string, string>
			| ApiErrorDetail[]
			| ServiceErrorOptions,
	) {
		super(message);
		this.name = "ServiceError";
		this.code = code;

		if (
			detailsOrOptions &&
			!Array.isArray(detailsOrOptions) &&
			("status" in detailsOrOptions ||
				"fieldErrors" in detailsOrOptions ||
				("details" in detailsOrOptions &&
					typeof detailsOrOptions.details !== "string"))
		) {
			const opts = detailsOrOptions as ServiceErrorOptions;
			this.status = opts.status;
			const normalized = normalizeErrorDetails(
				opts.fieldErrors ?? opts.details,
			);
			this.details = opts.details ?? normalized.detailsMap;
			this.fieldErrors = opts.fieldErrors ?? normalized.fieldErrors;
		} else {
			const normalized = normalizeErrorDetails(
				detailsOrOptions as
					| Record<string, string>
					| ApiErrorDetail[]
					| undefined,
			);
			this.details = normalized.detailsMap;
			this.fieldErrors = normalized.fieldErrors;
		}
	}
}

export function isServiceError(error: unknown): error is ServiceError {
	return error instanceof ServiceError;
}

export function getErrorMessage(error: unknown): string {
	if (isServiceError(error)) return error.message;
	return "Something went wrong. Please try again.";
}

export function getErrorCode(error: unknown): string | null {
	return isServiceError(error) ? error.code : null;
}

export function getErrorStatus(error: unknown): number | null {
	return isServiceError(error) && typeof error.status === "number"
		? error.status
		: null;
}

export function getFieldErrors(error: unknown): Record<string, string> {
	if (!isServiceError(error) || !error.details) return {};
	return error.details;
}

import type { ApiResponse } from "@/api/contracts/api";
import { isServiceError, ServiceError } from "@/api/errors";

const DEFAULT_LATENCY_MS = 700;

/** Simulates a network round trip for mock handlers returning `T` directly. */
export async function mockRequest<T>(
	handler: () => T,
	latency = DEFAULT_LATENCY_MS,
): Promise<T> {
	await new Promise((resolve) => setTimeout(resolve, latency));
	return handler();
}

/** Simulates a REST-enveloped response for mock handlers matching `/api/v1/*`. */
export async function mockApi<T>(
	handler: () => T,
	message: string,
	latency = 450,
): Promise<ApiResponse<T>> {
	await new Promise((resolve) => setTimeout(resolve, latency));
	try {
		return { success: true, message, data: handler() };
	} catch (error) {
		if (isServiceError(error)) {
			return {
				success: false,
				message: error.message,
				error: { code: error.code },
			};
		}
		throw error;
	}
}

export async function unwrap<T>(request: Promise<ApiResponse<T>>): Promise<T> {
	const response = await request;
	if (response.success) return response.data;
	throw new ServiceError(response.error.code, response.message);
}

export function apiFail(code: string, message: string): never {
	throw new ServiceError(code, message);
}

export function clone<T>(value: T): T {
	return structuredClone(value);
}

export { isServiceError, ServiceError };

import { isServiceError, ServiceError } from "@/services/mock-client";
import type { ApiResponse } from "@/types/api";

/*
 * Envelope helpers. Mock services resolve REST-shaped envelopes; `unwrap` is the
 * single client-side adapter that converts failures into thrown ServiceErrors.
 * Replace `mockApi` callers with fetch-based clients without touching the UI.
 */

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

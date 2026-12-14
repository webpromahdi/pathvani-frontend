import { isServiceError } from "@/services/mock-client";

export function getErrorMessage(error: unknown) {
	if (isServiceError(error)) return error.message;
	return "Something went wrong. Please try again.";
}

export function getErrorCode(error: unknown) {
	return isServiceError(error) ? error.code : null;
}

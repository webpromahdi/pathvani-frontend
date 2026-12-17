/**
 * Extracts the first human-readable error message from TanStack Form's
 * `field.state.meta.errors` array (which may contain Standard Schema / Zod
 * issue objects `{ message: string }` or plain strings).
 */
export function getFirstValidationError(
	errors: readonly unknown[],
): string | undefined {
	for (const error of errors) {
		if (!error) continue;
		if (typeof error === "string" && error.trim().length > 0) {
			return error;
		}
		if (
			typeof error === "object" &&
			"message" in error &&
			typeof (error as { message?: unknown }).message === "string" &&
			(error as { message: string }).message.trim().length > 0
		) {
			return (error as { message: string }).message;
		}
	}
	return undefined;
}

/**
 * Resolves the active display error for a TanStack Form field, combining
 * client-side Zod validation errors (shown after interaction or submission)
 * with server-returned field validation errors (`ServiceError.details`).
 */
export function getFieldDisplayError(
	meta: {
		isTouched: boolean;
		isValid: boolean;
		errors: readonly unknown[];
	},
	submissionAttempts: number,
	serverError?: string,
): string | undefined {
	const showClientError =
		(meta.isTouched || submissionAttempts > 0) && !meta.isValid;
	if (showClientError) {
		const clientError = getFirstValidationError(meta.errors);
		if (clientError) return clientError;
	}
	return serverError;
}

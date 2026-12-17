export class ServiceError<TCode extends string = string> extends Error {
	readonly code: TCode;
	readonly details?: Record<string, string>;

	constructor(code: TCode, message: string, details?: Record<string, string>) {
		super(message);
		this.name = "ServiceError";
		this.code = code;
		this.details = details;
	}
}

export function isServiceError(error: unknown): error is ServiceError {
	return error instanceof ServiceError;
}

export function getErrorMessage(error: unknown) {
	if (isServiceError(error)) return error.message;
	return "Something went wrong. Please try again.";
}

export function getErrorCode(error: unknown) {
	return isServiceError(error) ? error.code : null;
}

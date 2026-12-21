export interface PaginationMeta {
	page: number;
	limit: number;
	total: number;
}

export interface PaginatedResult<T> {
	items: T[];
	meta: PaginationMeta;
}

/** Response envelopes mirroring the Pathvani REST contract (`sendResponse` + `errorHandler`). */
export interface ApiSuccess<T> {
	success: true;
	message: string;
	data: T;
	meta?: PaginationMeta;
}

export interface ApiErrorDetail {
	path?: string;
	field?: string;
	message: string;
}

export interface ApiErrorBody {
	code: string;
	details?: ApiErrorDetail[];
}

export interface ApiFailure {
	success: false;
	message: string;
	error: ApiErrorBody;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

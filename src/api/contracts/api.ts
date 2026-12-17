/** Response envelopes mirroring the Pathvani REST contract. */
export interface ApiSuccess<T> {
	success: true;
	message: string;
	data: T;
	meta?: { page: number; limit: number; total: number };
}

export interface ApiErrorBody {
	code: string;
	details?: { field?: string; message: string }[];
}

export interface ApiFailure {
	success: false;
	message: string;
	error: ApiErrorBody;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

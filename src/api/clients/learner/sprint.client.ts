import type { PaginatedResult } from "@/api/contracts/api";
import {
	type BackendSprintGenerationWrapper,
	type BackendSprintPreferencesWrapper,
	buildDeclareSelfPausePayload,
	buildGenerateSprintPayload,
	buildLogPreparationActivityPayload,
	buildRequestExtendedPausePayload,
	buildResumePreparationPayload,
	buildSprintPreferencesPayload,
	buildUpdateSprintSchedulePayload,
	type CancelSelfPauseResult,
	type DeclareSelfPauseInput,
	type DeclareSelfPauseResult,
	type ExtendedPauseRequestView,
	type GenerateSprintInput,
	type GetSprintDaysQuery,
	mapBackendCancelSelfPauseResult,
	mapBackendDeclareSelfPauseResult,
	mapBackendLogActivityResult,
	mapBackendPauseQuotaSummary,
	mapBackendResumePreparationResult,
	mapBackendSprintDayView,
	mapBackendSprintPreferences,
	mapBackendSprintWeekResponse,
	mapBackendSubmitExtendedPauseResult,
	mapBackendUpdateSprintScheduleResult,
	type PauseSummaryPayload,
	type RecordPreparationActivityInput,
	type RecordPreparationActivityResult,
	type RequestExtendedPauseInput,
	type ResumePreparationResult,
	type SprintGenerationDto,
	type SprintPreferencesDto,
	type SprintRangeResponse,
	type SprintWeekResponse,
	type SubmitExtendedPauseResult,
	type UpdateSprintPreferencesInput,
	type UpdateSprintScheduleInput,
	type UpdateSprintScheduleResult,
} from "@/api/contracts/learner/sprint";
import { httpRequest, httpRequestPaginated } from "@/api/http-client";

export type { PauseSummaryPayload };

export interface SprintRequestOptions {
	baseUrl?: string;
}

function sprintPath(enrollmentId: string, suffix: string): string {
	return `/api/v1/sprints/enrollments/${encodeURIComponent(enrollmentId)}/${suffix}`;
}

export const sprintClient = {
	/* --------------------- Group 22: Sprint Setup Preferences ---------------- */
	getPreferences: async (
		enrollmentId: string,
		options?: SprintRequestOptions,
	): Promise<SprintPreferencesDto> => {
		const data = await httpRequest<BackendSprintPreferencesWrapper>(
			sprintPath(enrollmentId, "preferences"),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return mapBackendSprintPreferences(data.preferences);
	},

	upsertPreferences: async (
		enrollmentId: string,
		input: UpdateSprintPreferencesInput,
		options?: SprintRequestOptions,
	): Promise<SprintPreferencesDto> => {
		const data = await httpRequest<BackendSprintPreferencesWrapper>(
			sprintPath(enrollmentId, "preferences"),
			{
				method: "PUT",
				body: buildSprintPreferencesPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendSprintPreferences(data.preferences);
	},

	/* ----------------- Group 23: Generation & Lifecycle Recovery ------------- */
	generateWeeklySprint: async (
		enrollmentId: string,
		input: GenerateSprintInput = {},
		options?: SprintRequestOptions,
	): Promise<SprintWeekResponse> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, "generate"),
			{
				method: "POST",
				body: buildGenerateSprintPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendSprintWeekResponse(data);
	},

	getLatestGeneration: async (
		enrollmentId: string,
		options?: SprintRequestOptions,
	): Promise<SprintGenerationDto | null> => {
		const data = await httpRequest<BackendSprintGenerationWrapper>(
			sprintPath(enrollmentId, "generations/latest"),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return data.generation ?? null;
	},

	getGenerationById: async (
		enrollmentId: string,
		generationId: string,
		options?: SprintRequestOptions,
	): Promise<SprintGenerationDto | null> => {
		const data = await httpRequest<BackendSprintGenerationWrapper>(
			sprintPath(
				enrollmentId,
				`generations/${encodeURIComponent(generationId)}`,
			),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return data.generation ?? null;
	},

	/* ---------------- Groups 24, 25 & 29: Weeks, Days & Activity ------------- */
	getCurrentWeekSprint: async (
		enrollmentId: string,
		options?: SprintRequestOptions,
	): Promise<SprintWeekResponse> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, "current"),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return mapBackendSprintWeekResponse(data);
	},

	getSprintWeek: async (
		enrollmentId: string,
		weekNumber: number,
		options?: SprintRequestOptions,
	): Promise<SprintWeekResponse> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, `weeks/${weekNumber}`),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return mapBackendSprintWeekResponse(data);
	},

	getSprintDays: async (
		enrollmentId: string,
		query: GetSprintDaysQuery = {},
		options?: SprintRequestOptions,
	): Promise<SprintWeekResponse | SprintRangeResponse> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, "days"),
			{
				method: "GET",
				query: {
					startDate: query.startDate,
					endDate: query.endDate,
					weekStartDate: query.weekStartDate,
					weekNumber: query.weekNumber,
				},
				baseUrl: options?.baseUrl,
			},
		);
		if (data && typeof data === "object" && "range" in data) {
			return {
				...(data as unknown as SprintRangeResponse),
				days: Array.isArray(data.days)
					? data.days.map((d) =>
							mapBackendSprintDayView(d as Record<string, unknown>),
						)
					: [],
			};
		}
		return mapBackendSprintWeekResponse(data);
	},

	recordPreparationActivity: async (
		enrollmentId: string,
		input: RecordPreparationActivityInput,
		options?: SprintRequestOptions,
	): Promise<RecordPreparationActivityResult> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, "activity"),
			{
				method: "POST",
				body: buildLogPreparationActivityPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendLogActivityResult(data);
	},

	/* -------------------- Group 26: Schedule Rebalancing --------------------- */
	updateSprintSchedule: async (
		enrollmentId: string,
		input: UpdateSprintScheduleInput,
		options?: SprintRequestOptions,
	): Promise<UpdateSprintScheduleResult> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, "schedule"),
			{
				method: "PATCH",
				body: buildUpdateSprintSchedulePayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendUpdateSprintScheduleResult(data);
	},

	/* ---------------- Groups 27 & 28: Pauses & Early Resumption -------------- */
	getPauseSummary: async (
		enrollmentId: string,
		options?: SprintRequestOptions,
	): Promise<PauseSummaryPayload> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, "pauses/summary"),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return mapBackendPauseQuotaSummary(data);
	},

	declareSelfPause: async (
		enrollmentId: string,
		input: DeclareSelfPauseInput,
		options?: SprintRequestOptions,
	): Promise<DeclareSelfPauseResult> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, "pauses"),
			{
				method: "POST",
				body: buildDeclareSelfPausePayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendDeclareSelfPauseResult(data);
	},

	cancelSelfPause: async (
		enrollmentId: string,
		calendarDate: string,
		options?: SprintRequestOptions,
	): Promise<CancelSelfPauseResult> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, `pauses/${encodeURIComponent(calendarDate)}`),
			{ method: "DELETE", baseUrl: options?.baseUrl },
		);
		return mapBackendCancelSelfPauseResult(data);
	},

	submitExtendedPauseRequest: async (
		enrollmentId: string,
		input: RequestExtendedPauseInput,
		options?: SprintRequestOptions,
	): Promise<SubmitExtendedPauseResult> => {
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, "extended-pauses"),
			{
				method: "POST",
				body: buildRequestExtendedPausePayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendSubmitExtendedPauseResult(data);
	},

	listExtendedPauseRequests: async (
		enrollmentId: string,
		query?: { page?: number; limit?: number; status?: string },
		options?: SprintRequestOptions,
	): Promise<PaginatedResult<ExtendedPauseRequestView>> =>
		httpRequestPaginated<ExtendedPauseRequestView>(
			sprintPath(enrollmentId, "extended-pauses"),
			{
				method: "GET",
				query: {
					page: query?.page,
					limit: query?.limit,
					status: query?.status,
				},
				baseUrl: options?.baseUrl,
			},
		),

	resumePreparation: async (
		enrollmentId: string,
		pauseId?: string,
		note?: string,
		options?: SprintRequestOptions,
	): Promise<ResumePreparationResult> => {
		const suffix = pauseId?.trim()
			? `pauses/${encodeURIComponent(pauseId.trim())}/resume`
			: "pauses/resume";
		const data = await httpRequest<Record<string, unknown>>(
			sprintPath(enrollmentId, suffix),
			{
				method: "POST",
				body: buildResumePreparationPayload(note),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendResumePreparationResult(data);
	},
};

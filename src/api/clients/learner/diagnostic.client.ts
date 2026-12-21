import {
	type BackendDiagnosticPrioritiesResponse,
	type BackendDiagnosticSessionResponse,
	type BackendDiagnosticSkillMapResponse,
	type BackendMappedDiagnosticReport,
	type BackendSaveDiagnosticDraftResponse,
	type BackendStartDiagnosticResponse,
	buildSaveDiagnosticDraftPayload,
	buildSubmitDiagnosticPayload,
	type DiagnosticAnalysisStatusView,
	type DiagnosticAttempt,
	type DiagnosticPrioritiesView,
	type DiagnosticRetryAnalysisResult,
	type DiagnosticReviewSummary,
	type DiagnosticSession,
	type DiagnosticSkillMapView,
	type DiagnosticStatusDetails,
	type DiagnosticSubmissionResult,
	mapBackendDiagnosticPriorities,
	mapBackendDiagnosticReport,
	mapBackendDiagnosticSession,
	mapBackendDiagnosticSkillMap,
	mapBackendSaveDraftResult,
	mapBackendStartDiagnostic,
	type SaveDiagnosticDraftInput,
	type SkillGapReport,
	type StartDiagnosticAttemptResult,
	type SubmitDiagnosticInput,
} from "@/api/contracts/learner/diagnostic";
import type {
	DeleteDiagnosticCvResult,
	GetDiagnosticCvResult,
	UploadDiagnosticCvResult,
} from "@/api/contracts/learner/enrollment";
import { httpRequest } from "@/api/http-client";

export type { DiagnosticSession };

export interface DiagnosticRequestOptions {
	baseUrl?: string;
}

function diagnosePath(enrollmentId: string, suffix: string): string {
	return `/api/v1/diagnose/enrollments/${encodeURIComponent(enrollmentId)}/${suffix}`;
}

export const diagnosticClient = {
	/* ------------------------------ Group 04: CV ----------------------------- */
	uploadCv: async (
		enrollmentId: string,
		file: File | Blob,
		fileName?: string,
		options?: DiagnosticRequestOptions,
	): Promise<UploadDiagnosticCvResult> => {
		const formData = new FormData();
		const resolvedName =
			fileName ??
			(typeof File !== "undefined" && file instanceof File
				? file.name
				: "cv.pdf");
		formData.append("cv", file, resolvedName);
		return httpRequest<UploadDiagnosticCvResult>(
			diagnosePath(enrollmentId, "cv"),
			{
				method: "POST",
				body: formData,
				baseUrl: options?.baseUrl,
			},
		);
	},

	getCv: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions & { includeDownloadUrl?: boolean },
	): Promise<GetDiagnosticCvResult> =>
		httpRequest<GetDiagnosticCvResult>(diagnosePath(enrollmentId, "cv"), {
			method: "GET",
			query: options?.includeDownloadUrl
				? { includeDownloadUrl: "true" }
				: undefined,
			baseUrl: options?.baseUrl,
		}),

	deleteCv: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<DeleteDiagnosticCvResult> =>
		httpRequest<DeleteDiagnosticCvResult>(diagnosePath(enrollmentId, "cv"), {
			method: "DELETE",
			baseUrl: options?.baseUrl,
		}),

	/* ------------------------ Groups 06–10: Skill Test ----------------------- */
	getStatus: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticStatusDetails> =>
		httpRequest<DiagnosticStatusDetails>(diagnosePath(enrollmentId, "status"), {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	getSession: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticSession> => {
		const data = await httpRequest<BackendDiagnosticSessionResponse>(
			diagnosePath(enrollmentId, "session"),
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendDiagnosticSession(data);
	},

	startAttempt: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<StartDiagnosticAttemptResult> => {
		const data = await httpRequest<BackendStartDiagnosticResponse>(
			diagnosePath(enrollmentId, "start"),
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendStartDiagnostic(data);
	},

	saveDraft: async (
		enrollmentId: string,
		input: SaveDiagnosticDraftInput,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticAttempt> => {
		const data = await httpRequest<BackendSaveDiagnosticDraftResponse>(
			diagnosePath(enrollmentId, "draft"),
			{
				method: "PATCH",
				body: buildSaveDiagnosticDraftPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendSaveDraftResult(data, enrollmentId);
	},

	getReview: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticReviewSummary> =>
		httpRequest<DiagnosticReviewSummary>(diagnosePath(enrollmentId, "review"), {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	submit: async (
		enrollmentId: string,
		input: SubmitDiagnosticInput,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticSubmissionResult> =>
		httpRequest<DiagnosticSubmissionResult>(
			diagnosePath(enrollmentId, "submit"),
			{
				method: "POST",
				body: buildSubmitDiagnosticPayload(input),
				baseUrl: options?.baseUrl,
			},
		),

	/* --------------------- Groups 11–14: Analysis & Results ------------------ */
	getAnalysisStatus: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticAnalysisStatusView> =>
		httpRequest<DiagnosticAnalysisStatusView>(
			diagnosePath(enrollmentId, "analysis-status"),
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	retryAnalysis: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticRetryAnalysisResult> =>
		httpRequest<DiagnosticRetryAnalysisResult>(
			diagnosePath(enrollmentId, "retry-analysis"),
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		),

	getReport: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<SkillGapReport> => {
		const data = await httpRequest<BackendMappedDiagnosticReport>(
			diagnosePath(enrollmentId, "report"),
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendDiagnosticReport(data);
	},

	getSkillMap: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticSkillMapView> => {
		const data = await httpRequest<BackendDiagnosticSkillMapResponse>(
			diagnosePath(enrollmentId, "skill-map"),
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendDiagnosticSkillMap(data);
	},

	getPriorities: async (
		enrollmentId: string,
		options?: DiagnosticRequestOptions,
	): Promise<DiagnosticPrioritiesView> => {
		const data = await httpRequest<BackendDiagnosticPrioritiesResponse>(
			diagnosePath(enrollmentId, "priorities"),
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendDiagnosticPriorities(data);
	},
};

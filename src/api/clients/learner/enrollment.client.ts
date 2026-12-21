import type { PaginatedResult } from "@/api/contracts/api";
import {
	type AccessTier,
	type BackendEnrichedEnrollment,
	buildCompleteIntakeProfilePayload,
	buildSaveIntakeDraftPayload,
	buildUpdateIntakeProfilePayload,
	type CareerTrackSelector,
	type DeleteDiagnosticCvResult,
	type Enrollment,
	type EnrollmentStatus,
	type GetDiagnosticCvResult,
	type IntakeProfile,
	mapBackendEnrollment,
	selectPrimaryEnrollment,
	type UploadDiagnosticCvResult,
} from "@/api/contracts/learner/enrollment";
import { httpRequest, httpRequestPaginated } from "@/api/http-client";
import type { CvUploadInput } from "@/lib/cv-validation";
import { diagnosticClient } from "./diagnostic.client";

export type { CvUploadInput };

export interface ListMyEnrollmentsOptions {
	page?: number;
	limit?: number;
	status?: EnrollmentStatus;
	accessTier?: AccessTier;
	baseUrl?: string;
}

interface BackendEnrollmentWrapper {
	enrollment: BackendEnrichedEnrollment;
}

export const enrollmentClient = {
	listMyEnrollments: async (
		options: ListMyEnrollmentsOptions = {},
	): Promise<PaginatedResult<Enrollment>> => {
		const result = await httpRequestPaginated<BackendEnrichedEnrollment>(
			"/api/v1/enrollments/me",
			{
				method: "GET",
				baseUrl: options.baseUrl,
				query: {
					page: options.page ?? 1,
					limit: options.limit ?? 20,
					status: options.status,
					accessTier: options.accessTier,
				},
			},
		);
		return {
			items: result.items.map(mapBackendEnrollment),
			meta: result.meta,
		};
	},

	getMyEnrollment: async (options?: {
		baseUrl?: string;
	}): Promise<Enrollment | null> => {
		const result = await enrollmentClient.listMyEnrollments({
			limit: 20,
			baseUrl: options?.baseUrl,
		});
		return selectPrimaryEnrollment(result.items);
	},

	getById: async (
		enrollmentId: string,
		options?: { baseUrl?: string },
	): Promise<Enrollment> => {
		const data = await httpRequest<BackendEnrollmentWrapper>(
			`/api/v1/enrollments/${encodeURIComponent(enrollmentId)}`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendEnrollment(data.enrollment);
	},

	createEnrollment: async (
		selector: CareerTrackSelector,
		options?: { baseUrl?: string },
	): Promise<Enrollment> => {
		const data = await httpRequest<BackendEnrollmentWrapper>(
			"/api/v1/enrollments",
			{
				method: "POST",
				baseUrl: options?.baseUrl,
				body: selector,
			},
		);
		return mapBackendEnrollment(data.enrollment);
	},

	switchCareerTrack: async (
		enrollmentId: string,
		selector: CareerTrackSelector,
		options?: { baseUrl?: string },
	): Promise<Enrollment> => {
		const data = await httpRequest<BackendEnrollmentWrapper>(
			`/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/career-track`,
			{
				method: "PATCH",
				baseUrl: options?.baseUrl,
				body: selector,
			},
		);
		return mapBackendEnrollment(data.enrollment);
	},

	selectCareerTrack: async (
		careerTrackSlug: string,
		currentEnrollmentId?: string | null,
		options?: { baseUrl?: string },
	): Promise<Enrollment> => {
		const slug = careerTrackSlug.trim().toLowerCase();
		if (currentEnrollmentId) {
			return enrollmentClient.switchCareerTrack(
				currentEnrollmentId,
				{ careerTrackSlug: slug },
				options,
			);
		}
		return enrollmentClient.createEnrollment(
			{ careerTrackSlug: slug },
			options,
		);
	},

	saveIntakeDraft: async (
		enrollmentId: string,
		draft: Partial<IntakeProfile>,
		options?: { baseUrl?: string },
	): Promise<Enrollment> => {
		const data = await httpRequest<BackendEnrollmentWrapper>(
			`/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/intake-profile/draft`,
			{
				method: "PATCH",
				baseUrl: options?.baseUrl,
				body: buildSaveIntakeDraftPayload(draft),
			},
		);
		return mapBackendEnrollment(data.enrollment);
	},

	saveIntakeProfile: async (
		enrollmentId: string,
		profile: IntakeProfile,
		options?: { baseUrl?: string },
	): Promise<Enrollment> => {
		const data = await httpRequest<BackendEnrollmentWrapper>(
			`/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/intake-profile`,
			{
				method: "PUT",
				baseUrl: options?.baseUrl,
				body: buildCompleteIntakeProfilePayload(profile),
			},
		);
		return mapBackendEnrollment(data.enrollment);
	},

	updateIntakeProfile: async (
		enrollmentId: string,
		patch: Partial<IntakeProfile>,
		options?: { baseUrl?: string },
	): Promise<Enrollment> => {
		const data = await httpRequest<BackendEnrollmentWrapper>(
			`/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/intake-profile`,
			{
				method: "PATCH",
				baseUrl: options?.baseUrl,
				body: buildUpdateIntakeProfilePayload(patch),
			},
		);
		return mapBackendEnrollment(data.enrollment);
	},

	uploadCv: (
		enrollmentId: string,
		file: File | Blob,
		fileName?: string,
		options?: { baseUrl?: string },
	): Promise<UploadDiagnosticCvResult> =>
		diagnosticClient.uploadCv(enrollmentId, file, fileName, options),

	getCv: (
		enrollmentId: string,
		options?: { includeDownloadUrl?: boolean; baseUrl?: string },
	): Promise<GetDiagnosticCvResult> =>
		diagnosticClient.getCv(enrollmentId, options),

	removeCv: (
		enrollmentId: string,
		options?: { baseUrl?: string },
	): Promise<DeleteDiagnosticCvResult> =>
		diagnosticClient.deleteCv(enrollmentId, options),
};

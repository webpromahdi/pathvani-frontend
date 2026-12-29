import type { PaginatedResult } from "@/api/contracts/api";
import {
	type AttemptDetailResponse,
	type BackendAttemptDetailResponse,
	type BackendAttemptSummaryView,
	type BackendCareerQuestOverviewResponse,
	type BackendMissionCompletionSummaryResponse,
	type BackendMissionSessionResponse,
	type BackendRecordAssistanceResponse,
	type BackendReviewQueueData,
	type BackendSkillDetailResponse,
	type BackendStartAttemptResponse,
	type BackendStartReviewMissionResponse,
	buildChallengeResponsePayload,
	buildCheckSimplerPracticePayload,
	buildGenerateMissionPayload,
	buildLaunchSkillProgressTopicPayload,
	buildRecordAssistancePayload,
	buildSaveDraftPayload,
	buildStartAttemptPayload,
	buildSubmitAttemptPayload,
	type CareerQuestOverviewResponse,
	type ChallengeEvaluationResponse,
	type ChapterDetailResponse,
	type CheckSimplerPracticeInput,
	type CheckSimplerPracticeResponse,
	type DailyQuestShareCard,
	type DailyQuestSummary,
	type EvaluateChallengeInput,
	type GenerateMissionInput,
	type GenerateMissionResponse,
	type GenerationStatusResponse,
	type LaunchSkillProgressTopicInput,
	type LaunchSkillProgressTopicResponse,
	type ListMissionsFilters,
	type MissionAttempt,
	type MissionCatalogItem,
	type MissionCompletionSummaryResponse,
	type MissionSessionResponse,
	mapBackendAttemptSummary,
	mapBackendCareerQuestOverview,
	mapBackendMissionSession,
	mapBackendReviewQueue,
	mapBackendSkillDetail,
	type RecordAssistanceInput,
	type RecordAssistanceResponse,
	type ReviewItemHistoryResponse,
	type ReviewQueueFilters,
	type ReviewQueueResponse,
	type SaveDraftInput,
	type SkillAssessmentHistoryResponse,
	type SkillDetailResponse,
	type SkillHistoryFilters,
	type StartAttemptInput,
	type StartAttemptResponse,
	type StartReviewMissionResponse,
	type SubmitAttemptInput,
} from "@/api/contracts/learner/career-quest";
import { ServiceError } from "@/api/errors";
import {
	httpRequest,
	httpRequestPaginated,
	httpRequestWithMeta,
} from "@/api/http-client";

export interface CareerQuestRequestOptions {
	baseUrl?: string;
}

function questPath(enrollmentId: string, suffix: string): string {
	return `/api/v1/career-quest/enrollments/${encodeURIComponent(enrollmentId)}/${suffix}`;
}

export const careerQuestClient = {
	/* ------------------------------ Read APIs -------------------------------- */
	getOverview: async (
		enrollmentId: string,
		options?: CareerQuestRequestOptions,
	): Promise<CareerQuestOverviewResponse> => {
		const raw = await httpRequest<BackendCareerQuestOverviewResponse>(
			questPath(enrollmentId, "overview"),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return mapBackendCareerQuestOverview(raw);
	},

	listMissions: (
		enrollmentId: string,
		filters: ListMissionsFilters = {},
		options?: CareerQuestRequestOptions,
	): Promise<PaginatedResult<MissionCatalogItem>> =>
		httpRequestPaginated<MissionCatalogItem>(
			questPath(enrollmentId, "missions"),
			{
				method: "GET",
				query: {
					page: filters.page,
					limit: filters.limit,
					search: filters.search,
					skillNodeId: filters.skillNodeId,
					chapterNodeId: filters.chapterNodeId,
					missionType: filters.missionType,
					difficulty: filters.difficulty,
					status: filters.status,
				},
				baseUrl: options?.baseUrl,
			},
		),

	getSkillDetail: async (
		enrollmentId: string,
		skillRef: string,
		options?: CareerQuestRequestOptions,
	): Promise<SkillDetailResponse> => {
		const raw = await httpRequest<BackendSkillDetailResponse>(
			questPath(enrollmentId, `skills/${encodeURIComponent(skillRef)}`),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return mapBackendSkillDetail(raw);
	},

	getSkillHistory: async (
		enrollmentId: string,
		skillRef: string,
		filters: SkillHistoryFilters = {},
		options?: CareerQuestRequestOptions,
	): Promise<SkillAssessmentHistoryResponse> => {
		const envelope = await httpRequestWithMeta<
			Omit<SkillAssessmentHistoryResponse, "meta">
		>(
			questPath(enrollmentId, `skills/${encodeURIComponent(skillRef)}/history`),
			{
				method: "GET",
				query: {
					page: filters.page,
					limit: filters.limit,
				},
				baseUrl: options?.baseUrl,
			},
		);
		return {
			...envelope.data,
			meta: envelope.meta ?? {
				page: filters.page ?? 1,
				limit: filters.limit ?? 20,
				total: envelope.data.ledgerEvidence.length,
			},
		};
	},

	getChapterDetail: (
		enrollmentId: string,
		chapterId: string,
		options?: CareerQuestRequestOptions,
	): Promise<ChapterDetailResponse> =>
		httpRequest<ChapterDetailResponse>(
			questPath(enrollmentId, `chapters/${encodeURIComponent(chapterId)}`),
			{ method: "GET", baseUrl: options?.baseUrl },
		),

	getMissionSession: async (
		enrollmentId: string,
		missionId: string,
		options?: CareerQuestRequestOptions,
	): Promise<MissionSessionResponse> => {
		const raw = await httpRequest<BackendMissionSessionResponse>(
			questPath(enrollmentId, `missions/${encodeURIComponent(missionId)}`),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return mapBackendMissionSession(raw);
	},

	getAttemptDetail: async (
		enrollmentId: string,
		attemptId: string,
		options?: CareerQuestRequestOptions,
	): Promise<AttemptDetailResponse> => {
		const raw = await httpRequest<BackendAttemptDetailResponse>(
			questPath(enrollmentId, `attempts/${encodeURIComponent(attemptId)}`),
			{ method: "GET", baseUrl: options?.baseUrl },
		);
		return {
			mission: raw.mission,
			attempt: mapBackendAttemptSummary(raw.attempt, raw.mission.challenges),
		};
	},

	getDailyQuest: (
		enrollmentId: string,
		options?: CareerQuestRequestOptions,
	): Promise<DailyQuestSummary> =>
		httpRequest<DailyQuestSummary>(questPath(enrollmentId, "daily-quest"), {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	getDailyQuestShareCard: (
		enrollmentId: string,
		options?: CareerQuestRequestOptions,
	): Promise<DailyQuestShareCard> =>
		httpRequest<DailyQuestShareCard>(
			questPath(enrollmentId, "daily-quest/share-card"),
			{ method: "GET", baseUrl: options?.baseUrl },
		),

	getReviewQueue: async (
		enrollmentId: string,
		filters: ReviewQueueFilters = {},
		options?: CareerQuestRequestOptions,
	): Promise<ReviewQueueResponse> => {
		const envelope = await httpRequestWithMeta<BackendReviewQueueData>(
			questPath(enrollmentId, "review-queue"),
			{
				method: "GET",
				query: {
					page: filters.page,
					limit: filters.limit,
					status: filters.status,
					source: filters.source,
					skillNodeId: filters.skillNodeId,
				},
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendReviewQueue(envelope.data, envelope.meta);
	},

	getReviewItemHistory: (
		enrollmentId: string,
		reviewItemId: string,
		options?: CareerQuestRequestOptions,
	): Promise<ReviewItemHistoryResponse> =>
		httpRequest<ReviewItemHistoryResponse>(
			questPath(
				enrollmentId,
				`review-queue/${encodeURIComponent(reviewItemId)}/history`,
			),
			{ method: "GET", baseUrl: options?.baseUrl },
		),

	getGenerationStatus: (
		enrollmentId: string,
		generationId: string,
		options?: CareerQuestRequestOptions,
	): Promise<GenerationStatusResponse> =>
		httpRequest<GenerationStatusResponse>(
			questPath(
				enrollmentId,
				`generations/${encodeURIComponent(generationId)}`,
			),
			{ method: "GET", baseUrl: options?.baseUrl },
		),

	/* ---------------------------- Mutation APIs ------------------------------ */
	launchSkillProgressTopic: (
		enrollmentId: string,
		topicNodeId: string,
		input: LaunchSkillProgressTopicInput,
		options?: CareerQuestRequestOptions,
	): Promise<LaunchSkillProgressTopicResponse> => {
		const headers: Record<string, string> = {};
		if (input.idempotencyKey?.trim()) {
			headers["Idempotency-Key"] = input.idempotencyKey.trim();
		}
		return httpRequest<LaunchSkillProgressTopicResponse>(
			questPath(
				enrollmentId,
				`skill-map/topics/${encodeURIComponent(topicNodeId)}/launch`,
			),
			{
				method: "POST",
				headers,
				body: buildLaunchSkillProgressTopicPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
	},

	generateMission: (
		enrollmentId: string,
		input: GenerateMissionInput,
		options?: CareerQuestRequestOptions,
	): Promise<GenerateMissionResponse> => {
		const headers: Record<string, string> = {};
		if (input.idempotencyKey?.trim()) {
			headers["Idempotency-Key"] = input.idempotencyKey.trim();
		}
		return httpRequest<GenerateMissionResponse>(
			questPath(enrollmentId, "missions/generate"),
			{
				method: "POST",
				headers,
				body: buildGenerateMissionPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
	},

	startOrResumeAttempt: async (
		enrollmentId: string,
		missionId: string,
		input: StartAttemptInput = {},
		options?: CareerQuestRequestOptions,
	): Promise<StartAttemptResponse> => {
		const raw = await httpRequest<BackendStartAttemptResponse>(
			questPath(
				enrollmentId,
				`missions/${encodeURIComponent(missionId)}/attempts`,
			),
			{
				method: "POST",
				body: buildStartAttemptPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return {
			resumed: raw.resumed,
			mission: raw.mission,
			attempt: mapBackendAttemptSummary(raw.attempt, raw.mission.challenges),
		};
	},

	saveDraft: async (
		enrollmentId: string,
		attemptId: string,
		input: SaveDraftInput,
		options?: CareerQuestRequestOptions,
	): Promise<MissionAttempt> => {
		const raw = await httpRequest<BackendAttemptSummaryView>(
			questPath(
				enrollmentId,
				`attempts/${encodeURIComponent(attemptId)}/draft`,
			),
			{
				method: "PATCH",
				body: buildSaveDraftPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendAttemptSummary(raw);
	},

	recordAssistance: async (
		enrollmentId: string,
		attemptId: string,
		input: RecordAssistanceInput,
		options?: CareerQuestRequestOptions,
	): Promise<RecordAssistanceResponse> => {
		const raw = await httpRequest<BackendRecordAssistanceResponse>(
			questPath(
				enrollmentId,
				`attempts/${encodeURIComponent(attemptId)}/assistance`,
			),
			{
				method: "POST",
				body: buildRecordAssistancePayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return {
			attempt: mapBackendAttemptSummary(raw.attempt),
			event: raw.event,
			revealedContent: raw.revealedContent ?? {},
		};
	},

	checkSimplerPractice: (
		enrollmentId: string,
		attemptId: string,
		input: CheckSimplerPracticeInput,
		options?: CareerQuestRequestOptions,
	): Promise<CheckSimplerPracticeResponse> =>
		httpRequest<CheckSimplerPracticeResponse>(
			questPath(
				enrollmentId,
				`attempts/${encodeURIComponent(attemptId)}/simpler-practice/check`,
			),
			{
				method: "POST",
				body: buildCheckSimplerPracticePayload(input),
				baseUrl: options?.baseUrl,
			},
		),

	evaluateChallenge: (
		enrollmentId: string,
		attemptId: string,
		challengeId: string,
		input: EvaluateChallengeInput,
		options?: CareerQuestRequestOptions,
	): Promise<ChallengeEvaluationResponse> => {
		const responsePayload = buildChallengeResponsePayload(input.response);
		if (!responsePayload) {
			return Promise.reject(
				new ServiceError(
					"INCOMPLETE_MISSION_RESPONSES",
					"Please complete your response before submitting this challenge.",
					{ status: 422 },
				),
			);
		}
		return httpRequest<ChallengeEvaluationResponse>(
			questPath(
				enrollmentId,
				`attempts/${encodeURIComponent(attemptId)}/challenges/${encodeURIComponent(challengeId)}/evaluate`,
			),
			{
				method: "POST",
				body: { response: responsePayload },
				baseUrl: options?.baseUrl,
			},
		);
	},

	submitAttempt: async (
		enrollmentId: string,
		attemptId: string,
		input: SubmitAttemptInput = {},
		options?: CareerQuestRequestOptions,
	): Promise<MissionCompletionSummaryResponse> => {
		const headers: Record<string, string> = {};
		if (input.idempotencyKey?.trim()) {
			headers["Idempotency-Key"] = input.idempotencyKey.trim();
		}
		const raw = await httpRequest<BackendMissionCompletionSummaryResponse>(
			questPath(
				enrollmentId,
				`attempts/${encodeURIComponent(attemptId)}/submit`,
			),
			{
				method: "POST",
				headers,
				body: buildSubmitAttemptPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return {
			...raw,
			attempt: mapBackendAttemptSummary(raw.attempt),
		};
	},

	startReviewMission: async (
		enrollmentId: string,
		reviewItemId: string,
		options?: CareerQuestRequestOptions,
	): Promise<StartReviewMissionResponse> => {
		const raw = await httpRequest<BackendStartReviewMissionResponse>(
			questPath(
				enrollmentId,
				`review-queue/${encodeURIComponent(reviewItemId)}/start`,
			),
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		);
		return {
			reviewItemId: raw.reviewItemId,
			missionId: raw.missionId,
			resumed: raw.resumed,
			mission: raw.mission,
			attempt: mapBackendAttemptSummary(raw.attempt, raw.mission.challenges),
		};
	},
};

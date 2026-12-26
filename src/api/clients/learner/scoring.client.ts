import {
	type AchievementsAndRoadResponse,
	type BackendCareerRoadResponse,
	type BackendEnrichedSkillMapResponse,
	type BackendReadinessBreakdownResponse,
	type BackendScoreLedgerItem,
	mapBackendCareerRoadResponse,
	mapBackendEnrichedSkillMap,
	mapBackendReadinessResponse,
	mapBackendScoreLedgerPage,
	type ReadinessSummary,
	type ScoreLedgerListFilters,
	type ScoreLedgerListResponse,
	type SkillMapQueryFilters,
	type SkillMapResponse,
} from "@/api/contracts/learner/scoring";
import { httpRequest, httpRequestPaginated } from "@/api/http-client";

export interface ScoringRequestOptions {
	baseUrl?: string;
}

export const scoringClient = {
	getReadiness: async (
		enrollmentId: string,
		historyLimit = 30,
		options?: ScoringRequestOptions,
	): Promise<ReadinessSummary> => {
		const raw = await httpRequest<BackendReadinessBreakdownResponse>(
			`/api/v1/scoring/enrollments/${encodeURIComponent(enrollmentId)}/readiness`,
			{
				method: "GET",
				query: { historyLimit },
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendReadinessResponse(raw);
	},

	getSkillMap: async (
		enrollmentId: string,
		filters: SkillMapQueryFilters = {},
		options?: ScoringRequestOptions,
	): Promise<SkillMapResponse> => {
		const raw = await httpRequest<BackendEnrichedSkillMapResponse>(
			`/api/v1/career-quest/enrollments/${encodeURIComponent(enrollmentId)}/skill-map`,
			{
				method: "GET",
				query: {
					status:
						filters.status && filters.status !== "all"
							? filters.status
							: undefined,
					search: filters.search?.trim() || undefined,
				},
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendEnrichedSkillMap(raw, enrollmentId);
	},

	listScoreLedger: async (
		enrollmentId: string,
		filters: ScoreLedgerListFilters = {},
		options?: ScoringRequestOptions,
	): Promise<ScoreLedgerListResponse> => {
		const page = await httpRequestPaginated<BackendScoreLedgerItem>(
			`/api/v1/scoring/enrollments/${encodeURIComponent(enrollmentId)}/ledger`,
			{
				method: "GET",
				query: {
					page: filters.page,
					limit: filters.limit,
					eventType:
						filters.eventType && filters.eventType !== "all"
							? filters.eventType
							: undefined,
					skillNodeId:
						filters.skillNodeId && filters.skillNodeId !== "all"
							? filters.skillNodeId
							: undefined,
					eligibility: filters.eligibility,
				},
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendScoreLedgerPage(page);
	},

	getAchievementsAndRoad: async (
		enrollmentId: string,
		options?: ScoringRequestOptions,
	): Promise<AchievementsAndRoadResponse> => {
		const raw = await httpRequest<BackendCareerRoadResponse>(
			`/api/v1/career-quest/enrollments/${encodeURIComponent(enrollmentId)}/career-road`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendCareerRoadResponse(raw);
	},
};

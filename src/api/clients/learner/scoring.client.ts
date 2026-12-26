import type { CareerQuestOverviewContext } from "@/api/clients/learner/career-quest.client";
import type {
	AchievementsAndRoadResponse,
	ReadinessSummary,
	ScoreLedgerListFilters,
	ScoreLedgerListResponse,
	ScoringWeightMode,
	SkillMapResponse,
} from "@/api/contracts/learner/scoring";
import { httpRequest, unwrapEnvelope } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import { scoringService } from "@/mocks/handlers/learner/scoring.handler";

export const scoringClient = {
	getReadiness: (historyLimit = 30): Promise<ReadinessSummary> =>
		isMockMode
			? unwrapEnvelope(scoringService.getReadiness(historyLimit))
			: httpRequest<ReadinessSummary>("/api/v1/scoring/readiness", {
					query: { historyLimit },
				}),

	getSkillMap: (
		context?: CareerQuestOverviewContext,
	): Promise<SkillMapResponse> =>
		isMockMode
			? unwrapEnvelope(scoringService.getSkillMap(context))
			: httpRequest<SkillMapResponse>("/api/v1/scoring/skill-map"),

	listScoreLedger: (
		filters: ScoreLedgerListFilters = {},
	): Promise<ScoreLedgerListResponse> =>
		isMockMode
			? unwrapEnvelope(scoringService.listScoreLedger(filters))
			: httpRequest<ScoreLedgerListResponse>("/api/v1/scoring/ledger", {
					query: {
						page: filters.page,
						limit: filters.limit,
						eventType: filters.eventType,
						skillNodeId: filters.skillNodeId,
						eligibility: filters.eligibility,
					},
				}),

	getAchievementsAndRoad: (): Promise<AchievementsAndRoadResponse> =>
		isMockMode
			? unwrapEnvelope(scoringService.getAchievementsAndRoad())
			: httpRequest<AchievementsAndRoadResponse>("/api/v1/scoring/progress"),

	setScoringConfigMode: (mode: ScoringWeightMode) =>
		isMockMode
			? unwrapEnvelope(scoringService.setScoringConfigMode(mode))
			: httpRequest("/api/v1/scoring/config-mode", {
					method: "PATCH",
					body: { mode },
				}),
};

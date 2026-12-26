"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CareerQuestOverviewContext } from "@/api/clients/learner/career-quest.client";
import { scoringClient } from "@/api/clients/learner/scoring.client";
import type {
	ScoreLedgerListFilters,
	ScoringWeightMode,
} from "@/api/contracts/learner/scoring";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function useReadinessSummary(historyLimit = 30, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.readiness(learnerId, historyLimit),
		queryFn: () => scoringClient.getReadiness(historyLimit),
		enabled,
		retry: false,
	});
}

export function useSkillMap(
	enabled = true,
	context?: CareerQuestOverviewContext,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.skillMap(learnerId),
		queryFn: () => scoringClient.getSkillMap(context),
		enabled,
		retry: false,
	});
}

export function useScoreLedger(
	filters: ScoreLedgerListFilters = {},
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.scoreLedger(learnerId, filters),
		queryFn: () => scoringClient.listScoreLedger(filters),
		enabled,
		retry: false,
	});
}

export function useAchievementsAndRoad(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.achievements(learnerId),
		queryFn: () => scoringClient.getAchievementsAndRoad(),
		enabled,
		retry: false,
	});
}

export function useSetScoringConfigMode() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (mode: ScoringWeightMode) =>
			scoringClient.setScoringConfigMode(mode),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			}),
	});
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/hooks/use-learner-queries";
import { unwrap } from "@/services/api-client";
import { scoringService } from "@/services/learner/scoring-service";
import type {
	ScoreLedgerListFilters,
	ScoringWeightMode,
} from "@/types/scoring";

export function useReadinessSummary(historyLimit = 30, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.readiness(learnerId, historyLimit),
		queryFn: () => unwrap(scoringService.getReadiness(historyLimit)),
		enabled,
		retry: false,
	});
}

export function useSkillMap(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.skillMap(learnerId),
		queryFn: () => unwrap(scoringService.getSkillMap()),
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
		queryFn: () => unwrap(scoringService.listScoreLedger(filters)),
		enabled,
		retry: false,
	});
}

export function useAchievementsAndRoad(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.achievements(learnerId),
		queryFn: () => unwrap(scoringService.getAchievementsAndRoad()),
		enabled,
		retry: false,
	});
}

export function useSetScoringConfigMode() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (mode: ScoringWeightMode) =>
			unwrap(scoringService.setScoringConfigMode(mode)),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			}),
	});
}

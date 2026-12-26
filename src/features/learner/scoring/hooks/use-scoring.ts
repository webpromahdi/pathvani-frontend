"use client";

import { useQuery } from "@tanstack/react-query";
import { scoringClient } from "@/api/clients/learner/scoring.client";
import type {
	ScoreLedgerListFilters,
	SkillMapQueryFilters,
} from "@/api/contracts/learner/scoring";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function useReadinessSummary(
	enrollmentId: string | null | undefined,
	historyLimit = 30,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.readiness(learnerId, enrollmentId, historyLimit),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return scoringClient.getReadiness(enrollmentId, historyLimit);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useSkillMap(
	enrollmentId: string | null | undefined,
	filters: SkillMapQueryFilters = {},
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.skillMap(learnerId, enrollmentId, filters),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return scoringClient.getSkillMap(enrollmentId, filters);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useScoreLedger(
	enrollmentId: string | null | undefined,
	filters: ScoreLedgerListFilters = {},
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.scoreLedger(learnerId, enrollmentId, filters),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return scoringClient.listScoreLedger(enrollmentId, filters);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useAchievementsAndRoad(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.achievements(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return scoringClient.getAchievementsAndRoad(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

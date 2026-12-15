"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { unwrap } from "@/services/api-client";
import { diagnosticService } from "@/services/learner/diagnostic-service";
import { learnerService } from "@/services/learner/learner-service";
import type { ListMyPaymentsFilters } from "@/services/learner/payment-service";

/** Query keys are scoped by learner id so cached data never leaks between mock accounts. */
export const learnerKeys = {
	all: (learnerId: string) => ["learner", learnerId] as const,
	journey: (learnerId: string) => ["learner", learnerId, "journey"] as const,
	diagnostic: (learnerId: string) =>
		["learner", learnerId, "diagnostic"] as const,
	report: (learnerId: string) => ["learner", learnerId, "report"] as const,
	passPlan: (learnerId: string, trackSlug?: string) =>
		["learner", learnerId, "pass-plan", trackSlug ?? "default"] as const,
	subscription: (learnerId: string) =>
		["learner", learnerId, "subscription"] as const,
	payments: (learnerId: string, filters?: ListMyPaymentsFilters) =>
		["learner", learnerId, "payments", filters ?? {}] as const,
	paymentDetail: (learnerId: string, paymentId: string) =>
		["learner", learnerId, "payment", paymentId] as const,
	batch: (learnerId: string) => ["learner", learnerId, "batch"] as const,
	sprintCurrent: (learnerId: string) =>
		["learner", learnerId, "sprint", "current"] as const,
	sprintWeek: (learnerId: string, weekNumber: number) =>
		["learner", learnerId, "sprint", "week", weekNumber] as const,
	pauseSummary: (learnerId: string) =>
		["learner", learnerId, "pauses", "summary"] as const,
	extendedPauses: (learnerId: string) =>
		["learner", learnerId, "pauses", "extended"] as const,
	careerQuestOverview: (learnerId: string) =>
		["learner", learnerId, "career-quest", "overview"] as const,
	careerQuestSkill: (learnerId: string, skillId: string) =>
		["learner", learnerId, "career-quest", "skill", skillId] as const,
	careerQuestChapter: (learnerId: string, chapterId: string) =>
		["learner", learnerId, "career-quest", "chapter", chapterId] as const,
	careerQuestMission: (learnerId: string, missionId: string) =>
		["learner", learnerId, "career-quest", "mission", missionId] as const,
	careerQuestReview: (learnerId: string) =>
		["learner", learnerId, "career-quest", "review"] as const,
	dailyQuest: (learnerId: string) =>
		["learner", learnerId, "career-quest", "daily"] as const,
	skillMap: (learnerId: string) =>
		["learner", learnerId, "scoring", "skill-map"] as const,
	readiness: (learnerId: string, historyLimit = 30) =>
		["learner", learnerId, "scoring", "readiness", historyLimit] as const,
	scoreLedger: (learnerId: string, filters?: object) =>
		["learner", learnerId, "scoring", "ledger", filters ?? {}] as const,
	achievements: (learnerId: string) =>
		["learner", learnerId, "scoring", "achievements"] as const,
};

export function useLearnerId() {
	return useSession().user?.id ?? "anonymous";
}

export function useLearnerJourney(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.journey(learnerId),
		queryFn: () => unwrap(learnerService.getJourney()),
		enabled,
		staleTime: 30_000,
	});
}

export function useDiagnosticSession(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.diagnostic(learnerId),
		queryFn: () => unwrap(diagnosticService.getSession()),
		enabled,
		staleTime: Infinity,
	});
}

export function useSkillGapReport(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.report(learnerId),
		queryFn: () => unwrap(diagnosticService.getReport()),
		enabled,
		retry: false,
	});
}

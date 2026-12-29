"use client";

import { useQuery } from "@tanstack/react-query";
import { diagnosticClient } from "@/api/clients/learner/diagnostic.client";
import { enrollmentClient } from "@/api/clients/learner/enrollment.client";
import { learnerJourneyClient } from "@/api/clients/learner/journey.client";
import type { ListMyPaymentsFilters } from "@/api/clients/learner/payment.client";
import { selectPrimaryEnrollment } from "@/api/contracts/learner/enrollment";
import { useSession } from "@/features/auth/hooks/use-session";

/** Query keys are scoped by learner id (and enrollment id where applicable) so cached data never leaks between accounts or enrollments. */
export const learnerKeys = {
	all: (learnerId: string) => ["learner", learnerId] as const,
	enrollments: (learnerId: string) =>
		["learner", learnerId, "enrollments"] as const,
	enrollment: (learnerId: string, enrollmentId: string) =>
		["learner", learnerId, "enrollment", enrollmentId] as const,
	careerTrackOverview: (learnerId: string, enrollmentId: string) =>
		["learner", learnerId, "career-track-overview", enrollmentId] as const,
	journey: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "journey", enrollmentId] as const)
			: (["learner", learnerId, "journey"] as const),
	cv: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "cv", enrollmentId] as const)
			: (["learner", learnerId, "cv"] as const),
	diagnosticStatus: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "diagnostic-status", enrollmentId] as const)
			: (["learner", learnerId, "diagnostic-status"] as const),
	diagnostic: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "diagnostic", enrollmentId] as const)
			: (["learner", learnerId, "diagnostic"] as const),
	diagnosticReview: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "diagnostic-review", enrollmentId] as const)
			: (["learner", learnerId, "diagnostic-review"] as const),
	diagnosticAnalysisStatus: (
		learnerId: string,
		enrollmentId?: string | null,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"diagnostic-analysis-status",
					enrollmentId,
				] as const)
			: (["learner", learnerId, "diagnostic-analysis-status"] as const),
	report: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "report", enrollmentId] as const)
			: (["learner", learnerId, "report"] as const),
	diagnosticSkillMap: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "diagnostic-skill-map", enrollmentId] as const)
			: (["learner", learnerId, "diagnostic-skill-map"] as const),
	diagnosticPriorities: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "diagnostic-priorities", enrollmentId] as const)
			: (["learner", learnerId, "diagnostic-priorities"] as const),
	passPlan: (learnerId: string, trackSlug?: string) =>
		["learner", learnerId, "pass-plan", trackSlug ?? "default"] as const,
	subscription: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "subscription", enrollmentId] as const)
			: (["learner", learnerId, "subscription"] as const),
	payments: (learnerId: string, filters?: ListMyPaymentsFilters) =>
		["learner", learnerId, "payments", filters ?? {}] as const,
	paymentDetail: (learnerId: string, paymentId: string) =>
		["learner", learnerId, "payment", paymentId] as const,
	batch: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "batch", enrollmentId] as const)
			: (["learner", learnerId, "batch"] as const),
	sprintPreferences: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "sprint", enrollmentId, "preferences"] as const)
			: (["learner", learnerId, "sprint", "preferences"] as const),
	sprintLatestGeneration: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"sprint",
					enrollmentId,
					"generation",
					"latest",
				] as const)
			: (["learner", learnerId, "sprint", "generation", "latest"] as const),
	sprintGenerationById: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		generationId: string,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"sprint",
					enrollmentId,
					"generation",
					generationId,
				] as const)
			: (["learner", learnerId, "sprint", "generation", generationId] as const),
	sprintCurrent: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "sprint", enrollmentId, "current"] as const)
			: (["learner", learnerId, "sprint", "current"] as const),
	sprintWeek: (
		learnerId: string,
		weekNumber: number,
		enrollmentId?: string | null,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"sprint",
					enrollmentId,
					"week",
					weekNumber,
				] as const)
			: (["learner", learnerId, "sprint", "week", weekNumber] as const),
	pauseSummary: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "pauses", enrollmentId, "summary"] as const)
			: (["learner", learnerId, "pauses", "summary"] as const),
	extendedPauses: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "pauses", enrollmentId, "extended"] as const)
			: (["learner", learnerId, "pauses", "extended"] as const),
	careerQuestOverview: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"overview",
				] as const)
			: (["learner", learnerId, "career-quest", "overview"] as const),
	careerQuestMissions: (
		learnerId: string,
		enrollmentId?: string | null,
		filters?: object,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"missions",
					filters ?? {},
				] as const)
			: ([
					"learner",
					learnerId,
					"career-quest",
					"missions",
					filters ?? {},
				] as const),
	careerQuestSkill: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		skillRef: string,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"skill",
					skillRef,
				] as const)
			: (["learner", learnerId, "career-quest", "skill", skillRef] as const),
	careerQuestSkillHistory: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		skillRef: string,
		filters?: object,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"skill-history",
					skillRef,
					filters ?? {},
				] as const)
			: ([
					"learner",
					learnerId,
					"career-quest",
					"skill-history",
					skillRef,
					filters ?? {},
				] as const),
	careerQuestChapter: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		chapterId: string,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"chapter",
					chapterId,
				] as const)
			: (["learner", learnerId, "career-quest", "chapter", chapterId] as const),
	careerQuestMission: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		missionId: string,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"mission",
					missionId,
				] as const)
			: (["learner", learnerId, "career-quest", "mission", missionId] as const),
	careerQuestAttempt: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		attemptId: string,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"attempt",
					attemptId,
				] as const)
			: (["learner", learnerId, "career-quest", "attempt", attemptId] as const),
	careerQuestGeneration: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		generationId: string,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"generation",
					generationId,
				] as const)
			: ([
					"learner",
					learnerId,
					"career-quest",
					"generation",
					generationId,
				] as const),
	careerQuestReview: (
		learnerId: string,
		enrollmentId?: string | null,
		filters?: object,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"review",
					filters ?? {},
				] as const)
			: ([
					"learner",
					learnerId,
					"career-quest",
					"review",
					filters ?? {},
				] as const),
	careerQuestReviewHistory: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		reviewItemId: string,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"review-history",
					reviewItemId,
				] as const)
			: ([
					"learner",
					learnerId,
					"career-quest",
					"review-history",
					reviewItemId,
				] as const),
	dailyQuest: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? (["learner", learnerId, "career-quest", enrollmentId, "daily"] as const)
			: (["learner", learnerId, "career-quest", "daily"] as const),
	dailyQuestShareCard: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"career-quest",
					enrollmentId,
					"daily-share-card",
				] as const)
			: (["learner", learnerId, "career-quest", "daily-share-card"] as const),
	skillMap: (
		learnerId: string,
		enrollmentId?: string | null,
		filters?: object,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"scoring",
					enrollmentId,
					"skill-map",
					filters ?? {},
				] as const)
			: ([
					"learner",
					learnerId,
					"scoring",
					"skill-map",
					filters ?? {},
				] as const),
	readiness: (
		learnerId: string,
		enrollmentId?: string | null,
		historyLimit = 30,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"scoring",
					enrollmentId,
					"readiness",
					historyLimit,
				] as const)
			: (["learner", learnerId, "scoring", "readiness", historyLimit] as const),
	scoreLedger: (
		learnerId: string,
		enrollmentId?: string | null,
		filters?: object,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"scoring",
					enrollmentId,
					"ledger",
					filters ?? {},
				] as const)
			: (["learner", learnerId, "scoring", "ledger", filters ?? {}] as const),
	achievements: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"scoring",
					enrollmentId,
					"achievements",
				] as const)
			: (["learner", learnerId, "scoring", "achievements"] as const),
	peerRooms: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"interviews",
					enrollmentId,
					"peer-rooms",
				] as const)
			: (["learner", learnerId, "interviews", "peer-rooms"] as const),
	peerLobby: (
		learnerId: string,
		enrollmentId: string | null | undefined,
		roomId: string | null | undefined,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"interviews",
					enrollmentId,
					"peer-lobby",
					roomId ?? "none",
				] as const)
			: ([
					"learner",
					learnerId,
					"interviews",
					"peer-lobby",
					roomId ?? "none",
				] as const),
	peerHistory: (
		learnerId: string,
		enrollmentId?: string | null,
		page = 1,
		limit = 20,
	) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"interviews",
					enrollmentId,
					"peer-history",
					page,
					limit,
				] as const)
			: ([
					"learner",
					learnerId,
					"interviews",
					"peer-history",
					page,
					limit,
				] as const),
	liveSessionState: (learnerId: string, roomId: string | null | undefined) =>
		[
			"learner",
			learnerId,
			"interviews",
			"live-session",
			roomId ?? "none",
		] as const,
	proOverview: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"interviews",
					enrollmentId,
					"pro-overview",
				] as const)
			: (["learner", learnerId, "interviews", "pro-overview"] as const),
	proHistory: (learnerId: string, enrollmentId?: string | null) =>
		enrollmentId
			? ([
					"learner",
					learnerId,
					"interviews",
					enrollmentId,
					"pro-history",
				] as const)
			: (["learner", learnerId, "interviews", "pro-history"] as const),
};

export function useLearnerId() {
	return useSession().user?.id ?? "anonymous";
}

const STANDARD_LEARNER_STALE_TIME_MS = 2 * 60 * 1000;

export function useMyEnrollments(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.enrollments(learnerId),
		queryFn: () => enrollmentClient.listMyEnrollments({ limit: 20 }),
		enabled: enabled && learnerId !== "anonymous",
		staleTime: STANDARD_LEARNER_STALE_TIME_MS,
	});
}

export function useActiveEnrollment(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.enrollments(learnerId),
		queryFn: () => enrollmentClient.listMyEnrollments({ limit: 20 }),
		select: (result) => selectPrimaryEnrollment(result.items),
		enabled: enabled && learnerId !== "anonymous",
		staleTime: STANDARD_LEARNER_STALE_TIME_MS,
	});
}

export function useActiveEnrollmentId(enabled = true): string | null {
	return useActiveEnrollment(enabled).data?.id ?? null;
}

export function useEnrollmentById(enrollmentId: string | null, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.enrollment(learnerId, enrollmentId ?? "none"),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return enrollmentClient.getById(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		staleTime: STANDARD_LEARNER_STALE_TIME_MS,
	});
}

export function useLearnerJourney(
	enabled = true,
	enrollmentId?: string | null,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.journey(learnerId, enrollmentId),
		queryFn: () =>
			learnerJourneyClient.getJourney(
				enrollmentId ? { enrollmentId } : undefined,
			),
		enabled: enabled && learnerId !== "anonymous",
		staleTime: STANDARD_LEARNER_STALE_TIME_MS,
	});
}

export function useCareerTrackOverview(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerTrackOverview(
			learnerId,
			enrollmentId ?? "none",
		),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return learnerJourneyClient.getCareerTrackOverview(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		staleTime: STANDARD_LEARNER_STALE_TIME_MS,
	});
}

export function useEnrollmentCv(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.cv(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return diagnosticClient.getCv(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		staleTime: STANDARD_LEARNER_STALE_TIME_MS,
	});
}

export function useDiagnosticStatus(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.diagnosticStatus(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return diagnosticClient.getStatus(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		staleTime: 30_000,
	});
}

export function useDiagnosticSession(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.diagnostic(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return diagnosticClient.getSession(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		staleTime: 30_000,
	});
}

export function useDiagnosticReview(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.diagnosticReview(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return diagnosticClient.getReview(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		staleTime: 0,
	});
}

export function useDiagnosticAnalysisStatus(
	enrollmentId: string | null | undefined,
	options?: { enabled?: boolean; poll?: boolean; pollIntervalMs?: number },
) {
	const learnerId = useLearnerId();
	const enabled =
		(options?.enabled ?? true) &&
		learnerId !== "anonymous" &&
		Boolean(enrollmentId?.trim());
	const poll = options?.poll ?? false;
	const pollIntervalMs = options?.pollIntervalMs ?? 2000;

	return useQuery({
		queryKey: learnerKeys.diagnosticAnalysisStatus(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return diagnosticClient.getAnalysisStatus(enrollmentId);
		},
		enabled,
		retry: false,
		refetchInterval: (query) => {
			if (!poll) return false;
			const status = query.state.data?.analysisStatus;
			if (status === "completed" || status === "failed") {
				return false;
			}
			return pollIntervalMs;
		},
	});
}

export function useSkillGapReport(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.report(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return diagnosticClient.getReport(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useDiagnosticSkillMap(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.diagnosticSkillMap(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return diagnosticClient.getSkillMap(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useDiagnosticPriorities(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.diagnosticPriorities(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return diagnosticClient.getPriorities(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { careerQuestClient } from "@/api/clients/learner/career-quest.client";
import type {
	CheckSimplerPracticeInput,
	EvaluateChallengeInput,
	GenerateMissionInput,
	LaunchSkillProgressTopicInput,
	ListMissionsFilters,
	RecordAssistanceInput,
	ReviewQueueFilters,
	SaveDraftInput,
	SkillHistoryFilters,
	StartAttemptInput,
	SubmitAttemptInput,
} from "@/api/contracts/learner/career-quest";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function useCareerQuestOverview(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestOverview(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.getOverview(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useCareerQuestMissions(
	enrollmentId: string | null | undefined,
	filters: ListMissionsFilters = {},
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestMissions(learnerId, enrollmentId, filters),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.listMissions(enrollmentId, filters);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useSkillDetail(
	enrollmentId: string | null | undefined,
	skillRef: string,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestSkill(learnerId, enrollmentId, skillRef),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.getSkillDetail(enrollmentId, skillRef);
		},
		enabled:
			enabled &&
			learnerId !== "anonymous" &&
			Boolean(enrollmentId?.trim()) &&
			Boolean(skillRef?.trim()),
		retry: false,
	});
}

export function useSkillAssessmentHistory(
	enrollmentId: string | null | undefined,
	skillRef: string,
	filters: SkillHistoryFilters = {},
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestSkillHistory(
			learnerId,
			enrollmentId,
			skillRef,
			filters,
		),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.getSkillHistory(enrollmentId, skillRef, filters);
		},
		enabled:
			enabled &&
			learnerId !== "anonymous" &&
			Boolean(enrollmentId?.trim()) &&
			Boolean(skillRef?.trim()),
		retry: false,
	});
}

export function useChapterDetail(
	enrollmentId: string | null | undefined,
	chapterId: string,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestChapter(
			learnerId,
			enrollmentId,
			chapterId,
		),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.getChapterDetail(enrollmentId, chapterId);
		},
		enabled:
			enabled &&
			learnerId !== "anonymous" &&
			Boolean(enrollmentId?.trim()) &&
			Boolean(chapterId?.trim()),
		retry: false,
	});
}

export function useMissionSession(
	enrollmentId: string | null | undefined,
	missionId: string,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestMission(
			learnerId,
			enrollmentId,
			missionId,
		),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.getMissionSession(enrollmentId, missionId);
		},
		enabled:
			enabled &&
			learnerId !== "anonymous" &&
			Boolean(enrollmentId?.trim()) &&
			Boolean(missionId?.trim()),
		retry: false,
	});
}

export function useAttemptDetail(
	enrollmentId: string | null | undefined,
	attemptId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestAttempt(
			learnerId,
			enrollmentId,
			attemptId ?? "none",
		),
		queryFn: () => {
			if (!enrollmentId || !attemptId) {
				throw new Error("Missing enrollment or attempt ID.");
			}
			return careerQuestClient.getAttemptDetail(enrollmentId, attemptId);
		},
		enabled:
			enabled &&
			learnerId !== "anonymous" &&
			Boolean(enrollmentId?.trim()) &&
			Boolean(attemptId?.trim()),
		retry: false,
	});
}

export function useReviewQueue(
	enrollmentId: string | null | undefined,
	filters: ReviewQueueFilters = { page: 1, limit: 100, status: "all" },
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestReview(learnerId, enrollmentId, filters),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.getReviewQueue(enrollmentId, filters);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useReviewItemHistory(
	enrollmentId: string | null | undefined,
	reviewItemId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestReviewHistory(
			learnerId,
			enrollmentId,
			reviewItemId ?? "none",
		),
		queryFn: () => {
			if (!enrollmentId || !reviewItemId) {
				throw new Error("Missing enrollment or review item ID.");
			}
			return careerQuestClient.getReviewItemHistory(enrollmentId, reviewItemId);
		},
		enabled:
			enabled &&
			learnerId !== "anonymous" &&
			Boolean(enrollmentId?.trim()) &&
			Boolean(reviewItemId?.trim()),
		retry: false,
	});
}

export function useDailyQuest(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.dailyQuest(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.getDailyQuest(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useDailyQuestShareCard(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.dailyQuestShareCard(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) throw new Error("Missing enrollment ID.");
			return careerQuestClient.getDailyQuestShareCard(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useMissionGenerationStatus(
	enrollmentId: string | null | undefined,
	generationId: string | null | undefined,
	options?: { enabled?: boolean; poll?: boolean; pollIntervalMs?: number },
) {
	const learnerId = useLearnerId();
	const enabled =
		(options?.enabled ?? true) &&
		learnerId !== "anonymous" &&
		Boolean(enrollmentId?.trim()) &&
		Boolean(generationId?.trim());
	const poll = options?.poll ?? true;
	const pollIntervalMs = options?.pollIntervalMs ?? 2000;

	return useQuery({
		queryKey: learnerKeys.careerQuestGeneration(
			learnerId,
			enrollmentId,
			generationId ?? "none",
		),
		queryFn: () => {
			if (!enrollmentId || !generationId) {
				throw new Error("Missing enrollment or generation ID.");
			}
			return careerQuestClient.getGenerationStatus(enrollmentId, generationId);
		},
		enabled,
		retry: false,
		refetchInterval: (query) => {
			if (!poll) return false;
			const status = query.state.data?.generation.status;
			if (status === "completed" || status === "failed") {
				return false;
			}
			return pollIntervalMs;
		},
	});
}

export function useLaunchSkillProgressTopic() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			topicNodeId,
			input,
		}: {
			enrollmentId: string;
			topicNodeId: string;
			input: LaunchSkillProgressTopicInput;
		}) =>
			careerQuestClient.launchSkillProgressTopic(
				enrollmentId,
				topicNodeId,
				input,
			),
		onSuccess: (result, { enrollmentId }) => {
			if (result.missionId) {
				void queryClient.invalidateQueries({
					queryKey: ["learner", learnerId, "career-quest", enrollmentId],
				});
				void queryClient.invalidateQueries({
					queryKey: [
						"learner",
						learnerId,
						"scoring",
						enrollmentId,
						"skill-map",
					],
				});
			}
		},
	});
}

export function useGenerateMission() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			input,
		}: {
			enrollmentId: string;
			input: GenerateMissionInput;
		}) => careerQuestClient.generateMission(enrollmentId, input),
		onSuccess: (result, { enrollmentId }) => {
			if (result.generation.status === "completed") {
				void queryClient.invalidateQueries({
					queryKey: learnerKeys.careerQuestOverview(learnerId, enrollmentId),
				});
				void queryClient.invalidateQueries({
					queryKey: ["learner", learnerId, "career-quest", enrollmentId],
				});
				void queryClient.invalidateQueries({
					queryKey: [
						"learner",
						learnerId,
						"scoring",
						enrollmentId,
						"skill-map",
					],
				});
			}
		},
	});
}

export function useStartOrResumeMissionAttempt() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			missionId,
			input,
		}: {
			enrollmentId: string;
			missionId: string;
			input?: StartAttemptInput;
		}) =>
			careerQuestClient.startOrResumeAttempt(enrollmentId, missionId, input),
		onSuccess: (_result, { enrollmentId, missionId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestMission(
					learnerId,
					enrollmentId,
					missionId,
				),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestOverview(learnerId, enrollmentId),
			});
		},
	});
}

export function useSaveMissionDraft() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			attemptId,
			input,
		}: {
			enrollmentId: string;
			attemptId: string;
			missionId: string;
			input: SaveDraftInput;
		}) => careerQuestClient.saveDraft(enrollmentId, attemptId, input),
		onSuccess: (_attempt, { enrollmentId, attemptId, missionId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestOverview(learnerId, enrollmentId),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestMission(
					learnerId,
					enrollmentId,
					missionId,
				),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestAttempt(
					learnerId,
					enrollmentId,
					attemptId,
				),
			});
		},
	});
}

export function useRecordMissionAssistance() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			attemptId,
			input,
		}: {
			enrollmentId: string;
			attemptId: string;
			missionId: string;
			input: RecordAssistanceInput;
		}) => careerQuestClient.recordAssistance(enrollmentId, attemptId, input),
		onSuccess: (_res, { enrollmentId, attemptId, missionId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestMission(
					learnerId,
					enrollmentId,
					missionId,
				),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestAttempt(
					learnerId,
					enrollmentId,
					attemptId,
				),
			});
		},
	});
}

export function useCheckSimplerPractice() {
	return useMutation({
		mutationFn: ({
			enrollmentId,
			attemptId,
			input,
		}: {
			enrollmentId: string;
			attemptId: string;
			input: CheckSimplerPracticeInput;
		}) =>
			careerQuestClient.checkSimplerPractice(enrollmentId, attemptId, input),
	});
}

export function useEvaluateMissionChallenge() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			attemptId,
			challengeId,
			input,
		}: {
			enrollmentId: string;
			attemptId: string;
			missionId: string;
			challengeId: string;
			input: EvaluateChallengeInput;
		}) =>
			careerQuestClient.evaluateChallenge(
				enrollmentId,
				attemptId,
				challengeId,
				input,
			),
		onSuccess: (_res, { enrollmentId, attemptId, missionId }) => {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestMission(
					learnerId,
					enrollmentId,
					missionId,
				),
			});
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestAttempt(
					learnerId,
					enrollmentId,
					attemptId,
				),
			});
		},
	});
}

export function useSubmitMissionAttempt() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			attemptId,
			input,
		}: {
			enrollmentId: string;
			attemptId: string;
			input?: SubmitAttemptInput;
		}) => careerQuestClient.submitAttempt(enrollmentId, attemptId, input),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			}),
	});
}

export function useStartReviewMission() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			enrollmentId,
			reviewItemId,
		}: {
			enrollmentId: string;
			reviewItemId: string;
		}) => careerQuestClient.startReviewMission(enrollmentId, reviewItemId),
		onSuccess: (_res, { enrollmentId }) => {
			void queryClient.invalidateQueries({
				queryKey: ["learner", learnerId, "career-quest", enrollmentId],
			});
		},
	});
}

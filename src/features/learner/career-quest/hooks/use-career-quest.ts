"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	type CareerQuestOverviewContext,
	careerQuestClient,
} from "@/api/clients/learner/career-quest.client";
import type {
	AssistanceActionType,
	MissionResponse,
	MissionStage,
} from "@/api/contracts/learner/career-quest";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function useCareerQuestOverview(
	enabled = true,
	context?: CareerQuestOverviewContext,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestOverview(learnerId),
		queryFn: () => careerQuestClient.getOverview(context),
		enabled,
		retry: false,
	});
}

export function useSkillDetail(
	skillId: string,
	enabled = true,
	context?: CareerQuestOverviewContext,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestSkill(learnerId, skillId),
		queryFn: () => careerQuestClient.getSkillDetail(skillId, context),
		enabled: enabled && Boolean(skillId),
		retry: false,
	});
}

export function useChapterDetail(
	chapterId: string,
	enabled = true,
	context?: CareerQuestOverviewContext,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestChapter(learnerId, chapterId),
		queryFn: () => careerQuestClient.getChapterDetail(chapterId, context),
		enabled: enabled && Boolean(chapterId),
		retry: false,
	});
}

export function useMissionSession(
	missionId: string,
	enabled = true,
	context?: CareerQuestOverviewContext,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestMission(learnerId, missionId),
		queryFn: () => careerQuestClient.getMissionSession(missionId, context),
		enabled: enabled && Boolean(missionId),
		retry: false,
	});
}

export function useReviewQueue(
	enabled = true,
	context?: CareerQuestOverviewContext,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestReview(learnerId),
		queryFn: () => careerQuestClient.getReviewQueue(context),
		enabled,
		retry: false,
	});
}

export function useDailyQuest(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.dailyQuest(learnerId),
		queryFn: () => careerQuestClient.getDailyQuest(),
		enabled,
		retry: false,
	});
}

export function useStartOrResumeMissionAttempt() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: {
			missionId: string;
			mode?: "default" | "retry_equivalent" | "new_attempt";
			sprintTaskId?: string | null;
			reviewQueueItemId?: string | null;
		}) => careerQuestClient.startOrResumeAttempt(input),
		onSuccess: (_attempt, variables) =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestMission(
					learnerId,
					variables.missionId,
				),
			}),
	});
}

export function useSaveMissionDraft() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: {
			attemptId: string;
			missionId: string;
			currentStage?: MissionStage;
			responses?: Record<string, MissionResponse>;
			challengeIndex?: number;
		}) =>
			careerQuestClient.saveDraft({
				attemptId: input.attemptId,
				currentStage: input.currentStage,
				responses: input.responses,
				challengeIndex: input.challengeIndex,
			}),
		onSuccess: (_attempt, variables) => {
			queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestMission(
					learnerId,
					variables.missionId,
				),
			});
			queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestOverview(learnerId),
			});
		},
	});
}

export function useRecordMissionAssistance() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: {
			attemptId: string;
			missionId: string;
			type: AssistanceActionType;
			challengeId?: string | null;
		}) =>
			careerQuestClient.recordAssistance({
				attemptId: input.attemptId,
				type: input.type,
				challengeId: input.challengeId,
			}),
		onSuccess: (_attempt, variables) =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestMission(
					learnerId,
					variables.missionId,
				),
			}),
	});
}

export function useEvaluateMissionChallenge() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: {
			attemptId: string;
			missionId: string;
			challengeId: string;
			response: MissionResponse;
			challengeIndex?: number;
		}) =>
			careerQuestClient.evaluateChallenge({
				attemptId: input.attemptId,
				challengeId: input.challengeId,
				response: input.response,
				challengeIndex: input.challengeIndex,
			}),
		onSuccess: (_attempt, variables) =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.careerQuestMission(
					learnerId,
					variables.missionId,
				),
			}),
	});
}

export function useSubmitMissionAttempt() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: {
			attemptId: string;
			responses: Record<string, MissionResponse>;
			idempotencyKey?: string;
		}) => careerQuestClient.submitAttempt(input),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			}),
	});
}

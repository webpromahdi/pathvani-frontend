"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/hooks/use-learner-queries";
import { unwrap } from "@/services/api-client";
import { careerQuestService } from "@/services/learner/career-quest-service";
import type {
	AssistanceActionType,
	MissionResponse,
	MissionStage,
} from "@/types/career-quest";

export function useCareerQuestOverview(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestOverview(learnerId),
		queryFn: () => unwrap(careerQuestService.getOverview()),
		enabled,
		retry: false,
	});
}

export function useSkillDetail(skillId: string, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestSkill(learnerId, skillId),
		queryFn: () => unwrap(careerQuestService.getSkillDetail(skillId)),
		enabled: enabled && Boolean(skillId),
		retry: false,
	});
}

export function useChapterDetail(chapterId: string, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestChapter(learnerId, chapterId),
		queryFn: () => unwrap(careerQuestService.getChapterDetail(chapterId)),
		enabled: enabled && Boolean(chapterId),
		retry: false,
	});
}

export function useMissionSession(missionId: string, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestMission(learnerId, missionId),
		queryFn: () => unwrap(careerQuestService.getMissionSession(missionId)),
		enabled: enabled && Boolean(missionId),
		retry: false,
	});
}

export function useReviewQueue(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.careerQuestReview(learnerId),
		queryFn: () => unwrap(careerQuestService.getReviewQueue()),
		enabled,
		retry: false,
	});
}

export function useDailyQuest(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.dailyQuest(learnerId),
		queryFn: () => unwrap(careerQuestService.getDailyQuest()),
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
		}) => unwrap(careerQuestService.startOrResumeAttempt(input)),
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
			unwrap(
				careerQuestService.saveDraft({
					attemptId: input.attemptId,
					currentStage: input.currentStage,
					responses: input.responses,
					challengeIndex: input.challengeIndex,
				}),
			),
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
			unwrap(
				careerQuestService.recordAssistance({
					attemptId: input.attemptId,
					type: input.type,
					challengeId: input.challengeId,
				}),
			),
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
		}) => unwrap(careerQuestService.submitAttempt(input)),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			}),
	});
}

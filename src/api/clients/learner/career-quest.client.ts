import type { ApiResponse } from "@/api/contracts/api";
import type {
	AssistanceActionType,
	CareerQuestOverviewResponse,
	ChapterDetailResponse,
	DailyQuestSummary,
	MissionAttempt,
	MissionResponse,
	MissionSessionResponse,
	MissionStage,
	SkillDetailResponse,
} from "@/api/contracts/learner/career-quest";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type { LearnerStage } from "@/api/contracts/learner/learner";
import { httpRequest, unwrapEnvelope } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import {
	findChapterById,
	findMissionById,
	findSkillById,
	getAllStaticChapterIds,
	getAllStaticMissionIds,
	getAllStaticSkillIds,
} from "@/mocks/data/career-quest";
import { careerQuestService } from "@/mocks/handlers/learner/career-quest.handler";

export interface CareerQuestOverviewContext {
	enrollment?: Enrollment | null;
	stage?: LearnerStage | null;
	careerTrackTitle?: string | null;
}

type Unwrapped<T> = T extends Promise<ApiResponse<infer D>> ? D : never;
export type ReviewQueuePayload = Unwrapped<
	ReturnType<typeof careerQuestService.getReviewQueue>
>;

export const careerQuestClient = {
	getOverview: (
		context?: CareerQuestOverviewContext,
	): Promise<CareerQuestOverviewResponse> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.getOverview(context))
			: httpRequest<CareerQuestOverviewResponse>("/api/v1/career-quest"),

	getSkillDetail: (
		skillId: string,
		context?: CareerQuestOverviewContext,
	): Promise<SkillDetailResponse> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.getSkillDetail(skillId, context))
			: httpRequest<SkillDetailResponse>(
					`/api/v1/career-quest/skills/${encodeURIComponent(skillId)}`,
				),

	getChapterDetail: (
		chapterId: string,
		context?: CareerQuestOverviewContext,
	): Promise<ChapterDetailResponse> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.getChapterDetail(chapterId, context))
			: httpRequest<ChapterDetailResponse>(
					`/api/v1/career-quest/chapters/${encodeURIComponent(chapterId)}`,
				),

	getMissionSession: (
		missionId: string,
		context?: CareerQuestOverviewContext,
	): Promise<MissionSessionResponse> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.getMissionSession(missionId, context))
			: httpRequest<MissionSessionResponse>(
					`/api/v1/career-quest/missions/${encodeURIComponent(missionId)}`,
				),

	startOrResumeAttempt: (input: {
		missionId: string;
		mode?: "default" | "retry_equivalent" | "new_attempt";
		sprintTaskId?: string | null;
		reviewQueueItemId?: string | null;
	}): Promise<MissionAttempt> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.startOrResumeAttempt(input))
			: httpRequest<MissionAttempt>(
					`/api/v1/career-quest/missions/${encodeURIComponent(input.missionId)}/attempts`,
					{ method: "POST", body: input },
				),

	saveDraft: (input: {
		attemptId: string;
		currentStage?: MissionStage;
		responses?: Record<string, MissionResponse>;
		challengeIndex?: number;
	}): Promise<MissionAttempt> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.saveDraft(input))
			: httpRequest<MissionAttempt>(
					`/api/v1/career-quest/attempts/${encodeURIComponent(input.attemptId)}/draft`,
					{ method: "PATCH", body: input },
				),

	recordAssistance: (input: {
		attemptId: string;
		type: AssistanceActionType;
		challengeId?: string | null;
	}): Promise<MissionAttempt> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.recordAssistance(input))
			: httpRequest<MissionAttempt>(
					`/api/v1/career-quest/attempts/${encodeURIComponent(input.attemptId)}/assistance`,
					{ method: "POST", body: input },
				),

	evaluateChallenge: (input: {
		attemptId: string;
		challengeId: string;
		response: MissionResponse;
		challengeIndex?: number;
	}): Promise<MissionAttempt> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.evaluateChallenge(input))
			: httpRequest<MissionAttempt>(
					`/api/v1/career-quest/attempts/${encodeURIComponent(input.attemptId)}/challenges/${encodeURIComponent(input.challengeId)}/evaluate`,
					{ method: "POST", body: input },
				),

	submitAttempt: (input: {
		attemptId: string;
		responses: Record<string, MissionResponse>;
		idempotencyKey?: string;
	}): Promise<MissionAttempt> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.submitAttempt(input))
			: httpRequest<MissionAttempt>(
					`/api/v1/career-quest/attempts/${encodeURIComponent(input.attemptId)}/submit`,
					{ method: "POST", body: input },
				),

	getDailyQuest: (): Promise<DailyQuestSummary> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.getDailyQuest())
			: httpRequest<DailyQuestSummary>("/api/v1/career-quest/daily"),

	getReviewQueue: (
		context?: CareerQuestOverviewContext,
	): Promise<ReviewQueuePayload> =>
		isMockMode
			? unwrapEnvelope(careerQuestService.getReviewQueue(context))
			: httpRequest<ReviewQueuePayload>("/api/v1/career-quest/review-queue"),

	getStaticSkillIds: (): string[] => (isMockMode ? getAllStaticSkillIds() : []),
	getSkillMetaTitle: (skillId: string): string | null => {
		if (!isMockMode) return null;
		const found = findSkillById(skillId);
		return found ? `${found.skill.name} · Career Quest` : null;
	},

	getStaticChapterIds: (): string[] =>
		isMockMode ? getAllStaticChapterIds() : [],
	getChapterMetaTitle: (chapterId: string): string | null => {
		if (!isMockMode) return null;
		const found = findChapterById(chapterId);
		return found ? `${found.chapter.title} · Career Quest` : null;
	},

	getStaticMissionIds: (): string[] =>
		isMockMode ? getAllStaticMissionIds() : [],
	getMissionMetaTitle: (missionId: string): string | null => {
		if (!isMockMode) return null;
		const mission = findMissionById(missionId);
		return mission?.title ?? null;
	},
};

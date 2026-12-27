import type { LearnerSafeMission } from "@/api/contracts/learner/career-quest";

export type SkillProgressStatus =
	| "not_assessed"
	| "needs_improvement"
	| "developing"
	| "proficient"
	| "mastered";

export type SkillProgressFilterValue = SkillProgressStatus | "all";

export type SkillProgressFreshness = "fresh" | "cooling" | "decayed";

export type SkillTopicActionType = "review" | "practice" | "explore";

export interface SkillProgressTopic {
	id: string;
	name: string;
	status: SkillProgressStatus;
	actionType: SkillTopicActionType;
	missionId: string;
	estimatedMinutes: number;
}

export interface AssessedSkillProgressItem {
	id: string;
	name: string;
	status: Exclude<SkillProgressStatus, "not_assessed">;
	masteryPercent: number;
	lastPracticedLabel: string;
	freshnessStatus: SkillProgressFreshness;
	topics: SkillProgressTopic[];
}

export interface UnassessedSkillProgressItem {
	id: string;
	name: string;
	status: "not_assessed";
	masteryPercent: null;
	lastPracticedLabel: null;
	freshnessStatus: null;
	topics: SkillProgressTopic[];
}

export type SkillProgressItem =
	| AssessedSkillProgressItem
	| UnassessedSkillProgressItem;

export interface RecommendedNextItem {
	id: string;
	skillId: string;
	topicId: string;
	title: string;
	reason: string;
	estimatedMinutes: number;
	ctaLabel: string;
	actionType: SkillTopicActionType;
	missionId: string;
}

export interface SkillProgressData {
	careerTrackName: string;
	recommendedNext: RecommendedNextItem | null;
	skills: SkillProgressItem[];
}

export interface LocalMissionChallengeEvaluationMeta {
	challengeId: string;
	correctOptionId: string;
	hintText: string;
	workedExampleText: string;
	correctExplanation: string;
	incorrectExplanation: string;
	takeawayTip: string;
}

export interface LocalSkillProgressMissionDefinition {
	mission: LearnerSafeMission;
	actionType: SkillTopicActionType;
	nextMission: {
		id: string;
		title: string;
		estimatedMinutes: number;
	} | null;
	challengeMeta: Record<string, LocalMissionChallengeEvaluationMeta>;
}

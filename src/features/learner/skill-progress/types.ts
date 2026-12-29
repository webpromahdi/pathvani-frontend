import type {
	EffectiveFreshnessStatus,
	RecommendedNextReasonSource,
	SkillFreshnessStatus,
	SkillProficiencyStatus,
	SkillProgressSummaryCounts,
	SkillTopicActionType,
} from "@/api/contracts/learner/scoring";

export type SkillProgressStatus = SkillProficiencyStatus;
export type SkillProgressFilterValue = SkillProgressStatus | "all";
export type SkillProgressFreshness = SkillFreshnessStatus;
export type {
	EffectiveFreshnessStatus,
	RecommendedNextReasonSource,
	SkillProgressSummaryCounts,
	SkillTopicActionType,
};

export interface SkillProgressTopic {
	id: string;
	name: string;
	status: SkillProgressStatus;
	masteryPercent: number | null;
	actionType: SkillTopicActionType;
	missionId: string | null;
	reviewItemId: string | null;
	estimatedMinutes: number;
	dueReviewsCount: number;
	weakConceptNames: string[];
	requiresGeneration: boolean;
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
	skillName: string;
	topicId: string;
	topicName: string;
	title: string;
	reason: string;
	reasonSource: RecommendedNextReasonSource;
	estimatedMinutes: number;
	ctaLabel: string;
	actionType: SkillTopicActionType;
	missionId: string | null;
	reviewItemId: string | null;
	requiresGeneration: boolean;
}

export interface SkillProgressData {
	careerTrackName: string;
	summary: SkillProgressSummaryCounts;
	recommendedNext: RecommendedNextItem | null;
	skills: SkillProgressItem[];
}

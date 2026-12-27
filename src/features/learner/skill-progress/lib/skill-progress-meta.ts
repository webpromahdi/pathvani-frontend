import { LEARNER_ROUTES } from "@/config/routes";
import type {
	SkillProgressFilterValue,
	SkillProgressFreshness,
	SkillProgressItem,
	SkillProgressStatus,
	SkillTopicActionType,
} from "@/features/learner/skill-progress/types";

export const SKILL_STATUS_META: Record<
	SkillProgressStatus,
	{
		label: string;
		dotClass: string;
	}
> = {
	needs_improvement: {
		label: "Needs improvement",
		dotClass: "bg-highlight",
	},
	developing: {
		label: "Developing",
		dotClass: "bg-warning",
	},
	proficient: {
		label: "Proficient",
		dotClass: "bg-chart-5",
	},
	mastered: {
		label: "Mastered",
		dotClass: "bg-success",
	},
	not_assessed: {
		label: "Not assessed",
		dotClass: "bg-muted-foreground/50",
	},
};

export const SKILL_FILTER_OPTIONS: ReadonlyArray<{
	value: SkillProgressFilterValue;
	label: string;
}> = [
	{ value: "all", label: "All statuses" },
	{ value: "needs_improvement", label: "Needs improvement" },
	{ value: "developing", label: "Developing" },
	{ value: "proficient", label: "Proficient" },
	{ value: "mastered", label: "Mastered" },
	{ value: "not_assessed", label: "Not assessed" },
];

export const SKILL_FRESHNESS_LABELS: Record<SkillProgressFreshness, string> = {
	fresh: "Fresh",
	cooling: "Cooling",
	decayed: "Needs refresh",
};

export const TOPIC_ACTION_LABELS: Record<SkillTopicActionType, string> = {
	review: "Review",
	practice: "Practice",
	explore: "Explore",
};

export interface SkillProgressSummary {
	totalCount: number;
	assessedCount: number;
	needsImprovementCount: number;
	notAssessedCount: number;
	segments: string[];
}

export function getSkillProgressSummary(
	skills: readonly SkillProgressItem[],
): SkillProgressSummary {
	const totalCount = skills.length;
	const notAssessedCount = skills.filter(
		(skill) => skill.status === "not_assessed",
	).length;
	const assessedCount = totalCount - notAssessedCount;
	const needsImprovementCount = skills.filter(
		(skill) => skill.status === "needs_improvement",
	).length;

	const segments: string[] = [
		`${assessedCount} of ${totalCount} skills assessed`,
	];
	if (needsImprovementCount > 0) {
		segments.push(`${needsImprovementCount} needs improvement`);
	}
	if (notAssessedCount > 0) {
		segments.push(`${notAssessedCount} not assessed`);
	}

	return {
		totalCount,
		assessedCount,
		needsImprovementCount,
		notAssessedCount,
		segments,
	};
}

export function getSkillProgressMissionHref(
	missionId: string,
	actionType: SkillTopicActionType,
): string {
	return `${LEARNER_ROUTES.careerQuestMission(missionId)}?from=skill-progress&mode=${actionType}`;
}

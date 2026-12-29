import type {
	SkillMapResponse,
	SkillProgressSummaryCounts,
} from "@/api/contracts/learner/scoring";
import { LEARNER_ROUTES } from "@/config/routes";
import type {
	RecommendedNextItem,
	SkillProgressData,
	SkillProgressFilterValue,
	SkillProgressFreshness,
	SkillProgressItem,
	SkillProgressStatus,
	SkillTopicActionType,
} from "@/features/learner/skill-progress/types";
import {
	diffCalendarDays,
	formatDhakaDateDayMonthYear,
	toDhakaDateString,
} from "@/lib/dhaka-date";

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
	suspended: "Freshness paused",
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

export function buildSkillProgressSummarySegments(
	summary: SkillProgressSummaryCounts,
): SkillProgressSummary {
	const segments: string[] = [
		`${summary.assessedSkillsCount} of ${summary.totalSkillsCount} skills assessed`,
	];
	if (summary.needsImprovementCount > 0) {
		segments.push(`${summary.needsImprovementCount} needs improvement`);
	}
	if (summary.notAssessedCount > 0) {
		segments.push(`${summary.notAssessedCount} not assessed`);
	}

	return {
		totalCount: summary.totalSkillsCount,
		assessedCount: summary.assessedSkillsCount,
		needsImprovementCount: summary.needsImprovementCount,
		notAssessedCount: summary.notAssessedCount,
		segments,
	};
}

/**
 * Formats an ISO timestamp into a concise Asia/Dhaka relative label
 * ("Practiced today", "Practiced yesterday", "Practiced 4 days ago", or Dhaka date).
 */
export function formatLastPracticedLabel(
	lastPracticedAt: string | null,
	todayDhaka: string = toDhakaDateString(),
): string {
	if (!lastPracticedAt) return "Assessed from Skill Test";
	const practicedDate = toDhakaDateString(lastPracticedAt);
	const daysAgo = diffCalendarDays(practicedDate, todayDhaka);
	if (daysAgo <= 0) return "Practiced today";
	if (daysAgo === 1) return "Practiced yesterday";
	if (daysAgo < 30) return `Practiced ${daysAgo} days ago`;
	return `Practiced ${formatDhakaDateDayMonthYear(lastPracticedAt)}`;
}

export function mapSkillMapToSkillProgressData(
	skillMap: SkillMapResponse,
	todayDhaka: string = toDhakaDateString(),
): SkillProgressData {
	const skills: SkillProgressItem[] = skillMap.skills.map((skill) => {
		const topics = skill.chapters.map((chapter) => ({
			id: chapter.chapterNodeId,
			name: chapter.name,
			status: chapter.status,
			masteryPercent: chapter.masteryPercent,
			actionType: chapter.actionType,
			missionId: chapter.missionId,
			reviewItemId: chapter.reviewItemId,
			estimatedMinutes: chapter.estimatedMinutes,
			dueReviewsCount: chapter.dueReviewsCount,
			weakConceptNames: chapter.weakConceptNames,
			requiresGeneration: chapter.requiresGeneration,
		}));

		if (skill.status === "not_assessed") {
			return {
				id: skill.skillNodeId,
				name: skill.name,
				status: "not_assessed",
				masteryPercent: null,
				lastPracticedLabel: null,
				freshnessStatus: null,
				topics,
			};
		}

		return {
			id: skill.skillNodeId,
			name: skill.name,
			status: skill.status,
			masteryPercent:
				skill.masteryPercent !== null
					? skill.masteryPercent
					: Math.round(skill.masteryScore),
			lastPracticedLabel: formatLastPracticedLabel(
				skill.lastPracticedAt,
				todayDhaka,
			),
			freshnessStatus: skill.effectiveFreshnessStatus ?? skill.freshnessStatus,
			topics,
		};
	});

	const rec = skillMap.recommendedNext;
	const recommendedNext: RecommendedNextItem | null = rec
		? {
				id: rec.id,
				skillId: rec.skillNodeId,
				skillName: rec.skillName,
				topicId: rec.topicNodeId,
				topicName: rec.topicName,
				title: rec.title,
				reason: rec.reason,
				reasonSource: rec.reasonSource,
				estimatedMinutes: rec.estimatedMinutes,
				ctaLabel: rec.ctaLabel,
				actionType: rec.actionType,
				missionId: rec.missionId,
				reviewItemId: rec.reviewItemId,
				requiresGeneration: rec.requiresGeneration,
			}
		: null;

	return {
		careerTrackName: skillMap.careerTrackName,
		summary: skillMap.summary,
		recommendedNext,
		skills,
	};
}

export function getSkillProgressMissionHref(
	missionId: string,
	actionType: SkillTopicActionType,
	reviewItemId?: string | null,
): string {
	const params = new URLSearchParams({
		from: "skill-progress",
		mode: actionType,
	});
	if (reviewItemId) {
		params.set("reviewId", reviewItemId);
	}
	return `${LEARNER_ROUTES.careerQuestMission(missionId)}?${params.toString()}`;
}

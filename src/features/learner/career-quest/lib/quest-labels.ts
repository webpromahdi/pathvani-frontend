import type {
	ChallengeResponseMode,
	ChallengeType,
	DifficultyLevel,
	MissionProgressStatus,
	MissionStage,
	MissionType,
	ReviewQueueSource,
} from "@/api/contracts/learner/career-quest";
import type { SkillProficiencyStatus } from "@/api/contracts/learner/scoring";

export const missionTypeLabels: Record<MissionType, string> = {
	standard: "Quest Mission",
	chapter_checkpoint: "Chapter Checkpoint",
	daily_quest: "Daily Quest",
	review: "Targeted Review",
	diagnostic: "Skill Test",
};

export const difficultyLabels: Record<DifficultyLevel, string> = {
	beginner: "Foundational",
	intermediate: "Intermediate",
	advanced: "Advanced",
};

export const challengeTypeLabels: Record<ChallengeType, string> = {
	mcq: "Multiple choice",
	definition: "Technical definition",
	comparison: "Conceptual comparison",
	conceptual: "Conceptual understanding",
	reasoning: "Technical reasoning",
	code_analysis: "Code analysis",
	debugging: "Debugging",
	scenario_based: "Role scenario",
	follow_up: "Follow-up reasoning",
	practical: "Practical response",
};

export const challengeResponseModeLabels: Record<
	ChallengeResponseMode,
	string
> = {
	single_choice: "Single answer",
	multiple_choice: "Multiple answers",
	text: "Written response",
	code_response: "Code response",
};

export const missionStageLabels: Record<MissionStage, string> = {
	brief: "Brief",
	discover: "Discover",
	challenge: "Challenge",
	feedback: "Feedback",
	summary: "Summary",
};

export const missionProgressLabels: Record<MissionProgressStatus, string> = {
	completed: "Completed",
	in_progress: "In progress",
	available: "Available",
	review_recommended: "Review recommended",
	locked: "Locked",
};

export const reviewSourceLabels: Record<ReviewQueueSource, string> = {
	diagnostic: "From your Skill Test",
	quest_mission: "From Quest Mission",
	chapter_checkpoint: "From Chapter Checkpoint",
	peer_interview: "From Peer Interview",
	mentor_interview: "From Mentor Interview",
};

export const skillStatusLabels: Record<SkillProficiencyStatus, string> = {
	mastered: "Mastered",
	proficient: "Proficient",
	developing: "Developing",
	needs_improvement: "Needs improvement",
	not_assessed: "Not assessed",
};

export const skillStatusStyles: Record<
	SkillProficiencyStatus,
	{ dotClass: string; pillClass: string; textClass: string }
> = {
	mastered: {
		dotClass: "bg-success",
		pillClass: "bg-success/10 text-success",
		textClass: "text-success",
	},
	proficient: {
		dotClass: "bg-chart-5",
		pillClass: "bg-chart-5/12 text-chart-5",
		textClass: "text-chart-5",
	},
	developing: {
		dotClass: "bg-primary",
		pillClass: "bg-secondary text-primary",
		textClass: "text-primary",
	},
	needs_improvement: {
		dotClass: "bg-highlight-strong",
		pillClass: "bg-highlight/10 text-highlight-strong",
		textClass: "text-highlight-strong",
	},
	not_assessed: {
		dotClass: "bg-muted-foreground/50",
		pillClass: "bg-muted text-muted-foreground",
		textClass: "text-muted-foreground",
	},
};

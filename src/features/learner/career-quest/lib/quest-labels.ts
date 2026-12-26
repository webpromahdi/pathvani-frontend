import type {
	ChallengeResponseMode,
	ChallengeType,
	DifficultyLevel,
	MissionDisplayStatus,
	MissionGenerationStatus,
	MissionStage,
	MissionType,
	ReviewQueueSource,
} from "@/api/contracts/learner/career-quest";
import type {
	SkillFreshnessStatus,
	SkillProficiencyStatus,
} from "@/api/contracts/learner/scoring";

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

export const missionStatusLabels: Record<MissionDisplayStatus, string> = {
	passed: "Completed",
	completed: "Attempted",
	in_progress: "In progress",
	available: "Available",
	failed: "Retry recommended",
	locked: "Locked",
};

export const generationStatusLabels: Record<MissionGenerationStatus, string> = {
	queued: "Queued for generation",
	planning: "Planning mission objectives",
	retrieving: "Retrieving Role Knowledge Pack evidence",
	generating: "Authoring concept lesson & challenges",
	validating: "Validating technical accuracy",
	completed: "Mission ready",
	failed: "Generation failed",
};

export const reviewSourceLabels: Record<ReviewQueueSource, string> = {
	diagnostic: "From your Skill Test",
	quest_mission: "From Quest Mission",
	chapter_checkpoint: "From Chapter Checkpoint",
	skill_freshness: "Skill freshness refresh",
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

export const freshnessStatusLabels: Record<SkillFreshnessStatus, string> = {
	fresh: "Fresh",
	cooling: "Cooling",
	decayed: "Needs refresh",
	suspended: "Decay paused",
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

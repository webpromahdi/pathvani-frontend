import type {
	ChallengeType,
	DifficultyLevel,
	MissionProgressStatus,
	MissionStage,
	MissionType,
} from "@/api/contracts/learner/career-quest";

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

export const missionStageLabels: Record<MissionStage, string> = {
	brief: "Mission Brief",
	discover: "Discover the Concept",
	challenge: "Interactive Challenge",
	feedback: "Immediate Feedback",
	summary: "Progress & Next Step",
};

export const missionProgressLabels: Record<MissionProgressStatus, string> = {
	completed: "Completed",
	in_progress: "In progress",
	available: "Available",
	review_recommended: "Review recommended",
	locked: "Locked",
};

import type {
	ChallengeResponseMode,
	DifficultyLevel,
	MissionGenerationStatus,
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

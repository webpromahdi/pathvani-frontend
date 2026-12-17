import type { CodeSnippet } from "@/api/contracts/assessment";

/** Aligned with backend `missionTypeEnum` (`src/db/schema/quest-mission.ts`). */
export type MissionType =
	| "standard"
	| "chapter_checkpoint"
	| "daily_quest"
	| "review"
	| "diagnostic";

/** Aligned with backend `difficultyEnum`. */
export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

/** Aligned with backend `contentReviewStatusEnum`. */
export type ContentReviewStatus =
	| "draft"
	| "reviewed"
	| "approved"
	| "archived";

/** Aligned with backend `attemptStatusEnum`. */
export type AttemptStatus = "in_progress" | "submitted" | "evaluated";

/** Unified Quest Mission player stages (Doc §4.5). */
export type MissionStage =
	| "brief"
	| "discover"
	| "challenge"
	| "feedback"
	| "summary";

/** Aligned with backend `questChallengeJsonSchema.challengeType`. */
export type ChallengeType =
	| "definition"
	| "comparison"
	| "conceptual"
	| "reasoning"
	| "code_analysis"
	| "debugging"
	| "scenario_based"
	| "follow_up"
	| "practical"
	| "mcq";

export type ChallengeResponseMode = "single_choice" | "text" | "code_response";

export interface ChallengeOption {
	id: string;
	label: string;
}

export interface ChallengeConceptCriterion {
	label: string;
	/** Equivalent technical terms/stems recognized by the deterministic prototype evaluator. */
	signals: string[];
}

export interface SimplerPracticeExercise {
	prompt: string;
	options: ChallengeOption[];
	correctOptionId: string;
	explanation: string;
}

export interface EquivalentRetryVariant {
	prompt: string;
	scenario?: string;
	code?: CodeSnippet;
	options?: ChallengeOption[];
	correctOptionId?: string;
	referenceAnswer: string;
	requiredConcepts: string[];
	conceptCriteria: ChallengeConceptCriterion[];
}

/**
 * Challenge definition extending backend `questChallengeJsonSchema` with structured
 * UI fields and deterministic prototype evaluation metadata.
 */
export interface Challenge {
	id: string;
	challengeType: ChallengeType;
	responseMode: ChallengeResponseMode;
	prompt: string;
	scenario?: string;
	code?: CodeSnippet;
	codeStarter?: string;
	codeLanguage?: string;
	options?: ChallengeOption[];
	correctOptionId?: string;
	placeholder?: string;
	minWords?: number;
	maxLength?: number;
	referenceAnswer: string;
	requiredConcepts: string[];
	conceptCriteria: ChallengeConceptCriterion[];
	commonMisconceptions: string[];
	hint?: string;
	workedExample?: string;
	simplerPractice?: SimplerPracticeExercise;
	retryVariant?: EquivalentRetryVariant;
	followUpQuestions: string[];
	maxPoints: number;
}

export interface LearningDiagramStep {
	label: string;
	detail: string;
}

export interface DiscoverStageContent {
	definition: string;
	keyPrinciples: string[];
	terminology: Array<{ term: string; meaning: string }>;
	example?: string;
	codeExample?: CodeSnippet;
	diagram?: {
		title: string;
		steps: LearningDiagramStep[];
	};
	commonMisconceptions: string[];
	whenUsed?: string;
	interviewAngle?: string;
	recommendedResources: Array<{ title: string; url: string }>;
}

/** Aligned with backend `questMissionContentJsonSchema`. */
export interface QuestMissionContent {
	missionBrief: string;
	workplaceContext: string;
	expectedOutcome: string;
	discoverStage?: DiscoverStageContent;
	challenges: Challenge[];
	scoringGuideRef: string;
	technicalVersion: string;
}

export interface QuestMission {
	id: string;
	careerTrackSlug: string;
	packId: string;
	packVersion: string;
	skillId: string;
	skillName: string;
	chapterId: string;
	chapterTitle: string;
	conceptId: string;
	conceptName: string;
	batchId?: string | null;
	missionType: MissionType;
	difficulty: DifficultyLevel;
	title: string;
	questDate?: string | null;
	contentVersion: string;
	reviewStatus: ContentReviewStatus;
	estimatedMinutes: number;
	order: number;
	passThreshold: number;
	maxPoints: number;
	maxXp: number;
	/** Independent checkpoints restrict hints/worked examples during scoring-critical attempts. */
	restrictsAssistanceDuringAttempt: boolean;
	prerequisiteChapterId?: string | null;
	content: QuestMissionContent;
}

export type AssistanceActionType =
	| "back_to_discover"
	| "hint"
	| "review"
	| "worked_example"
	| "simpler_practice"
	| "equivalent_retry";

export interface AssistanceEvent {
	id: string;
	attemptId: string;
	missionId: string;
	challengeId?: string | null;
	type: AssistanceActionType;
	recordedAt: string;
	affectsIndependence: boolean;
}

export interface MissionResponse {
	challengeId: string;
	responseType: ChallengeResponseMode;
	optionId?: string;
	text?: string;
	updatedAt: string;
}

export interface ChallengeEvaluationDetail {
	challengeId: string;
	prompt: string;
	challengeType: ChallengeType;
	score: number;
	maxPoints: number;
	passed: boolean;
	correctlyExplained: string[];
	missingOrIncorrect: string[];
	referenceExplanation: string;
}

/** Aligned with backend `attemptEvaluationJsonSchema` plus explicit prototype/evidence flags. */
export interface AssessmentFeedback {
	score: number;
	passed: boolean;
	technicalAccuracyLabel:
		| "Strong understanding"
		| "Proficient"
		| "Developing"
		| "Needs revision";
	correctlyExplained: string[];
	missingOrIncorrect: string[];
	strength: string;
	improvementPoint: string;
	referenceExplanation: string;
	recommendedAction: string;
	isPrototypeSimulated: true;
	isIndependentEvidence: boolean;
	isScoringEligible: boolean;
	evidenceStatusLabel: string;
	perChallenge: ChallengeEvaluationDetail[];
}

/** Aligned with backend `missionAttempts` table. */
export interface MissionAttempt {
	id: string;
	enrollmentId: string;
	userId: string;
	missionId: string;
	packId: string;
	packVersion: string;
	attemptNumber: number;
	status: AttemptStatus;
	currentStage: MissionStage;
	savedState: {
		challengeIndex?: number;
		simplerPracticeCompletedIds?: string[];
		revealedHintChallengeIds?: string[];
		revealedWorkedExampleChallengeIds?: string[];
		sprintTaskId?: string | null;
		reviewQueueItemId?: string | null;
	};
	responses: Record<string, MissionResponse>;
	usedHint: boolean;
	usedWorkedExample: boolean;
	usedReview: boolean;
	usedSimplerPractice: boolean;
	isEquivalentRetry: boolean;
	assistanceEvents: AssistanceEvent[];
	isIndependent: boolean;
	isScoringEligible: boolean;
	score: number | null;
	passed: boolean;
	xpAwarded: number;
	xpCapNote?: string | null;
	aiEvaluation: AssessmentFeedback | null;
	startedAt: string;
	lastSavedAt: string;
	submittedAt: string | null;
	submissionIdempotencyKey?: string | null;
}

export type MissionProgressStatus =
	| "completed"
	| "in_progress"
	| "available"
	| "review_recommended"
	| "locked";

export interface MissionProgress {
	missionId: string;
	status: MissionProgressStatus;
	lockReason?: string | null;
	bestScore: number | null;
	bestIndependentScore: number | null;
	attemptsCount: number;
	hasDraft: boolean;
	latestAttemptId: string | null;
	lastAttemptedAt: string | null;
	passedIndependent: boolean;
	assistedOnlyCompleted: boolean;
}

export interface ChapterCheckpoint {
	mission: QuestMission;
	chapterId: string;
	chapterTitle: string;
	skillId: string;
	isRequired: boolean;
	passed: boolean;
	status: MissionProgressStatus;
	attemptsUsedThisWeek: number;
	maxAttemptsPerWeek: number;
	canAttemptNow: boolean;
	latestAttempt: MissionAttempt | null;
	bestIndependentScore: number | null;
	recommendedReviewMissionIds: string[];
}

export type ReviewQueueSource =
	| "diagnostic"
	| "quest_mission"
	| "chapter_checkpoint"
	| "peer_interview"
	| "mentor_interview";

export type ReviewQueueStatus = "due" | "upcoming" | "completed";

export interface ReviewHistoryEntry {
	id: string;
	reviewedAt: string;
	attemptId: string;
	score: number;
	passed: boolean;
	isIndependent: boolean;
	nextIntervalDays: number;
}

export interface ReviewQueueItem {
	id: string;
	conceptId: string;
	conceptName: string;
	skillId: string;
	skillName: string;
	chapterId: string;
	chapterTitle: string;
	missionId: string;
	reason: string;
	source: ReviewQueueSource;
	scheduledFor: string;
	status: ReviewQueueStatus;
	intervalDays: number;
	consecutivePasses: number;
	lastReviewedAt: string | null;
	history: ReviewHistoryEntry[];
}

export interface TrackConceptDefinition {
	id: string;
	slug: string;
	name: string;
	description: string;
}

export interface TrackChapterDefinition {
	id: string;
	slug: string;
	skillId: string;
	title: string;
	description: string;
	objectives: string[];
	order: number;
	isCheckpointRequired: boolean;
	prerequisiteChapterId?: string | null;
	concepts: TrackConceptDefinition[];
}

export interface TrackSkillDefinition {
	id: string;
	slug: string;
	name: string;
	summary: string;
	weight: number;
	isMustHave: boolean;
	order: number;
	chapters: TrackChapterDefinition[];
}

export interface RoleKnowledgePackMetadata {
	packId: string;
	careerTrackSlug: string;
	careerTrackName: string;
	version: string;
	scoringGuideRef: string;
	ragIndexRef: string;
	skills: TrackSkillDefinition[];
}

export interface DailyQuestSummary {
	dateDhaka: string;
	batchCode: string | null;
	batchName: string | null;
	mission: QuestMission;
	latestAttempt: MissionAttempt | null;
	completedToday: boolean;
	shareSummaryText: string | null;
}

export interface ChapterOverviewRow {
	chapter: TrackChapterDefinition;
	totalMissions: number;
	completedMissions: number;
	hasInProgress: boolean;
	checkpoint: ChapterCheckpoint | null;
	isLocked: boolean;
	lockReason: string | null;
	nextMissionId: string | null;
}

export interface SkillOverviewRow {
	skill: TrackSkillDefinition;
	proficiencyStatus:
		| "not_assessed"
		| "needs_improvement"
		| "developing"
		| "proficient"
		| "mastered";
	masteryScore: number;
	freshnessFactor: number;
	totalMissions: number;
	completedMissions: number;
	requiredCheckpointsTotal: number;
	requiredCheckpointsPassed: number;
	isCurrentFocus: boolean;
	chapters: ChapterOverviewRow[];
}

export interface CareerQuestOverviewResponse {
	careerTrackSlug: string;
	careerTrackName: string;
	packId: string;
	packVersion: string;
	accessState: {
		accessTier: "free" | "paid_pass";
		hasActivePaidPass: boolean;
		isPassExpired: boolean;
		passExpiresAt: string | null;
	};
	currentObjective: string;
	recommendedMission: {
		mission: QuestMission;
		progress: MissionProgress;
		reason: string;
	} | null;
	summary: {
		completedMissions: number;
		totalMissions: number;
		passedCheckpoints: number;
		requiredCheckpoints: number;
		dueReviewsCount: number;
		xpTotal: number;
	};
	dailyQuest: DailyQuestSummary;
	dueReviews: ReviewQueueItem[];
	skills: SkillOverviewRow[];
}

export interface SkillDetailResponse {
	careerTrackSlug: string;
	careerTrackName: string;
	packId: string;
	packVersion: string;
	accessState: CareerQuestOverviewResponse["accessState"];
	skill: TrackSkillDefinition;
	proficiencyStatus: SkillOverviewRow["proficiencyStatus"];
	masteryScore: number;
	freshnessFactor: number;
	assessmentsCount: number;
	chapters: Array<
		ChapterOverviewRow & {
			missions: Array<{ mission: QuestMission; progress: MissionProgress }>;
		}
	>;
	dueReviews: ReviewQueueItem[];
}

export interface ChapterDetailResponse {
	careerTrackSlug: string;
	careerTrackName: string;
	packId: string;
	packVersion: string;
	accessState: CareerQuestOverviewResponse["accessState"];
	skill: TrackSkillDefinition;
	chapter: TrackChapterDefinition;
	isLocked: boolean;
	lockReason: string | null;
	completedMissions: number;
	totalMissions: number;
	missions: Array<{ mission: QuestMission; progress: MissionProgress }>;
	checkpoint: ChapterCheckpoint | null;
	dueReviews: ReviewQueueItem[];
}

export interface MissionSessionResponse {
	careerTrackSlug: string;
	careerTrackName: string;
	accessState: CareerQuestOverviewResponse["accessState"];
	mission: QuestMission;
	progress: MissionProgress;
	activeAttempt: MissionAttempt | null;
	attemptHistory: MissionAttempt[];
	checkpointMeta: {
		attemptsUsedThisWeek: number;
		maxAttemptsPerWeek: number;
		canStartNewAttempt: boolean;
	} | null;
	dailyQuestMeta: {
		dateDhaka: string;
		batchCode: string | null;
		completedToday: boolean;
		shareSummaryText: string | null;
	} | null;
	nextRecommendedMission: {
		id: string;
		title: string;
		missionType: MissionType;
		chapterTitle: string;
	} | null;
	canStartOrEdit: boolean;
	readOnlyReason: string | null;
}

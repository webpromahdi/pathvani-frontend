import type { CodeSnippet } from "@/api/contracts/assessment";
import type {
	AccessTier,
	EnrollmentStatus,
} from "@/api/contracts/learner/enrollment";
import type {
	SkillProficiencyStatus,
	SkillTopicActionType,
} from "@/api/contracts/learner/scoring";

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

export type DraftSaveableStage = Exclude<MissionStage, "summary">;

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

export type ChallengeResponseMode =
	| "single_choice"
	| "multiple_choice"
	| "text"
	| "code_response";

export type MissionDisplayStatus =
	| "locked"
	| "available"
	| "in_progress"
	| "completed"
	| "passed"
	| "failed";

export type MissionGenerationStatus =
	| "queued"
	| "planning"
	| "retrieving"
	| "generating"
	| "validating"
	| "completed"
	| "failed";

export type AssistanceActionType =
	| "back_to_discover"
	| "hint"
	| "review"
	| "worked_example"
	| "simpler_practice";

export type RecordedAssistanceEventType =
	| AssistanceActionType
	| "equivalent_retry";

export type ReviewQueueSource =
	| "diagnostic"
	| "quest_mission"
	| "chapter_checkpoint"
	| "skill_freshness"
	| "peer_interview"
	| "mentor_interview";

export type ReviewQueueStatus = "due" | "upcoming" | "completed";

/* -------------------------------------------------------------------------- */
/* Discriminated Backend Request Payloads (Zod `.strict()` aligned)           */
/* -------------------------------------------------------------------------- */

export type BackendChallengeResponsePayload =
	| { mode: "single_choice"; selectedOptionId: string }
	| { mode: "multiple_choice"; selectedOptionIds: string[] }
	| { mode: "text"; answerText: string }
	| { mode: "code_response"; code: string; explanation?: string };

export type BackendDraftResponseEntry =
	| string
	| string[]
	| {
			mode: ChallengeResponseMode;
			selectedOptionId?: string;
			selectedOptionIds?: string[];
			answerText?: string;
			code?: string;
			explanation?: string;
	  };

export interface GenerateMissionInput {
	skillNodeId?: string;
	chapterNodeId?: string;
	conceptNodeId?: string;
	missionType?: "standard" | "chapter_checkpoint" | "daily_quest" | "review";
	difficulty?: DifficultyLevel;
	challengeCount?: number;
	idempotencyKey?: string;
	forceNew?: boolean;
	async?: boolean;
}

export interface LaunchSkillProgressTopicInput {
	actionType: SkillTopicActionType;
	reviewItemId?: string | null;
	async?: boolean;
	idempotencyKey?: string;
}

export interface LaunchSkillProgressTopicResponse {
	topicNodeId: string;
	actionType: SkillTopicActionType;
	missionId: string | null;
	reviewItemId: string | null;
	resumedAttemptId: string | null;
	generation: MissionGenerationInfo | null;
	destinationPath: string | null;
}

export interface StartAttemptInput {
	mode?: "start_or_resume" | "equivalent_retry";
	parentAttemptId?: string;
}

export interface SaveDraftInput {
	expectedVersion?: number;
	currentStage?: DraftSaveableStage;
	currentQuestionIndex?: number;
	responses?: Record<string, MissionResponse>;
	evaluatedChallengeIds?: readonly string[];
	flaggedQuestionIds?: string[];
	savedState?: {
		elapsedSeconds?: number;
		activeChallengeId?: string;
	};
}

export interface RecordAssistanceInput {
	type: AssistanceActionType;
	challengeId?: string | null;
}

export interface CheckSimplerPracticeInput {
	challengeId: string;
	selectedOptionId: string;
}

export interface EvaluateChallengeInput {
	response: MissionResponse;
}

export interface SubmitAttemptInput {
	responses?: Record<string, MissionResponse>;
	evaluatedChallengeIds?: readonly string[];
	elapsedSeconds?: number;
	idempotencyKey?: string;
}

export interface ListMissionsFilters {
	page?: number;
	limit?: number;
	search?: string;
	skillNodeId?: string;
	chapterNodeId?: string;
	missionType?: "standard" | "chapter_checkpoint" | "daily_quest" | "review";
	difficulty?: DifficultyLevel;
	status?: "all" | "available" | "in_progress" | "completed" | "locked";
}

export interface ReviewQueueFilters {
	page?: number;
	limit?: number;
	status?: "all" | ReviewQueueStatus;
	source?: ReviewQueueSource;
	skillNodeId?: string;
}

export interface SkillHistoryFilters {
	page?: number;
	limit?: number;
}

/* -------------------------------------------------------------------------- */
/* Learner-Safe DTOs (Strictly Answer-Key-Free)                               */
/* -------------------------------------------------------------------------- */

export interface CareerQuestAccessState {
	accessTier: AccessTier;
	enrollmentStatus: EnrollmentStatus;
	hasActivePaidPass: boolean;
	isPassExpired: boolean;
	canStartOrEdit: boolean;
	readOnlyReason: string | null;
	passExpiresAt: string | null;
}

export interface ChallengeOption {
	id: string;
	label: string;
}

export interface LearnerSafeSimplerPractice {
	prompt: string;
	options: ChallengeOption[];
}

export interface ChallengeEvaluationDetail {
	challengeId: string;
	shortTitle?: string;
	prompt: string;
	scenario?: string;
	challengeType: ChallengeType;
	score: number;
	maxPoints: number;
	passed: boolean;
	resultStatus: "correct" | "partial" | "incorrect";
	userAnswerDisplay?: string;
	keyFormula?: string;
	takeawayTip?: string;
	correctlyExplained: string[];
	missingOrIncorrect: string[];
	strength?: string;
	improvementPoint?: string;
	recommendedAction?: string;
	referenceExplanation: string;
	evaluationMode?:
		| "deterministic_choice"
		| "live_ai"
		| "dev_deterministic_adapter";
	evaluatedAt?: string;
}

export interface LearnerSafeChallenge {
	id: string;
	shortTitle: string;
	challengeType: ChallengeType;
	responseMode: ChallengeResponseMode;
	prompt: string;
	scenario: string | null;
	code: CodeSnippet | null;
	codeStarter: string | null;
	codeLanguage: string | null;
	options: ChallengeOption[];
	placeholder: string | null;
	minWords: number | null;
	maxLength: number | null;
	maxPoints: number;
	hasHint: boolean;
	hasWorkedExample: boolean;
	hasSimplerPractice: boolean;
	revealedHint: string | null;
	revealedWorkedExample: string | null;
	revealedSimplerPractice: LearnerSafeSimplerPractice | null;
	isRetryVariant: boolean;
	isEvaluated: boolean;
	evaluation: ChallengeEvaluationDetail | null;
	followUpQuestions: string[];
}

export interface DiscoverConceptCard {
	title: string;
	summary: string;
	formulaOrSyntax?: string;
}

export interface DiscoverWorkedExample {
	scenario: string;
	highlights?: string[];
	note?: string;
}

export interface DiscoverStageContent {
	definition: string;
	conceptCards: DiscoverConceptCard[];
	workedExample: DiscoverWorkedExample | null;
	keyPrinciples: string[];
	terminology: Array<{ term: string; meaning: string }>;
	example: string | null;
	codeExample: CodeSnippet | null;
	commonMisconceptions: string[];
	whenUsed: string | null;
	interviewAngle: string | null;
	recommendedResources: Array<{ title: string; url: string }>;
}

export interface LearnerSafeMission {
	id: string;
	careerTrackId: string;
	packId: string;
	packVersion: string | null;
	contentVersion: string;
	scoringGuideRef: string | null;
	skillNodeId: string | null;
	skillName: string | null;
	skillSlug: string | null;
	chapterNodeId: string | null;
	chapterName: string | null;
	conceptNodeId: string | null;
	conceptName: string | null;
	missionType: MissionType;
	difficulty: DifficultyLevel;
	title: string;
	briefHeadline: string;
	missionBrief: string;
	workplaceContext: string | null;
	expectedOutcome: string | null;
	learningOutcomes: string[];
	estimatedMinutes: number;
	passThreshold: number;
	maxPoints: number;
	maxXp: number;
	challengeCount: number;
	restrictsAssistanceDuringAttempt: boolean;
	isScoringEligibleMission: boolean;
	reviewStatus: ContentReviewStatus;
	validationStatus: string;
	questDate: string | null;
	sortOrder: number;
	discoverStage: DiscoverStageContent | null;
	challenges: LearnerSafeChallenge[];
}

export interface MissionCatalogItem {
	id: string;
	title: string;
	briefHeadline: string;
	missionType: MissionType;
	difficulty: DifficultyLevel;
	skillNodeId: string | null;
	skillName: string | null;
	skillSlug: string | null;
	chapterNodeId: string | null;
	chapterName: string | null;
	conceptNodeId: string | null;
	conceptName: string | null;
	estimatedMinutes: number;
	challengeCount: number;
	maxXp: number;
	passThreshold: number;
	restrictsAssistanceDuringAttempt: boolean;
	status: MissionDisplayStatus;
	lockedReason: string | null;
	bestScore: number | null;
	latestScore: number | null;
	attemptsCount: number;
	activeAttemptId: string | null;
	lastAttemptedAt: string | null;
	packVersion: string | null;
	sortOrder: number;
}

export interface AssistanceEvent {
	id: string;
	attemptId: string;
	missionId: string;
	challengeId?: string | null;
	type: RecordedAssistanceEventType;
	recordedAt: string;
	affectsIndependence: boolean;
}

export interface MissionResponse {
	challengeId: string;
	responseType: ChallengeResponseMode;
	optionId?: string;
	optionIds?: string[];
	text?: string;
	explanation?: string;
	updatedAt: string;
}

export interface AttemptEvaluation {
	score: number;
	passed?: boolean;
	technicalAccuracyLabel?:
		| "Strong understanding"
		| "Proficient"
		| "Developing"
		| "Needs revision";
	correctlyExplained: string[];
	missingOrIncorrect: string[];
	strength: string;
	improvementPoint: string;
	referenceExplanation: string;
	recommendedAction?: string;
	isIndependentEvidence?: boolean;
	isScoringEligible?: boolean;
	evidenceStatusLabel?: string;
	perChallenge?: ChallengeEvaluationDetail[];
}

export interface MissionAttempt {
	id: string;
	missionId: string;
	attemptNumber: number;
	status: AttemptStatus;
	currentStage: MissionStage;
	currentQuestionIndex: number;
	version: number;
	isIndependent: boolean;
	isScoringEligible: boolean;
	isEquivalentRetry: boolean;
	parentAttemptId: string | null;
	usedHint: boolean;
	usedWorkedExample: boolean;
	usedReview: boolean;
	usedSimplerPractice: boolean;
	assistanceEvents: AssistanceEvent[];
	responses: Record<string, MissionResponse>;
	evaluatedChallengeIds: string[];
	score: number | null;
	passed: boolean;
	xpAwarded: number;
	xpCapNote: string | null;
	packId: string;
	packVersion: string | null;
	contentVersion: string | null;
	startedAt: string;
	submittedAt: string | null;
	lastSavedAt: string | null;
	evaluation: AttemptEvaluation | null;
}

export interface AttemptHistoryItem {
	id: string;
	attemptNumber: number;
	status: string;
	score: number | null;
	passed: boolean;
	isIndependent: boolean;
	isScoringEligible: boolean;
	isEquivalentRetry: boolean;
	xpAwarded: number;
	startedAt: string;
	submittedAt: string | null;
}

export interface CheckpointAttemptQuotaInfo {
	maxAttemptsPerWeek: number;
	attemptsUsedThisWeek: number;
	attemptsRemainingThisWeek: number;
	weekStartDate: string;
	canAttemptNow: boolean;
	blockedReason: string | null;
}

export interface MissionLockState {
	isLocked: boolean;
	reason: string | null;
	prerequisiteChapterId: string | null;
	prerequisiteChapterName: string | null;
}

export interface MissionSessionResponse {
	accessState: CareerQuestAccessState;
	mission: LearnerSafeMission;
	lockState: MissionLockState;
	checkpointQuota: CheckpointAttemptQuotaInfo | null;
	activeAttempt: MissionAttempt | null;
	latestCompletedAttempt: MissionAttempt | null;
	attemptHistory: AttemptHistoryItem[];
	nextRecommendedMission: MissionCatalogItem | null;
	canStartOrEdit: boolean;
	readOnlyReason: string | null;
}

export interface StartAttemptResponse {
	attempt: MissionAttempt;
	mission: LearnerSafeMission;
	resumed: boolean;
}

export interface AttemptDetailResponse {
	attempt: MissionAttempt;
	mission: LearnerSafeMission;
}

export interface RecordAssistanceResponse {
	attempt: MissionAttempt;
	event: AssistanceEvent;
	revealedContent: {
		hint?: string | null;
		workedExample?: string | null;
		simplerPractice?: LearnerSafeSimplerPractice | null;
		discoverStageAvailable?: boolean;
	};
}

export interface CheckSimplerPracticeResponse {
	challengeId: string;
	selectedOptionId: string;
	isCorrect: boolean;
	explanation: string;
}

export interface ChallengeEvaluationResponse {
	attemptId: string;
	missionId: string;
	challengeId: string;
	version: number;
	currentStage: MissionStage;
	allChallengesEvaluated: boolean;
	evaluation: ChallengeEvaluationDetail;
	assessmentEligibility: {
		isIndependent: boolean;
		willCountTowardMastery: boolean;
		reason: string;
	};
	recommendedNextAction: string;
}

export interface MissionCompletionSummaryResponse {
	attempt: MissionAttempt;
	mission: {
		id: string;
		title: string;
		missionType: MissionType;
		skillNodeId: string | null;
		chapterNodeId: string | null;
		passThreshold: number;
	};
	scoring: {
		recordedToScoreLedger: boolean;
		scoreLedgerEntryId: string | null;
		freshnessRestored: boolean;
		masteryDelta: {
			skillNodeId: string | null;
			skillName: string | null;
			before: number | null;
			after: number | null;
			overallBefore: number;
			overallAfter: number;
		};
		readinessDelta: {
			before: number;
			after: number;
			preMentorBefore: number;
			preMentorAfter: number;
			mockInterviewUnlocked: boolean;
			newlyUnlockedMockInterview: boolean;
		};
	};
	xp: {
		awarded: number;
		baseXp: number;
		capApplied: boolean;
		capReason: string | null;
		xpTotal: number;
		dailyXpEarned: number;
		dailyXpCap: number;
		levelBefore: number;
		levelAfter: number;
	};
	achievements: {
		newlyEarned: Array<{
			code: string;
			category: "readiness" | "preparation" | "peer";
			title: string;
			earnedAt: string;
			passportEligible: boolean;
		}>;
		totalEarned: number;
	};
	chapterProgress: {
		chapterNodeId: string | null;
		chapterName: string | null;
		completedMissions: number;
		totalMissions: number;
		checkpointAvailable: boolean;
		checkpointPassed: boolean;
		chapterCompleted: boolean;
	} | null;
	sprintSync: {
		synced: boolean;
		calendarDate: string;
		isActiveDay: boolean;
		newlyQualifiedActiveDay: boolean;
		currentStreak: number;
		longestStreak: number;
	};
	reviewUpdates: Array<{
		reviewItemId: string;
		conceptName: string;
		action: "scheduled" | "advanced" | "mastered" | "retained_assisted";
		nextReviewDate: string;
		intervalDays: number;
	}>;
	nextRecommendedMission: MissionCatalogItem | null;
}

export interface MissionGenerationInfo {
	id: string;
	status: MissionGenerationStatus;
	stage: string;
	targetMissionId: string | null;
	packId: string | null;
	packVersion: string | null;
	promptVersion: string | null;
	generatorMode: string;
	errorCode: string | null;
	errorMessage: string | null;
	startedAt: string;
	completedAt: string | null;
}

export interface GenerateMissionResponse {
	generation: MissionGenerationInfo;
	mission: LearnerSafeMission | null;
	reusedExisting: boolean;
}

export interface GenerationStatusResponse {
	generation: MissionGenerationInfo;
	mission: LearnerSafeMission | null;
}

export interface ReviewHistoryEntry {
	id: string;
	reviewedAt: string;
	attemptId: string;
	score: number;
	passed: boolean;
	isIndependent: boolean;
	nextIntervalDays: number;
}

export interface TargetedReviewItem {
	id: string;
	skillNodeId: string;
	skillName: string;
	skillSlug: string;
	chapterNodeId: string | null;
	chapterName: string | null;
	conceptNodeId: string | null;
	conceptName: string;
	missionId: string | null;
	source: ReviewQueueSource;
	priority: number;
	reason: string;
	status: ReviewQueueStatus;
	scheduledFor: string;
	intervalDays: number;
	consecutivePasses: number;
	masteryTargetPasses: number;
	lastReviewedAt: string | null;
	historyCount: number;
	latestHistory: ReviewHistoryEntry | null;
}

export interface ReviewQueueSummary {
	dueCount: number;
	upcomingCount: number;
	completedCount: number;
	weakConceptsCount: number;
}

export interface ReviewQueueResponse {
	summary: ReviewQueueSummary;
	items: TargetedReviewItem[];
	due: TargetedReviewItem[];
	upcoming: TargetedReviewItem[];
	completed: TargetedReviewItem[];
	meta: {
		page: number;
		limit: number;
		total: number;
	};
}

export interface ReviewItemHistoryResponse {
	item: TargetedReviewItem;
	history: ReviewHistoryEntry[];
}

export interface StartReviewMissionResponse {
	reviewItemId: string;
	missionId: string;
	attempt: MissionAttempt;
	mission: LearnerSafeMission;
	resumed: boolean;
}

export interface DailyQuestSummary {
	dateDhaka: string;
	batchId: string | null;
	mission: MissionCatalogItem | null;
	completedToday: boolean;
	passedToday: boolean;
	xpAwardedToday: number;
	dailyQuestXpPotential: number;
	activeAttemptId: string | null;
	latestAttemptId: string | null;
	shareCardAvailable: boolean;
}

export interface DailyQuestShareCard {
	dateDhaka: string;
	careerTrackName: string;
	skillName: string | null;
	chapterName: string | null;
	missionTitle: string;
	scoreBand: "Mastery" | "Proficient" | "Developing" | "Completed";
	score: number;
	passed: boolean;
	isIndependent: boolean;
	currentStreak: number;
	xpAwarded: number;
	completedAt: string;
}

export interface CareerRoadMilestoneView {
	id: string;
	level: number;
	title: string;
	xpRequired: number;
	rewardLabel: string;
	rewardDetail: string;
	reached: boolean;
	isCurrent: boolean;
}

export interface CareerQuestRoadSummary {
	xpTotal: number;
	dailyXpEarned: number;
	dailyXpCap: number;
	dailyXpRemaining: number;
	currentLevel: number;
	currentLevelTitle: string;
	nextLevel: number | null;
	nextLevelTitle: string | null;
	nextLevelXpRequired: number | null;
	xpToNextLevel: number;
	progressPercentInLevel: number;
	milestones: CareerRoadMilestoneView[];
}

export interface CareerQuestStreakSummary {
	currentStreak: number;
	longestStreak: number;
	activeToday: boolean;
	sevenDayActivity: Array<{
		calendarDate: string;
		isActiveDay: boolean;
		dayType: string;
		focusedMinutes: number;
	}>;
}

export interface CareerQuestSkillSummary {
	skillNodeId: string;
	name: string;
	slug: string;
	isMustHave: boolean;
	status: SkillProficiencyStatus;
	masteryScore: number;
	freshnessFactor: number;
	chaptersTotal: number;
	chaptersCompleted: number;
	missionsTotal: number;
	missionsCompleted: number;
	checkpointPassed: boolean;
	nextMissionId: string | null;
	nextMissionTitle: string | null;
	isCurrentFocus: boolean;
}

export type CareerQuestLearnerState =
	| "new_learner"
	| "in_progress"
	| "all_completed"
	| "pack_unavailable";

export interface CareerQuestOverviewResponse {
	accessState: CareerQuestAccessState;
	careerTrack: {
		id: string;
		name: string;
		slug: string;
		category: string;
		activePackId: string;
		activePackVersion: string;
	};
	learnerState: CareerQuestLearnerState;
	overallProgress: {
		completedMissions: number;
		totalMissions: number;
		completedChapters: number;
		totalChapters: number;
		requiredCheckpointsPassed: number;
		requiredCheckpointsTotal: number;
		overallMastery: number;
		consistencyScore: number;
		preMentorScore: number;
		preMentorMaxPoints: number;
		readinessScore: number;
		readinessMaxPoints: number;
		unlockRequirements: {
			mockInterviewUnlocked: boolean;
			mockInterviewMinPreMentorScore: number;
			mockInterviewRequireAllCheckpoints: boolean;
			verifiedJobsUnlocked: boolean;
			verifiedJobsInitialReadinessScore: number;
			verifiedJobsContinuedReadinessScore: number;
		};
	};
	continueMission: MissionCatalogItem | null;
	recommendedMission: MissionCatalogItem | null;
	todaysPractice: {
		calendarDate: string;
		dayType: string;
		focusedMinutes: number;
		isActiveDay: boolean;
		tasks: unknown[];
	};
	dailyQuest: DailyQuestSummary;
	reviewQueueSummary: ReviewQueueSummary & {
		topDueItems: TargetedReviewItem[];
	};
	skills: CareerQuestSkillSummary[];
	careerRoad: CareerQuestRoadSummary;
	streak: CareerQuestStreakSummary;
	achievements: {
		earnedCount: number;
		totalCatalogCount: number;
		recentEarned: Array<{
			code: string;
			category: "readiness" | "preparation" | "peer";
			title: string;
			earnedAt: string;
			passportEligible: boolean;
		}>;
	};
}

export interface SkillSwitchOption {
	skillNodeId: string;
	name: string;
	slug: string;
	status: SkillProficiencyStatus;
	masteryScore: number;
}

export interface SkillPathwayChapterView {
	chapterNodeId: string;
	name: string;
	slug: string;
	description: string | null;
	sortOrder: number;
	isCheckpointRequired: boolean;
	checkpointPassed: boolean;
	isLocked: boolean;
	lockedReason: string | null;
	prerequisiteChapterId: string | null;
	prerequisiteChapterName: string | null;
	conceptCount: number;
	concepts: Array<{
		conceptNodeId: string;
		name: string;
		slug: string;
	}>;
	completedMissions: number;
	totalMissions: number;
	missions: MissionCatalogItem[];
	checkpoint: MissionCatalogItem | null;
}

export interface SkillDetailResponse {
	accessState: CareerQuestAccessState;
	skill: {
		skillNodeId: string;
		name: string;
		slug: string;
		description: string | null;
		isMustHave: boolean;
		status: SkillProficiencyStatus;
		masteryScore: number;
		baseMastery: number;
		bestScore: number;
		freshnessFactor: number;
		decayDays: number;
		lastPracticedAt: string | null;
		assessmentsCount: number;
		checkpointPassed: boolean;
		requiredCheckpointTopicsCount: number;
		passedCheckpointTopicsCount: number;
	};
	availableSkills: SkillSwitchOption[];
	chapters: SkillPathwayChapterView[];
	dueReviews: TargetedReviewItem[];
	recommendedMission: MissionCatalogItem | null;
	completedMissions: number;
	totalMissions: number;
	passedCheckpoints: number;
	totalCheckpoints: number;
}

export interface SkillAssessmentHistoryResponse {
	skill: {
		skillNodeId: string;
		name: string;
		slug: string;
	};
	ledgerEvidence: Array<{
		id: string;
		eventType: string;
		normalizedScore: number;
		pointsDelta: number;
		missionAttemptId: string | null;
		packId: string | null;
		evidence: Record<string, unknown>;
		createdAt: string;
	}>;
	missionAttempts: Array<{
		attemptId: string;
		missionId: string;
		missionTitle: string;
		missionType: MissionType;
		attemptNumber: number;
		status: AttemptStatus;
		score: number | null;
		passed: boolean;
		isIndependent: boolean;
		isScoringEligible: boolean;
		xpAwarded: number;
		startedAt: string;
		submittedAt: string | null;
	}>;
	meta: {
		page: number;
		limit: number;
		total: number;
	};
}

export interface ChapterDetailResponse {
	accessState: CareerQuestAccessState;
	chapter: {
		chapterNodeId: string;
		name: string;
		slug: string;
		description: string | null;
		sortOrder: number;
		isCheckpointRequired: boolean;
		checkpointPassed: boolean;
		skillNodeId: string | null;
		skillName: string | null;
		skillSlug: string | null;
		prerequisiteChapterId: string | null;
		prerequisiteChapterName: string | null;
		nextChapterId: string | null;
		nextChapterName: string | null;
	};
	concepts: Array<{
		conceptNodeId: string;
		name: string;
		slug: string;
		description: string | null;
		missionId: string | null;
		missionStatus: MissionDisplayStatus;
		dueReview: {
			reviewItemId: string;
			status: ReviewQueueStatus;
			scheduledFor: string;
			reason: string;
		} | null;
	}>;
	missions: MissionCatalogItem[];
	checkpoint: {
		available: boolean;
		mission: MissionCatalogItem | null;
		passThreshold: number;
		maxAttemptsPerWeek: number;
		attemptsUsedThisWeek: number;
		attemptsRemainingThisWeek: number;
		passed: boolean;
		lockedReason: string | null;
	};
	dueReviews: TargetedReviewItem[];
}

/* -------------------------------------------------------------------------- */
/* Raw Backend Wire Types & Mappers                                           */
/* -------------------------------------------------------------------------- */

export interface BackendAttemptSummaryView
	extends Omit<MissionAttempt, "responses"> {
	responses: Record<string, unknown>;
}

export interface BackendMissionSessionResponse
	extends Omit<
		MissionSessionResponse,
		| "activeAttempt"
		| "latestCompletedAttempt"
		| "canStartOrEdit"
		| "readOnlyReason"
	> {
	activeAttempt: BackendAttemptSummaryView | null;
	latestCompletedAttempt: BackendAttemptSummaryView | null;
}

export interface BackendStartAttemptResponse {
	attempt: BackendAttemptSummaryView;
	mission: LearnerSafeMission;
	resumed: boolean;
}

export interface BackendAttemptDetailResponse {
	attempt: BackendAttemptSummaryView;
	mission: LearnerSafeMission;
}

export interface BackendRecordAssistanceResponse {
	attempt: BackendAttemptSummaryView;
	event: AssistanceEvent;
	revealedContent: RecordAssistanceResponse["revealedContent"];
}

export interface BackendMissionCompletionSummaryResponse
	extends Omit<MissionCompletionSummaryResponse, "attempt"> {
	attempt: BackendAttemptSummaryView;
}

export interface BackendStartReviewMissionResponse {
	reviewItemId: string;
	missionId: string;
	attempt: BackendAttemptSummaryView;
	mission: LearnerSafeMission;
	resumed: boolean;
}

export interface BackendCareerQuestOverviewResponse
	extends Omit<CareerQuestOverviewResponse, "learnerState" | "skills"> {
	skills: Array<Omit<CareerQuestSkillSummary, "isCurrentFocus">>;
}

export interface BackendSkillDetailResponse
	extends Omit<
		SkillDetailResponse,
		| "completedMissions"
		| "totalMissions"
		| "passedCheckpoints"
		| "totalCheckpoints"
	> {}

export interface BackendReviewQueueData {
	summary: ReviewQueueSummary;
	items: TargetedReviewItem[];
}

export function normalizeAttemptResponses(
	rawResponses: Record<string, unknown> | null | undefined,
	challenges: readonly LearnerSafeChallenge[] = [],
): Record<string, MissionResponse> {
	if (!rawResponses || typeof rawResponses !== "object") {
		return {};
	}
	const challengeById = new Map(challenges.map((c) => [c.id, c]));
	const normalized: Record<string, MissionResponse> = {};
	const nowIso = new Date().toISOString();

	for (const [challengeId, raw] of Object.entries(rawResponses)) {
		if (raw === null || raw === undefined) continue;
		const challenge = challengeById.get(challengeId);
		const fallbackMode: ChallengeResponseMode =
			challenge?.responseMode ?? "text";

		if (typeof raw === "object" && !Array.isArray(raw)) {
			const obj = raw as Record<string, unknown>;
			if (typeof obj.mode === "string") {
				if (obj.mode === "single_choice") {
					normalized[challengeId] = {
						challengeId,
						responseType: "single_choice",
						optionId:
							typeof obj.selectedOptionId === "string"
								? obj.selectedOptionId
								: undefined,
						updatedAt: nowIso,
					};
					continue;
				}
				if (obj.mode === "multiple_choice") {
					normalized[challengeId] = {
						challengeId,
						responseType: "multiple_choice",
						optionIds: Array.isArray(obj.selectedOptionIds)
							? obj.selectedOptionIds.filter(
									(item): item is string => typeof item === "string",
								)
							: [],
						updatedAt: nowIso,
					};
					continue;
				}
				if (obj.mode === "code_response") {
					normalized[challengeId] = {
						challengeId,
						responseType: "code_response",
						text: typeof obj.code === "string" ? obj.code : "",
						explanation:
							typeof obj.explanation === "string" ? obj.explanation : undefined,
						updatedAt: nowIso,
					};
					continue;
				}
				normalized[challengeId] = {
					challengeId,
					responseType: "text",
					text: typeof obj.answerText === "string" ? obj.answerText : "",
					updatedAt: nowIso,
				};
				continue;
			}
		}

		if (Array.isArray(raw)) {
			normalized[challengeId] = {
				challengeId,
				responseType: "multiple_choice",
				optionIds: raw.filter(
					(item): item is string => typeof item === "string",
				),
				updatedAt: nowIso,
			};
			continue;
		}

		if (typeof raw === "string") {
			if (fallbackMode === "single_choice") {
				normalized[challengeId] = {
					challengeId,
					responseType: "single_choice",
					optionId: raw,
					updatedAt: nowIso,
				};
			} else if (fallbackMode === "code_response") {
				normalized[challengeId] = {
					challengeId,
					responseType: "code_response",
					text: raw,
					updatedAt: nowIso,
				};
			} else {
				normalized[challengeId] = {
					challengeId,
					responseType: "text",
					text: raw,
					updatedAt: nowIso,
				};
			}
		}
	}

	return normalized;
}

export function mapBackendAttemptSummary(
	raw: BackendAttemptSummaryView,
	challenges: readonly LearnerSafeChallenge[] = [],
): MissionAttempt {
	return {
		...raw,
		responses: normalizeAttemptResponses(raw.responses, challenges),
		evaluatedChallengeIds: Array.isArray(raw.evaluatedChallengeIds)
			? raw.evaluatedChallengeIds
			: [],
		assistanceEvents: Array.isArray(raw.assistanceEvents)
			? raw.assistanceEvents
			: [],
	};
}

export function mapBackendMissionSession(
	raw: BackendMissionSessionResponse,
): MissionSessionResponse {
	const challenges = raw.mission?.challenges ?? [];
	const canStartOrEdit =
		raw.accessState.canStartOrEdit && !raw.lockState.isLocked;
	const readOnlyReason = raw.lockState.isLocked
		? (raw.lockState.reason ??
			"Complete prerequisite requirements to unlock this mission.")
		: raw.accessState.readOnlyReason;

	return {
		accessState: raw.accessState,
		mission: raw.mission,
		lockState: raw.lockState,
		checkpointQuota: raw.checkpointQuota,
		activeAttempt: raw.activeAttempt
			? mapBackendAttemptSummary(raw.activeAttempt, challenges)
			: null,
		latestCompletedAttempt: raw.latestCompletedAttempt
			? mapBackendAttemptSummary(raw.latestCompletedAttempt, challenges)
			: null,
		attemptHistory: Array.isArray(raw.attemptHistory) ? raw.attemptHistory : [],
		nextRecommendedMission: raw.nextRecommendedMission ?? null,
		canStartOrEdit,
		readOnlyReason,
	};
}

export function mapBackendCareerQuestOverview(
	raw: BackendCareerQuestOverviewResponse,
): CareerQuestOverviewResponse {
	const skillsRaw = Array.isArray(raw.skills) ? raw.skills : [];
	const focusSkillId =
		raw.continueMission?.skillNodeId ??
		raw.recommendedMission?.skillNodeId ??
		skillsRaw.find((s) => s.missionsCompleted < s.missionsTotal)?.skillNodeId ??
		skillsRaw[0]?.skillNodeId ??
		null;

	let learnerState: CareerQuestLearnerState;
	if (skillsRaw.length === 0) {
		learnerState = "pack_unavailable";
	} else if (
		raw.overallProgress.totalMissions > 0 &&
		raw.overallProgress.completedMissions >=
			raw.overallProgress.totalMissions &&
		raw.overallProgress.requiredCheckpointsPassed >=
			raw.overallProgress.requiredCheckpointsTotal
	) {
		learnerState = "all_completed";
	} else if (
		raw.overallProgress.completedMissions === 0 &&
		!raw.continueMission &&
		raw.careerRoad.xpTotal === 0
	) {
		learnerState = "new_learner";
	} else {
		learnerState = "in_progress";
	}

	return {
		...raw,
		learnerState,
		skills: skillsRaw.map((skill) => ({
			...skill,
			isCurrentFocus: skill.skillNodeId === focusSkillId,
		})),
	};
}

export function mapBackendSkillDetail(
	raw: BackendSkillDetailResponse,
): SkillDetailResponse {
	const chapters = Array.isArray(raw.chapters) ? raw.chapters : [];
	const completedMissions = chapters.reduce(
		(sum, ch) => sum + ch.completedMissions,
		0,
	);
	const totalMissions = chapters.reduce((sum, ch) => sum + ch.totalMissions, 0);
	const checkpoints = chapters.filter(
		(ch) => ch.isCheckpointRequired || Boolean(ch.checkpoint),
	);
	const passedCheckpoints = checkpoints.filter(
		(ch) => ch.checkpointPassed || ch.checkpoint?.status === "passed",
	).length;

	return {
		...raw,
		chapters,
		availableSkills: Array.isArray(raw.availableSkills)
			? raw.availableSkills
			: [],
		dueReviews: Array.isArray(raw.dueReviews) ? raw.dueReviews : [],
		completedMissions,
		totalMissions,
		passedCheckpoints,
		totalCheckpoints: checkpoints.length,
	};
}

export function mapBackendReviewQueue(
	data: BackendReviewQueueData,
	meta?: { page: number; limit: number; total: number },
): ReviewQueueResponse {
	const items = Array.isArray(data.items) ? data.items : [];
	return {
		summary: data.summary,
		items,
		due: items.filter((item) => item.status === "due"),
		upcoming: items.filter((item) => item.status === "upcoming"),
		completed: items.filter((item) => item.status === "completed"),
		meta: meta ?? {
			page: 1,
			limit: items.length || 25,
			total: items.length,
		},
	};
}

/* -------------------------------------------------------------------------- */
/* Strict Payload Builders                                                    */
/* -------------------------------------------------------------------------- */

export function buildChallengeResponsePayload(
	response: MissionResponse,
): BackendChallengeResponsePayload | null {
	if (response.responseType === "single_choice") {
		const selectedOptionId = response.optionId?.trim();
		if (!selectedOptionId) return null;
		return { mode: "single_choice", selectedOptionId };
	}
	if (response.responseType === "multiple_choice") {
		const selectedOptionIds = (response.optionIds ?? [])
			.map((id) => id.trim())
			.filter(Boolean);
		if (selectedOptionIds.length === 0) return null;
		return { mode: "multiple_choice", selectedOptionIds };
	}
	if (response.responseType === "code_response") {
		const code = response.text?.trim();
		if (!code) return null;
		const explanation = response.explanation?.trim();
		return {
			mode: "code_response",
			code,
			...(explanation ? { explanation } : {}),
		};
	}
	const answerText = response.text?.trim();
	if (!answerText) return null;
	return { mode: "text", answerText };
}

export function buildDraftResponseEntry(
	response: MissionResponse,
): BackendDraftResponseEntry {
	if (response.responseType === "single_choice") {
		return {
			mode: "single_choice",
			...(response.optionId ? { selectedOptionId: response.optionId } : {}),
		};
	}
	if (response.responseType === "multiple_choice") {
		return {
			mode: "multiple_choice",
			selectedOptionIds: response.optionIds ?? [],
		};
	}
	if (response.responseType === "code_response") {
		return {
			mode: "code_response",
			code: response.text ?? "",
			...(response.explanation !== undefined
				? { explanation: response.explanation }
				: {}),
		};
	}
	return {
		mode: "text",
		answerText: response.text ?? "",
	};
}

export function buildGenerateMissionPayload(
	input: GenerateMissionInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	if (input.skillNodeId) body.skillNodeId = input.skillNodeId;
	if (input.chapterNodeId) body.chapterNodeId = input.chapterNodeId;
	if (input.conceptNodeId) body.conceptNodeId = input.conceptNodeId;
	if (input.missionType) body.missionType = input.missionType;
	if (input.difficulty) body.difficulty = input.difficulty;
	if (input.challengeCount !== undefined) {
		body.challengeCount = input.challengeCount;
	}
	if (input.idempotencyKey?.trim()) {
		body.idempotencyKey = input.idempotencyKey.trim();
	}
	if (input.forceNew !== undefined) body.forceNew = input.forceNew;
	if (input.async !== undefined) body.async = input.async;
	return body;
}

export function buildLaunchSkillProgressTopicPayload(
	input: LaunchSkillProgressTopicInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {
		actionType: input.actionType,
	};
	if (input.reviewItemId?.trim()) {
		body.reviewItemId = input.reviewItemId.trim();
	}
	if (input.async !== undefined) {
		body.async = input.async;
	}
	if (input.idempotencyKey?.trim()) {
		body.idempotencyKey = input.idempotencyKey.trim();
	}
	return body;
}

export function buildStartAttemptPayload(
	input: StartAttemptInput = {},
): Record<string, unknown> {
	const body: Record<string, unknown> = {
		mode: input.mode ?? "start_or_resume",
	};
	if (input.parentAttemptId) {
		body.parentAttemptId = input.parentAttemptId;
	}
	return body;
}

const VALID_DRAFT_STAGES = new Set<DraftSaveableStage>([
	"brief",
	"discover",
	"challenge",
	"feedback",
]);

export function buildSaveDraftPayload(
	input: SaveDraftInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	if (
		typeof input.expectedVersion === "number" &&
		Number.isInteger(input.expectedVersion) &&
		input.expectedVersion > 0
	) {
		body.expectedVersion = input.expectedVersion;
	}
	if (input.currentStage && VALID_DRAFT_STAGES.has(input.currentStage)) {
		body.currentStage = input.currentStage;
	}
	if (
		typeof input.currentQuestionIndex === "number" &&
		Number.isInteger(input.currentQuestionIndex) &&
		input.currentQuestionIndex >= 0
	) {
		body.currentQuestionIndex = input.currentQuestionIndex;
	}
	if (input.responses) {
		const evaluatedSet = new Set(input.evaluatedChallengeIds ?? []);
		const draftResponses: Record<string, BackendDraftResponseEntry> = {};
		for (const [challengeId, resp] of Object.entries(input.responses)) {
			if (evaluatedSet.has(challengeId)) continue;
			draftResponses[challengeId] = buildDraftResponseEntry(resp);
		}
		if (Object.keys(draftResponses).length > 0) {
			body.responses = draftResponses;
		}
	}
	if (input.flaggedQuestionIds) {
		body.flaggedQuestionIds = input.flaggedQuestionIds;
	}
	if (input.savedState) {
		const savedState: Record<string, unknown> = {};
		if (
			typeof input.savedState.elapsedSeconds === "number" &&
			Number.isFinite(input.savedState.elapsedSeconds)
		) {
			savedState.elapsedSeconds = Math.max(
				0,
				Math.min(14400, Math.round(input.savedState.elapsedSeconds)),
			);
		}
		if (input.savedState.activeChallengeId) {
			savedState.activeChallengeId = input.savedState.activeChallengeId;
		}
		if (Object.keys(savedState).length > 0) {
			body.savedState = savedState;
		}
	}
	return body;
}

export function buildRecordAssistancePayload(
	input: RecordAssistanceInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = { type: input.type };
	if (input.challengeId?.trim()) {
		body.challengeId = input.challengeId.trim();
	}
	return body;
}

export function buildCheckSimplerPracticePayload(
	input: CheckSimplerPracticeInput,
): { challengeId: string; selectedOptionId: string } {
	return {
		challengeId: input.challengeId.trim(),
		selectedOptionId: input.selectedOptionId.trim(),
	};
}

export function buildSubmitAttemptPayload(
	input: SubmitAttemptInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	if (input.responses) {
		const evaluatedSet = new Set(input.evaluatedChallengeIds ?? []);
		const mapped: Record<string, BackendChallengeResponsePayload> = {};
		for (const [challengeId, resp] of Object.entries(input.responses)) {
			if (evaluatedSet.has(challengeId)) continue;
			const payload = buildChallengeResponsePayload(resp);
			if (payload) {
				mapped[challengeId] = payload;
			}
		}
		if (Object.keys(mapped).length > 0) {
			body.responses = mapped;
		}
	}
	if (
		typeof input.elapsedSeconds === "number" &&
		Number.isFinite(input.elapsedSeconds)
	) {
		body.elapsedSeconds = Math.max(
			0,
			Math.min(14400, Math.round(input.elapsedSeconds)),
		);
	}
	if (input.idempotencyKey?.trim()) {
		body.idempotencyKey = input.idempotencyKey.trim();
	}
	return body;
}

/**
 * Formats an answer-free shareable Daily Quest summary strictly from backend
 * share-card metadata (never contains challenge prompts, options, or answers).
 */
export function formatDailyQuestShareCardText(
	card: DailyQuestShareCard,
): string {
	const scope = card.skillName
		? `${card.careerTrackName} · ${card.skillName}`
		: card.careerTrackName;
	const independenceLabel = card.isIndependent ? "Independent" : "Guided";
	return `Pathvani Daily Quest (${card.dateDhaka}) · ${scope} · ${card.scoreBand} (${card.score}%, ${independenceLabel}) · ${card.currentStreak}-day streak · +${card.xpAwarded} XP`;
}

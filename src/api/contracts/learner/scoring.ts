import type {
	MissionProgressStatus,
	ReviewQueueItem,
} from "@/api/contracts/learner/career-quest";
import type {
	AccessTier,
	EnrollmentStatus,
} from "@/api/contracts/learner/enrollment";

export type ScoringWeightMode = "full_45_15_40" | "pre_peer_60_0_40";

export type SkillProficiencyStatus =
	| "not_assessed"
	| "needs_improvement"
	| "developing"
	| "proficient"
	| "mastered";

export type MentorAssessmentLevel = "developing" | "proficient" | "job_ready";

/** Aligned with backend `ledgerEventTypeEnum`. */
export type ScoreLedgerEventType =
	| "diagnostic"
	| "quest_mission"
	| "chapter_checkpoint"
	| "daily_quest"
	| "active_day"
	| "peer_scorecard"
	| "mentor_scorecard"
	| "scorecard_correction"
	| "freshness_decay"
	| "freshness_restore";

export interface ScoringConfiguration {
	id: string;
	version: number;
	mode: ScoringWeightMode;
	label: string;
	practiceWeight: number;
	peerWeight: number;
	mentorWeight: number;
	practiceInternal: {
		mastery: number;
		consistency: number;
	};
	peerInternal: {
		participation: number;
		performance: number;
		contribution: number;
	};
	consistencyWindowDays: number;
	consistencyHalfLifeDays: number;
	activeDayMinMinutes: number;
	masteryBestOfLast: {
		best: number;
		last: number;
	};
	unlockThresholds: {
		configId: string;
		configVersion: number;
		mockInterviewMinPreMentorScore: number;
		mockInterviewRequireAllCheckpoints: boolean;
		passportMinQualifyingInterviews: number;
		verifiedJobsInitialReadinessScore: number;
		verifiedJobsContinuedReadinessScore: number;
		mentorAssessmentLevels: {
			proficientMin: number;
			jobReadyMin: number;
		};
	};
	freshnessRules: {
		configId: string;
		configVersion: number;
		gracePeriodDays: number;
		dailyDecayPercent: number;
		floorRatioOfBestScore: number;
		restoreOnPassScoreMin: number;
	};
	xpCaps: {
		configId: string;
		configVersion: number;
		dailyXpCap: number;
		maxXpPerMissionRepeat: number;
		maxScoredRepeatsPerMissionPerDay: number;
		dailyQuestXp: number;
		chapterCheckpointXp: number;
	};
	effectiveFrom: string;
}

export interface ScoreLedgerEvidence {
	summary?: string;
	packVersion?: string;
	activityTitle?: string;
	isIndependent?: boolean;
	isScoringEligible?: boolean;
	usedHint?: boolean;
	usedWorkedExample?: boolean;
	usedReview?: boolean;
	passed?: boolean;
	correctionReason?: string;
	calculationInputs?: Record<string, unknown>;
}

/**
 * Append-only Score Ledger record aligned with backend `EnrichedScoreLedgerItem`.
 * Existing rows are never mutated or deleted; corrections append new `scorecard_correction` rows.
 */
export interface ScoreLedgerEntry {
	id: string;
	enrollmentId: string;
	userId: string;
	careerTrackSlug: string;
	configId: string;
	configVersion: number;
	configType: string;
	packId: string | null;
	packVersion: string | null;
	skillNodeId: string | null;
	skillNodeName: string | null;
	skillNodeType: "skill" | "topic" | "concept" | null;
	eventType: ScoreLedgerEventType;
	missionAttemptId: string | null;
	scorecardId: string | null;
	sprintDayId: string | null;
	correctsEntryId: string | null;
	isSuperseded: boolean;
	normalizedScore: number;
	pointsDelta: number;
	evidence: ScoreLedgerEvidence;
	createdAt: string;
}

export interface DailyScoreSnapshot {
	calendarDate: string;
	scoreConfigId: string;
	configMode: ScoringWeightMode;
	mastery: number;
	consistency: number;
	practicePoints: number;
	peerPoints: number;
	preMentorScore: number;
	mentorScore: number | null;
	mentorPoints: number | null;
	readinessScore: number | null;
}

export interface SkillMapConceptProgress {
	conceptId: string;
	name: string;
	slug: string;
	status: SkillProficiencyStatus;
	dueReview: ReviewQueueItem | null;
	missionId: string | null;
}

export interface SkillMapTopicProgress {
	chapterId: string;
	name: string;
	slug: string;
	isCheckpointRequired: boolean;
	checkpointPassed: boolean;
	checkpointMissionId: string | null;
	completedMissions: number;
	totalMissions: number;
	concepts: SkillMapConceptProgress[];
}

/** Aligned with backend `SkillMapSkillProgress` and `SkillMasteryBreakdown`. */
export interface SkillProgress {
	skillNodeId: string;
	name: string;
	slug: string;
	weight: number;
	isMustHave: boolean;
	status: SkillProficiencyStatus;
	masteryScore: number;
	baseMastery: number;
	bestScore: number;
	freshnessFactor: number;
	rawElapsedDays: number;
	pausedDays: number;
	expiredSuspensionDays: number;
	effectiveInactiveDays: number;
	decayDays: number;
	decaySuspended: boolean;
	lastPracticedAt: string | null;
	assessmentsCount: number;
	windowScoresUsed: number[];
	checkpointPassed: boolean;
	requiredCheckpointTopicsCount: number;
	passedCheckpointTopicsCount: number;
	completedMissionsCount: number;
	totalMissionsCount: number;
	weakConcepts: string[];
	recommendedMissionIds: string[];
	recommendedMissions: {
		id: string;
		title: string;
		hasDraft?: boolean;
		status?: MissionProgressStatus;
	}[];
	dueReviews: ReviewQueueItem[];
	topics: SkillMapTopicProgress[];
}

export interface EligibilityGateSummary {
	mockInterviewUnlocked: boolean;
	verifiedJobsUnlocked: boolean;
	verifiedJobsEverUnlocked: boolean;
	mockInterviewGate: {
		unlocked: boolean;
		preMentorScoreUnrounded: number;
		requiredPreMentorScore: number;
		scoreThresholdMet: boolean;
		requireAllCheckpoints: boolean;
		requiredCheckpointsTotal: number;
		requiredCheckpointsPassed: number;
		missingCheckpointChapterIds: string[];
		missingCheckpointTitles: string[];
		checkpointsMet: boolean;
		hasActivePaidPass: boolean;
		missingRequirements: string[];
		/** Distinguishes learner eligibility from Phase 04 feature availability. */
		moduleAvailableInCurrentPhase: false;
		moduleAvailabilityNote: string;
	};
	readinessPassportGate: {
		eligibleForApproval: boolean;
		requiresHumanApproval: true;
		qualifyingInterviewsCount: number;
		requiredInterviewsCount: number;
		hasValidMentorScore: boolean;
		missingRequirements: string[];
	};
	verifiedJobsGate: {
		unlocked: boolean;
		everUnlocked: boolean;
		mode: "initial" | "continued";
		readinessScoreUnrounded: number;
		applicableThreshold: number;
		initialThreshold: number;
		continuedThreshold: number;
		scoreThresholdMet: boolean;
		qualifyingInterviewsCount: number;
		requiredInterviewsCount: number;
		hasValidMentorScore: boolean;
		activeSubscriptionRequired: false;
		missingRequirements: string[];
	};
}

/** Aligned with backend `ReadinessBreakdownResponse` (`GET /scoring/enrollments/:id/readiness`). */
export interface ReadinessSummary {
	asOfDate: string;
	enrollmentId: string;
	userId: string;
	careerTrackSlug: string;
	careerTrackName: string;
	packId: string;
	packVersion: string;
	config: ScoringConfiguration;
	scores: {
		practiceComposite: number;
		practicePointsUnrounded: number;
		practicePoints: number;
		practiceMaxPoints: number;
		peerPointsUnrounded: number;
		peerPoints: number;
		peerMaxPoints: number;
		preMentorScoreUnrounded: number;
		preMentorScore: number;
		preMentorMaxPoints: number;
		mentorScoreUnrounded: number | null;
		mentorScore: number | null;
		mentorPointsUnrounded: number | null;
		mentorPoints: number | null;
		mentorMaxPoints: number;
		readinessScoreUnrounded: number | null;
		readinessScore: number | null;
		readinessMaxPoints: number;
		isCompleteReadinessScore: boolean;
	};
	mastery: {
		overallMastery: number;
		assessedSkillsCount: number;
		totalSkillsCount: number;
		totalWeight: number;
		skills: SkillProgress[];
		requiredCheckpointsTotal: number;
		requiredCheckpointsPassed: number;
		allRequiredCheckpointsPassed: boolean;
		totalPassedCheckpointsCount: number;
		decaySuspendedByPassExpiry: boolean;
	};
	consistency: {
		consistencyScore: number;
		windowDays: number;
		halfLifeDays: number;
		activeDayMinMinutes: number;
		windowStartDate: string;
		windowEndDate: string;
		effectiveAsOfDate: string;
		plannedDaysCount: number;
		activeDaysInWindowCount: number;
		excludedDaysCount: number;
		totalLifetimeActiveDays: number;
		ruleApplied: "weighted" | "pause_preserved" | "initialized";
		frozenByPassExpiry: boolean;
	};
	peer: {
		participationScore: number;
		performanceScore: number;
		contributionScore: number;
		compositeScore: number;
		peerPoints: number;
		maxPeerPoints: number;
		totalCompletedPeerInterviewsCount: number;
		availableInCurrentPhase: false;
	};
	mentor: {
		status: "pending" | "final";
		mentorScore: number | null;
		mentorPoints: number | null;
		maxMentorPoints: number;
		assessmentLevel: MentorAssessmentLevel | null;
		qualifyingInterviewsCount: number;
		requiredInterviewsCount: number;
		validUntil: string | null;
		availableInCurrentPhase: false;
	};
	gates: EligibilityGateSummary;
	dailyHistory: DailyScoreSnapshot[];
	passState: {
		accessTier: AccessTier;
		status: EnrollmentStatus;
		hasActivePaidPass: boolean;
		isPassExpired: boolean;
		passStartedAt: string | null;
		passExpiresAt: string | null;
		decaySuspended: boolean;
	};
	xpAndEngagement: {
		xpTotal: number;
		practiceCredits: number;
		currentStreak: number;
		longestStreak: number;
	};
}

export interface XPEvent {
	id: string;
	idempotencyKey: string;
	enrollmentId: string;
	calendarDate: string;
	source: "quest_mission" | "chapter_checkpoint" | "daily_quest" | "review";
	missionId: string;
	attemptId: string;
	title: string;
	baseXp: number;
	awardedXp: number;
	capApplied: boolean;
	capReason: string | null;
	createdAt: string;
}

export interface CareerRoadMilestone {
	id: string;
	level: number;
	title: string;
	xpRequired: number;
	rewardLabel: string;
	rewardDetail: string;
	reached: boolean;
	isCurrent: boolean;
}

/** Aligned with backend `AchievementCatalogItem` (`achievements.service.ts`). */
export interface Achievement {
	code: string;
	category: "readiness" | "preparation" | "peer";
	title: string;
	description: string;
	passportEligible: boolean;
	earned: boolean;
	earnedAt: string | null;
	requirementText: string;
	progressCurrent?: number;
	progressTarget?: number;
}

export interface PersistedAchievementRecord {
	code: string;
	category: "readiness" | "preparation" | "peer";
	title: string;
	earnedAt: string;
	passportEligible: boolean;
}

export interface WeeklyStreakDay {
	calendarDate: string;
	dayLabel: string;
	status: "active" | "rest" | "paused" | "missed" | "upcoming";
	focusedMinutes: number;
}

export interface AchievementsAndRoadResponse {
	careerTrackName: string;
	xpTotal: number;
	todayXpEarned: number;
	dailyXpCap: number;
	currentLevel: number;
	currentTitle: string;
	nextMilestone: CareerRoadMilestone | null;
	progressToNextPercent: number;
	milestones: CareerRoadMilestone[];
	recentXpEvents: XPEvent[];
	earnedAchievements: Achievement[];
	upcomingAchievements: Achievement[];
	currentEligibility: {
		mockInterviewUnlocked: boolean;
		verifiedJobsUnlocked: boolean;
		verifiedJobsEverUnlocked: boolean;
		readinessPassportEligibleForApproval: boolean;
		hasActivePaidPass: boolean;
		isPassExpired: boolean;
	};
	streak: {
		currentStreak: number;
		longestStreak: number;
		activeToday: boolean;
		lastActiveDate: string | null;
		consistencyScore: number;
		weeklyActivity: WeeklyStreakDay[];
	};
}

export interface ScoreLedgerListFilters {
	page?: number;
	limit?: number;
	eventType?: ScoreLedgerEventType | "all";
	skillNodeId?: string | "all";
	eligibility?: "all" | "eligible" | "assisted_or_info";
}

export interface ScoreLedgerListResponse {
	items: ScoreLedgerEntry[];
	total: number;
	page: number;
	limit: number;
	availableSkills: Array<{ id: string; name: string }>;
	activeConfigVersion: number;
	activeConfigMode: ScoringWeightMode;
}

export interface SkillMapResponse {
	asOfDate: string;
	enrollmentId: string;
	careerTrackSlug: string;
	careerTrackName: string;
	packId: string;
	packVersion: string;
	overallMastery: number;
	assessedSkillsCount: number;
	totalSkillsCount: number;
	requiredCheckpointsPassed: number;
	requiredCheckpointsTotal: number;
	decaySuspendedByPassExpiry: boolean;
	skills: SkillProgress[];
	strengths: Array<{
		skillNodeId: string;
		name: string;
		status: SkillProficiencyStatus;
		masteryScore: number;
		freshnessFactor: number;
	}>;
	weaknesses: Array<{
		skillNodeId: string;
		name: string;
		status: SkillProficiencyStatus;
		isMustHave: boolean;
		masteryScore: number;
		freshnessFactor: number;
	}>;
	reviewQueueItems: ReviewQueueItem[];
	accessState: {
		accessTier: AccessTier;
		hasActivePaidPass: boolean;
		isPassExpired: boolean;
	};
}

import type { PaginatedResult } from "@/api/contracts/api";
import type {
	CareerQuestAccessState,
	CareerRoadMilestoneView,
	MissionCatalogItem,
} from "@/api/contracts/learner/career-quest";
import type {
	AccessTier,
	EnrollmentStatus,
} from "@/api/contracts/learner/enrollment";
import {
	getIsoDayOfWeek,
	getShortDayNameFromIsoWeekday,
} from "@/lib/dhaka-date";

export type ScoringWeightMode = "full_45_15_40" | "pre_peer_60_0_40";

export type SkillProficiencyStatus =
	| "not_assessed"
	| "needs_improvement"
	| "developing"
	| "proficient"
	| "mastered";

export type SkillFreshnessStatus =
	| "fresh"
	| "cooling"
	| "decayed"
	| "suspended";

export type EffectiveFreshnessStatus = SkillFreshnessStatus | null;

export type SkillTopicActionType = "review" | "practice" | "explore";

export type RecommendedNextReasonSource =
	| "targeted_review"
	| "freshness_decay"
	| "weak_skill"
	| "diagnostic_priority"
	| "next_unassessed"
	| "reinforcement";

export interface SkillProgressSummaryCounts {
	totalSkillsCount: number;
	assessedSkillsCount: number;
	needsImprovementCount: number;
	developingCount: number;
	proficientCount: number;
	masteredCount: number;
	notAssessedCount: number;
	dueReviewsCount: number;
	decayedSkillsCount: number;
}

export interface SkillProgressRecommendedNext {
	id: string;
	skillNodeId: string;
	skillName: string;
	topicNodeId: string;
	topicName: string;
	title: string;
	reason: string;
	reasonSource: RecommendedNextReasonSource;
	estimatedMinutes: number;
	ctaLabel: "Start review" | "Start practice" | "Explore topic";
	actionType: SkillTopicActionType;
	missionId: string | null;
	reviewItemId: string | null;
	requiresGeneration: boolean;
}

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
	};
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
	careerTrackId: string;
	configId: string;
	configVersion: number;
	configType: string | null;
	packId: string | null;
	packVersion: string | null;
	skillNodeId: string | null;
	skillNodeName: string | null;
	skillNodeType: string | null;
	eventType: ScoreLedgerEventType;
	missionAttemptId: string | null;
	scorecardId: string | null;
	sprintDayId: string | null;
	correctsEntryId: string | null;
	isSuperseded: boolean;
	isMasteryEligible: boolean;
	normalizedScore: number;
	pointsDelta: number;
	evidence: ScoreLedgerEvidence;
	createdAt: string;
}

export interface DailyScoreSnapshot {
	calendarDate: string;
	scoreConfigId: string | null;
	mastery: number;
	consistency: number;
	practicePoints: number;
	peerPoints: number;
	preMentorScore: number;
	mentorScore: number | null;
	mentorPoints: number | null;
	readinessScore: number | null;
}

export interface SkillMapWeakConcept {
	conceptNodeId: string | null;
	name: string;
	reason: string;
	reviewItemId: string | null;
	dueDate: string | null;
}

export interface SkillMapUnassessedConcept {
	conceptNodeId: string;
	name: string;
	chapterNodeId: string;
	chapterName: string;
}

export interface SkillMapChapterSummary {
	chapterNodeId: string;
	name: string;
	slug: string;
	isCheckpointRequired: boolean;
	checkpointPassed: boolean;
	conceptCount: number;
	completedMissions: number;
	totalMissions: number;
	status: SkillProficiencyStatus;
	masteryPercent: number | null;
	lastPracticedAt: string | null;
	actionType: SkillTopicActionType;
	missionId: string | null;
	reviewItemId: string | null;
	estimatedMinutes: number;
	dueReviewsCount: number;
	weakConceptNames: string[];
	requiresGeneration: boolean;
}

/** Enriched live Skill Map node aligned with backend `SkillMapNodeEnrichedView`. */
export interface SkillProgress {
	skillNodeId: string;
	name: string;
	slug: string;
	weight: number;
	isMustHave: boolean;
	status: SkillProficiencyStatus;
	masteryScore: number;
	masteryPercent: number | null;
	baseMastery: number;
	bestScore: number;
	freshnessFactor: number;
	freshnessStatus: SkillFreshnessStatus;
	effectiveFreshnessStatus: EffectiveFreshnessStatus;
	decayDays: number;
	decaySuspended: boolean;
	lastPracticedAt: string | null;
	assessmentsCount: number;
	checkpointPassed: boolean;
	requiredCheckpointTopicsCount: number;
	passedCheckpointTopicsCount: number;
	completedMissionsCount: number;
	totalMissionsCount: number;
	dueReviewsCount: number;
	weakConcepts: SkillMapWeakConcept[];
	unassessedConcepts: SkillMapUnassessedConcept[];
	recommendedMission: MissionCatalogItem | null;
	chapters: SkillMapChapterSummary[];
}

export interface SkillMapQueryFilters {
	status?: "all" | SkillProficiencyStatus;
	search?: string;
}

export interface SkillMapResponse {
	enrollmentId: string;
	careerTrackId: string;
	careerTrackSlug: string;
	careerTrackName: string;
	packId: string | null;
	packVersion: string | null;
	overallMastery: number;
	assessedSkillsCount: number;
	totalSkillsCount: number;
	requiredCheckpointsPassed: number;
	requiredCheckpointsTotal: number;
	decaySuspendedByPassExpiry: boolean;
	summary: SkillProgressSummaryCounts;
	recommendedNext: SkillProgressRecommendedNext | null;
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
	accessState: CareerQuestAccessState;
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
		missingCheckpointTopicIds: string[];
		checkpointsMet: boolean;
		hasActivePaidPass: boolean;
		missingRequirements: string[];
		moduleAvailableInCurrentPhase: boolean;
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

/** Aligned with backend `ReadinessBreakdownResponse` (`GET /api/v1/scoring/enrollments/:id/readiness`). */
export interface ReadinessSummary {
	asOfDate: string;
	enrollmentId: string;
	userId: string;
	careerTrackId: string;
	config: ScoringConfiguration;
	scores: {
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
		availableInCurrentPhase: boolean;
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
		availableInCurrentPhase: boolean;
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
	missionId: string;
	attemptId: string;
	calendarDate: string;
	source: "quest_mission" | "chapter_checkpoint" | "daily_quest" | "review";
	title: string;
	baseXp: number;
	awardedXp: number;
	capApplied: boolean;
	capReason: string | null;
	createdAt: string;
}

export type CareerRoadMilestone = CareerRoadMilestoneView;

export interface Achievement {
	code: string;
	category: "readiness" | "preparation" | "peer";
	title: string;
	description: string;
	passportEligible: boolean;
	earned: boolean;
	earnedAt: string | null;
}

export interface WeeklyStreakDay {
	calendarDate: string;
	dayLabel: string;
	status: "active" | "rest" | "paused" | "missed";
	focusedMinutes: number;
}

export interface AchievementsAndRoadResponse {
	accessState: CareerQuestAccessState;
	careerTrackName: string;
	xpTotal: number;
	todayXpEarned: number;
	dailyXpCap: number;
	maxXpPerMissionRepeat: number;
	separationNote: string;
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
	activeConfigVersion: number;
}

/* -------------------------------------------------------------------------- */
/* Backend Wire DTOs & Mappers                                                */
/* -------------------------------------------------------------------------- */

export interface BackendSkillMapChapter {
	chapterNodeId: string;
	name: string;
	slug: string;
	isCheckpointRequired: boolean;
	checkpointPassed: boolean;
	conceptCount: number;
	completedMissions: number;
	totalMissions: number;
	status?: SkillProficiencyStatus;
	masteryPercent?: number | null;
	lastPracticedAt?: string | null;
	actionType?: SkillTopicActionType;
	missionId?: string | null;
	reviewItemId?: string | null;
	estimatedMinutes?: number;
	dueReviewsCount?: number;
	weakConceptNames?: string[];
	requiresGeneration?: boolean;
}

export interface BackendEnrichedSkillMapResponse {
	accessState: CareerQuestAccessState;
	careerTrack: {
		id: string;
		name: string;
		slug: string;
		activePackId: string | null;
		activePackVersion: string | null;
	};
	overview: {
		overallMastery: number;
		consistencyScore: number;
		preMentorScore: number;
		preMentorMaxPoints: number;
		mentorScore: number | null;
		mentorStatus: "pending" | "final";
		mentorAssessmentLevel: MentorAssessmentLevel | null;
		readinessScore: number;
		readinessMaxPoints: number;
		isCompleteReadinessScore: boolean;
		requiredCheckpointsPassed: number;
		requiredCheckpointsTotal: number;
		totalLifetimeActiveDays: number;
		xpTotal: number;
		practiceCredits: number;
		currentStreak: number;
		longestStreak: number;
	};
	summary?: SkillProgressSummaryCounts;
	recommendedNext?: SkillProgressRecommendedNext | null;
	skills: Array<{
		skillNodeId: string;
		name: string;
		slug: string;
		weight: number;
		isMustHave: boolean;
		status: SkillProficiencyStatus;
		masteryScore: number;
		masteryPercent?: number | null;
		baseMastery: number;
		bestScore: number;
		freshnessFactor: number;
		freshnessStatus: SkillFreshnessStatus;
		effectiveFreshnessStatus?: EffectiveFreshnessStatus;
		decayDays: number;
		lastPracticedAt: string | null;
		assessmentsCount: number;
		checkpointPassed: boolean;
		requiredCheckpointTopicsCount: number;
		passedCheckpointTopicsCount: number;
		completedMissions: number;
		totalMissions: number;
		weakConcepts: SkillMapWeakConcept[];
		unassessedConcepts: SkillMapUnassessedConcept[];
		recommendedMission: MissionCatalogItem | null;
		dueReviewsCount: number;
		chapters: BackendSkillMapChapter[];
	}>;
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
	mustHaveFlags: unknown[];
}

export interface BackendReadinessBreakdownResponse {
	asOfDate: string;
	enrollmentId: string;
	userId: string;
	careerTrackId: string;
	configs: {
		scoringWeights: {
			id: string;
			version: number;
			mode: ScoringWeightMode;
			practiceWeight: number;
			peerWeight: number;
			mentorWeight: number;
		};
		unlockThresholds: {
			id: string;
			version: number;
		};
		freshnessRules: {
			id: string;
			version: number;
		};
		practiceCredits: {
			id: string;
			version: number;
		};
	};
	scores: {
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
		readinessScoreUnrounded: number;
		readinessScore: number;
		readinessMaxPoints: number;
		isCompleteReadinessScore: boolean;
	};
	mastery: {
		overallMastery: number;
		assessedSkillsCount: number;
		totalSkillsCount: number;
		totalWeight: number;
		requiredCheckpointsTotal: number;
		requiredCheckpointsPassed: number;
		allRequiredCheckpointsPassed: boolean;
		totalPassedCheckpointsCount: number;
		decaySuspendedByPassExpiry: boolean;
	};
	consistency: ReadinessSummary["consistency"];
	peer: Omit<ReadinessSummary["peer"], "availableInCurrentPhase">;
	mentor: Omit<ReadinessSummary["mentor"], "availableInCurrentPhase">;
	gates: {
		mockInterviewUnlocked: boolean;
		verifiedJobsUnlocked: boolean;
		verifiedJobsEverUnlocked: boolean;
		mockInterviewGate: Omit<
			EligibilityGateSummary["mockInterviewGate"],
			"moduleAvailableInCurrentPhase" | "moduleAvailabilityNote"
		>;
		readinessPassportGate: EligibilityGateSummary["readinessPassportGate"];
		verifiedJobsGate: EligibilityGateSummary["verifiedJobsGate"];
	};
	passState: {
		accessTier: AccessTier;
		status: EnrollmentStatus;
		hasActivePaidPass: boolean;
		isPassExpired: boolean;
		passStartedAt: string | null;
		passExpiresAt: string | null;
		decaySuspended: boolean;
	};
	xpAndEngagement: ReadinessSummary["xpAndEngagement"];
	dailyHistory: Array<{
		calendarDate: string;
		scoreConfigId: string | null;
		snapshot: {
			mastery: number;
			consistency: number;
			practicePoints: number;
			peerPoints: number;
			preMentorScore: number;
			mentorScore: number | null;
			mentorPoints: number | null;
			readinessScore: number;
		};
	}>;
}

export interface BackendScoreLedgerItem {
	id: string;
	enrollmentId: string;
	userId: string;
	careerTrackId: string;
	configId: string;
	configVersion: number | null;
	configType: string | null;
	packId: string | null;
	packVersion: string | null;
	skillNodeId: string | null;
	skillNodeName: string | null;
	skillNodeType: string | null;
	eventType: ScoreLedgerEventType;
	missionAttemptId: string | null;
	scorecardId: string | null;
	sprintDayId: string | null;
	correctsEntryId: string | null;
	isSuperseded: boolean;
	isMasteryEligible?: boolean;
	normalizedScore: number;
	pointsDelta: number;
	evidence: ScoreLedgerEvidence;
	createdAt: string;
}

export interface BackendCareerRoadResponse {
	accessState: CareerQuestAccessState;
	careerTrack: {
		id: string;
		name: string;
		slug: string;
		activePackId: string | null;
		activePackVersion: string | null;
	};
	careerRoad: {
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
	};
	xpPolicy: {
		dailyXpCap: number;
		maxXpPerMissionRepeat: number;
		maxScoredRepeatsPerMissionPerDay: number;
		dailyQuestXp: number;
		chapterCheckpointXp: number;
		separationNote: string;
	};
	recentXpEvents: XPEvent[];
	streak: {
		currentStreak: number;
		longestStreak: number;
		activeToday: boolean;
		sevenDayActivity: Array<{
			calendarDate: string;
			isActiveDay: boolean;
			dayType: string;
			focusedMinutes: number;
		}>;
	};
	achievements: {
		earned: Array<{
			code: string;
			category: "readiness" | "preparation" | "peer";
			title: string;
			earnedAt: string;
			passportEligible: boolean;
		}>;
		catalog: Achievement[];
		currentEligibility: {
			mockInterviewUnlocked: boolean;
			verifiedJobsUnlocked: boolean;
			verifiedJobsEverUnlocked: boolean;
			readinessPassportEligibleForApproval: boolean;
		};
	};
}

export function mapBackendEnrichedSkillMap(
	raw: BackendEnrichedSkillMapResponse,
	enrollmentId: string,
): SkillMapResponse {
	const skills: SkillProgress[] = (raw.skills ?? []).map((skill) => {
		const isAssessed = skill.status !== "not_assessed";
		const chapters: SkillMapChapterSummary[] = Array.isArray(skill.chapters)
			? skill.chapters.map((chapter) => ({
					chapterNodeId: chapter.chapterNodeId,
					name: chapter.name,
					slug: chapter.slug,
					isCheckpointRequired: chapter.isCheckpointRequired,
					checkpointPassed: chapter.checkpointPassed,
					conceptCount: chapter.conceptCount,
					completedMissions: chapter.completedMissions,
					totalMissions: chapter.totalMissions,
					status: chapter.status ?? "not_assessed",
					masteryPercent:
						chapter.masteryPercent !== undefined
							? chapter.masteryPercent
							: null,
					lastPracticedAt: chapter.lastPracticedAt ?? null,
					actionType: chapter.actionType ?? "explore",
					missionId: chapter.missionId ?? null,
					reviewItemId: chapter.reviewItemId ?? null,
					estimatedMinutes: chapter.estimatedMinutes ?? 15,
					dueReviewsCount: chapter.dueReviewsCount ?? 0,
					weakConceptNames: Array.isArray(chapter.weakConceptNames)
						? chapter.weakConceptNames
						: [],
					requiresGeneration:
						chapter.requiresGeneration ?? chapter.missionId == null,
				}))
			: [];

		return {
			skillNodeId: skill.skillNodeId,
			name: skill.name,
			slug: skill.slug,
			weight: skill.weight,
			isMustHave: skill.isMustHave,
			status: skill.status,
			masteryScore: skill.masteryScore,
			masteryPercent:
				skill.masteryPercent !== undefined
					? skill.masteryPercent
					: isAssessed
						? Math.round(skill.masteryScore)
						: null,
			baseMastery: skill.baseMastery,
			bestScore: skill.bestScore,
			freshnessFactor: skill.freshnessFactor,
			freshnessStatus: skill.freshnessStatus,
			effectiveFreshnessStatus:
				skill.effectiveFreshnessStatus !== undefined
					? skill.effectiveFreshnessStatus
					: isAssessed
						? skill.freshnessStatus
						: null,
			decayDays: skill.decayDays,
			decaySuspended: skill.freshnessStatus === "suspended",
			lastPracticedAt: skill.lastPracticedAt,
			assessmentsCount: skill.assessmentsCount,
			checkpointPassed: skill.checkpointPassed,
			requiredCheckpointTopicsCount: skill.requiredCheckpointTopicsCount,
			passedCheckpointTopicsCount: skill.passedCheckpointTopicsCount,
			completedMissionsCount: skill.completedMissions,
			totalMissionsCount: skill.totalMissions,
			dueReviewsCount: skill.dueReviewsCount,
			weakConcepts: Array.isArray(skill.weakConcepts) ? skill.weakConcepts : [],
			unassessedConcepts: Array.isArray(skill.unassessedConcepts)
				? skill.unassessedConcepts
				: [],
			recommendedMission: skill.recommendedMission ?? null,
			chapters,
		};
	});

	const assessedSkillsCount = skills.filter(
		(s) => s.status !== "not_assessed",
	).length;
	const summary: SkillProgressSummaryCounts = raw.summary ?? {
		totalSkillsCount: skills.length,
		assessedSkillsCount,
		needsImprovementCount: skills.filter(
			(s) => s.status === "needs_improvement",
		).length,
		developingCount: skills.filter((s) => s.status === "developing").length,
		proficientCount: skills.filter((s) => s.status === "proficient").length,
		masteredCount: skills.filter((s) => s.status === "mastered").length,
		notAssessedCount: skills.filter((s) => s.status === "not_assessed").length,
		dueReviewsCount: skills.reduce((sum, s) => sum + s.dueReviewsCount, 0),
		decayedSkillsCount: skills.filter(
			(s) => s.status !== "not_assessed" && s.freshnessStatus === "decayed",
		).length,
	};

	return {
		enrollmentId,
		careerTrackId: raw.careerTrack.id,
		careerTrackSlug: raw.careerTrack.slug,
		careerTrackName: raw.careerTrack.name,
		packId: raw.careerTrack.activePackId,
		packVersion: raw.careerTrack.activePackVersion,
		overallMastery: raw.overview.overallMastery,
		assessedSkillsCount: summary.assessedSkillsCount,
		totalSkillsCount: summary.totalSkillsCount,
		requiredCheckpointsPassed: raw.overview.requiredCheckpointsPassed,
		requiredCheckpointsTotal: raw.overview.requiredCheckpointsTotal,
		decaySuspendedByPassExpiry: raw.accessState.isPassExpired,
		summary,
		recommendedNext: raw.recommendedNext ?? null,
		skills,
		strengths: Array.isArray(raw.strengths) ? raw.strengths : [],
		weaknesses: Array.isArray(raw.weaknesses) ? raw.weaknesses : [],
		accessState: raw.accessState,
	};
}

export function mapBackendReadinessResponse(
	raw: BackendReadinessBreakdownResponse,
): ReadinessSummary {
	const sw = raw.configs.scoringWeights;
	const modeLabel =
		sw.mode === "full_45_15_40"
			? `Full product (${sw.practiceWeight} / ${sw.peerWeight} / ${sw.mentorWeight})`
			: `Pre-Peer (${sw.practiceWeight} / ${sw.peerWeight} / ${sw.mentorWeight})`;

	const dailyHistory: DailyScoreSnapshot[] = [...(raw.dailyHistory ?? [])]
		.sort((a, b) => a.calendarDate.localeCompare(b.calendarDate))
		.map((entry) => ({
			calendarDate: entry.calendarDate,
			scoreConfigId: entry.scoreConfigId,
			mastery: entry.snapshot.mastery,
			consistency: entry.snapshot.consistency,
			practicePoints: entry.snapshot.practicePoints,
			peerPoints: entry.snapshot.peerPoints,
			preMentorScore: entry.snapshot.preMentorScore,
			mentorScore: entry.snapshot.mentorScore,
			mentorPoints: entry.snapshot.mentorPoints,
			readinessScore:
				entry.snapshot.mentorPoints !== null
					? entry.snapshot.readinessScore
					: null,
		}));

	return {
		asOfDate: raw.asOfDate,
		enrollmentId: raw.enrollmentId,
		userId: raw.userId,
		careerTrackId: raw.careerTrackId,
		config: {
			id: sw.id,
			version: sw.version,
			mode: sw.mode,
			label: modeLabel,
			practiceWeight: sw.practiceWeight,
			peerWeight: sw.peerWeight,
			mentorWeight: sw.mentorWeight,
			practiceInternal: {
				mastery: 0.75,
				consistency: 0.25,
			},
			masteryBestOfLast: {
				best: 3,
				last: 5,
			},
			unlockThresholds: {
				configId: raw.configs.unlockThresholds.id,
				configVersion: raw.configs.unlockThresholds.version,
				mockInterviewMinPreMentorScore:
					raw.gates.mockInterviewGate.requiredPreMentorScore,
				mockInterviewRequireAllCheckpoints:
					raw.gates.mockInterviewGate.requireAllCheckpoints,
				passportMinQualifyingInterviews:
					raw.gates.readinessPassportGate.requiredInterviewsCount,
				verifiedJobsInitialReadinessScore:
					raw.gates.verifiedJobsGate.initialThreshold,
				verifiedJobsContinuedReadinessScore:
					raw.gates.verifiedJobsGate.continuedThreshold,
			},
		},
		scores: {
			...raw.scores,
			readinessScoreUnrounded: raw.scores.isCompleteReadinessScore
				? raw.scores.readinessScoreUnrounded
				: null,
			readinessScore: raw.scores.isCompleteReadinessScore
				? raw.scores.readinessScore
				: null,
		},
		mastery: raw.mastery,
		consistency: raw.consistency,
		peer: {
			...raw.peer,
			availableInCurrentPhase: true,
		},
		mentor: {
			...raw.mentor,
			availableInCurrentPhase: true,
		},
		gates: {
			mockInterviewUnlocked: raw.gates.mockInterviewUnlocked,
			verifiedJobsUnlocked: raw.gates.verifiedJobsUnlocked,
			verifiedJobsEverUnlocked: raw.gates.verifiedJobsEverUnlocked,
			mockInterviewGate: {
				...raw.gates.mockInterviewGate,
				moduleAvailableInCurrentPhase: true,
				moduleAvailabilityNote: raw.gates.mockInterviewGate.unlocked
					? "Professional Mock Interviews are unlocked. Book your weekly 10-minute session under Interviews."
					: "Complete the requirements above to unlock weekly 10-minute Professional Mock Interviews.",
			},
			readinessPassportGate: raw.gates.readinessPassportGate,
			verifiedJobsGate: raw.gates.verifiedJobsGate,
		},
		dailyHistory,
		passState: raw.passState,
		xpAndEngagement: raw.xpAndEngagement,
	};
}

const MASTERY_ELIGIBLE_EVENTS = new Set<ScoreLedgerEventType>([
	"diagnostic",
	"quest_mission",
	"chapter_checkpoint",
	"daily_quest",
	"mentor_scorecard",
]);

export function mapBackendScoreLedgerPage(
	result: PaginatedResult<BackendScoreLedgerItem>,
): ScoreLedgerListResponse {
	const items: ScoreLedgerEntry[] = result.items.map((item) => ({
		...item,
		configVersion: item.configVersion ?? 1,
		isMasteryEligible:
			typeof item.isMasteryEligible === "boolean"
				? item.isMasteryEligible
				: MASTERY_ELIGIBLE_EVENTS.has(item.eventType),
		evidence: item.evidence ?? {},
	}));

	return {
		items,
		total: result.meta.total,
		page: result.meta.page,
		limit: result.meta.limit,
		activeConfigVersion: items[0]?.configVersion ?? 1,
	};
}

export function mapBackendCareerRoadResponse(
	raw: BackendCareerRoadResponse,
): AchievementsAndRoadResponse {
	const milestones = Array.isArray(raw.careerRoad.milestones)
		? raw.careerRoad.milestones
		: [];
	const nextMilestone =
		raw.careerRoad.nextLevel !== null
			? (milestones.find((m) => m.level === raw.careerRoad.nextLevel) ?? null)
			: null;

	const catalog = Array.isArray(raw.achievements.catalog)
		? raw.achievements.catalog
		: [];
	const earnedAchievements = catalog.filter((a) => a.earned);
	const upcomingAchievements = catalog.filter((a) => !a.earned);

	const weeklyActivity: WeeklyStreakDay[] = (
		raw.streak.sevenDayActivity ?? []
	).map((day) => {
		const isoDow = getIsoDayOfWeek(day.calendarDate);
		const dayLabel = getShortDayNameFromIsoWeekday(isoDow);
		let status: WeeklyStreakDay["status"] = "missed";
		if (day.isActiveDay) {
			status = "active";
		} else if (
			day.dayType === "exam_pause" ||
			day.dayType === "holiday_pause" ||
			day.dayType === "extended_pause"
		) {
			status = "paused";
		} else if (day.dayType === "rest") {
			status = "rest";
		}
		return {
			calendarDate: day.calendarDate,
			dayLabel,
			status,
			focusedMinutes: day.focusedMinutes,
		};
	});

	return {
		accessState: raw.accessState,
		careerTrackName: raw.careerTrack.name,
		xpTotal: raw.careerRoad.xpTotal,
		todayXpEarned: raw.careerRoad.dailyXpEarned,
		dailyXpCap: raw.careerRoad.dailyXpCap,
		maxXpPerMissionRepeat: raw.xpPolicy.maxXpPerMissionRepeat,
		separationNote: raw.xpPolicy.separationNote,
		currentLevel: raw.careerRoad.currentLevel,
		currentTitle: raw.careerRoad.currentLevelTitle,
		nextMilestone,
		progressToNextPercent: raw.careerRoad.progressPercentInLevel,
		milestones,
		recentXpEvents: Array.isArray(raw.recentXpEvents) ? raw.recentXpEvents : [],
		earnedAchievements,
		upcomingAchievements,
		currentEligibility: {
			...raw.achievements.currentEligibility,
			hasActivePaidPass: raw.accessState.hasActivePaidPass,
			isPassExpired: raw.accessState.isPassExpired,
		},
		streak: {
			currentStreak: raw.streak.currentStreak,
			longestStreak: raw.streak.longestStreak,
			activeToday: raw.streak.activeToday,
			weeklyActivity,
		},
	};
}

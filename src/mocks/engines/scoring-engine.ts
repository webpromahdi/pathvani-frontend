import type {
	MissionAttempt,
	ReviewQueueItem,
} from "@/api/contracts/learner/career-quest";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	Achievement,
	AchievementsAndRoadResponse,
	CareerRoadMilestone,
	DailyScoreSnapshot,
	EligibilityGateSummary,
	MentorAssessmentLevel,
	PersistedAchievementRecord,
	ReadinessSummary,
	ScoreLedgerEntry,
	ScoringConfiguration,
	ScoringWeightMode,
	SkillMapResponse,
	SkillProficiencyStatus,
	SkillProgress,
	WeeklyStreakDay,
	XPEvent,
} from "@/api/contracts/learner/scoring";
import type {
	StoredSprintDay,
	StreakComputationResult,
} from "@/api/contracts/learner/sprint";
import {
	addCalendarDays,
	diffCalendarDays,
	getDayNameFromIsoWeekday,
	getIsoDayOfWeek,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { hasActivePaidPass, isPassExpired } from "@/lib/learner-stage";
import {
	SCORING_WEIGHT_PRESETS,
	scoringConfig,
	xpCapsConfig,
} from "@/mocks/config/policy-defaults";
import { getTrackMissions, getTrackPack } from "@/mocks/data/career-quest";

export function isSprintDayExcludedFromPlanned(
	day: Pick<StoredSprintDay, "dayType" | "pauseStatus">,
): boolean {
	if (day.dayType === "rest") return true;
	if (day.dayType === "exam_pause" || day.dayType === "holiday_pause") {
		return (
			day.pauseStatus === "self_declared" || day.pauseStatus === "approved"
		);
	}
	if (day.dayType === "extended_pause") {
		return day.pauseStatus === "approved";
	}
	return false;
}

export function isFreshnessPauseDay(
	day: Pick<StoredSprintDay, "dayType" | "pauseStatus">,
): boolean {
	if (day.dayType === "exam_pause" || day.dayType === "holiday_pause") {
		return (
			day.pauseStatus === "self_declared" || day.pauseStatus === "approved"
		);
	}
	if (day.dayType === "extended_pause") {
		return day.pauseStatus === "approved";
	}
	return false;
}

export function isSprintDayActive(
	day: Pick<StoredSprintDay, "isActiveDay" | "focusedMinutes" | "plannedTasks">,
	activeDayMinMinutes: number = scoringConfig.activeDayMinMinutes,
): boolean {
	if (day.isActiveDay) return true;
	if (day.focusedMinutes >= activeDayMinMinutes) return true;
	const completedTasks = day.plannedTasks.filter((task) => task.completed);
	const hasDailyQuest = completedTasks.some(
		(task) => task.taskType === "daily_quest",
	);
	const hasAdditionalTask = completedTasks.some(
		(task) => task.taskType !== "daily_quest",
	);
	return hasDailyQuest && hasAdditionalTask;
}

export function computeEnrollmentStreak(params: {
	enrollment: Enrollment;
	sprintDaysList: readonly StoredSprintDay[];
	activeDayMinMinutes?: number;
	asOfDate?: Date;
}): StreakComputationResult {
	const {
		enrollment,
		sprintDaysList,
		activeDayMinMinutes = scoringConfig.activeDayMinMinutes,
		asOfDate = new Date(),
	} = params;

	const rawAsOfDateStr = toDhakaDateString(asOfDate);
	const expired = isPassExpired(enrollment, asOfDate);

	let effectiveAsOfDate = rawAsOfDateStr;
	if (expired && enrollment.passExpiresAt) {
		const expiryStr = toDhakaDateString(enrollment.passExpiresAt);
		if (expiryStr < effectiveAsOfDate) {
			effectiveAsOfDate = expiryStr;
		}
	}

	const activeDates = new Set<string>();
	const protectedDates = new Set<string>();

	for (const day of sprintDaysList) {
		if (day.calendarDate > effectiveAsOfDate) continue;
		if (isSprintDayActive(day, activeDayMinMinutes)) {
			activeDates.add(day.calendarDate);
		}
		if (isSprintDayExcludedFromPlanned(day)) {
			protectedDates.add(day.calendarDate);
		}
	}

	const sortedActive = Array.from(activeDates).sort();
	const earliest = sortedActive[0] ?? null;
	const lastActiveDate = sortedActive[sortedActive.length - 1] ?? null;
	const activeToday = activeDates.has(effectiveAsOfDate);

	if (!earliest || !lastActiveDate) {
		return {
			currentStreak: 0,
			longestStreak: enrollment.longestStreak ?? 0,
			activeToday: false,
			lastActiveDate: null,
			effectiveAsOfDate,
		};
	}

	let computedLongest = 0;
	let running = 0;
	const totalSpan = diffCalendarDays(earliest, lastActiveDate);
	for (let offset = 0; offset <= totalSpan; offset += 1) {
		const dateStr = addCalendarDays(earliest, offset);
		if (activeDates.has(dateStr)) {
			running += 1;
			if (running > computedLongest) computedLongest = running;
		} else if (!protectedDates.has(dateStr)) {
			running = 0;
		}
	}

	let currentStreak = 0;
	let cursor = activeToday
		? effectiveAsOfDate
		: addCalendarDays(effectiveAsOfDate, -1);

	while (cursor >= earliest) {
		if (activeDates.has(cursor)) {
			currentStreak += 1;
		} else if (!protectedDates.has(cursor)) {
			break;
		}
		cursor = addCalendarDays(cursor, -1);
	}

	return {
		currentStreak,
		longestStreak: Math.max(
			enrollment.longestStreak ?? 0,
			computedLongest,
			currentStreak,
		),
		activeToday,
		lastActiveDate,
		effectiveAsOfDate,
	};
}

/** Stabilizes IEEE-754 floating noise while keeping unrounded precision for eligibility checks (Doc §7.10). */
export function normalizeFloat(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.round(value * 1e9) / 1e9;
}

/** 2-decimal display rounding (never used before eligibility comparisons). */
export function roundTo2(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.round((normalizeFloat(value) + Number.EPSILON) * 100) / 100;
}

export function clamp(value: number, min: number, max: number): number {
	if (!Number.isFinite(value)) return min;
	return Math.min(max, Math.max(min, value));
}

/** Builds a versioned ScoringConfiguration from the active scoring weight mode. */
export function buildScoringConfiguration(
	mode: ScoringWeightMode = scoringConfig.mode,
): ScoringConfiguration {
	const preset = SCORING_WEIGHT_PRESETS[mode];
	return {
		id: preset.configId,
		version: preset.configVersion,
		mode: preset.mode,
		label: preset.label,
		practiceWeight: preset.practiceWeight,
		peerWeight: preset.peerWeight,
		mentorWeight: preset.mentorWeight,
		practiceInternal: { ...scoringConfig.practiceInternal },
		peerInternal: { ...scoringConfig.peerInternal },
		consistencyWindowDays: scoringConfig.consistencyWindowDays,
		consistencyHalfLifeDays: scoringConfig.consistencyHalfLifeDays,
		activeDayMinMinutes: scoringConfig.activeDayMinMinutes,
		masteryBestOfLast: { ...scoringConfig.masteryBestOfLast },
		unlockThresholds: {
			configId: "cfg_unlock_thresholds_v1",
			configVersion: 1,
			mockInterviewMinPreMentorScore:
				scoringConfig.mockInterviewMinPreMentorScore,
			mockInterviewRequireAllCheckpoints:
				scoringConfig.mockInterviewRequireAllCheckpoints,
			passportMinQualifyingInterviews:
				scoringConfig.passportMinQualifyingInterviews,
			verifiedJobsInitialReadinessScore:
				scoringConfig.verifiedJobsInitialReadinessScore,
			verifiedJobsContinuedReadinessScore:
				scoringConfig.verifiedJobsContinuedReadinessScore,
			mentorAssessmentLevels: { ...scoringConfig.mentorAssessmentLevels },
		},
		freshnessRules: {
			configId: "cfg_freshness_rules_v1",
			configVersion: 1,
			gracePeriodDays: scoringConfig.freshnessGracePeriodDays,
			dailyDecayPercent: scoringConfig.freshnessDailyDecayPercent,
			floorRatioOfBestScore: scoringConfig.freshnessFloorRatioOfBestScore,
			restoreOnPassScoreMin: scoringConfig.freshnessRestoreOnPassScoreMin,
		},
		xpCaps: {
			configId: xpCapsConfig.configId,
			configVersion: xpCapsConfig.configVersion,
			dailyXpCap: xpCapsConfig.dailyXpCap,
			maxXpPerMissionRepeat: xpCapsConfig.maxXpPerMissionRepeat,
			maxScoredRepeatsPerMissionPerDay:
				xpCapsConfig.maxScoredRepeatsPerMissionPerDay,
			dailyQuestXp: xpCapsConfig.dailyQuestXp,
			chapterCheckpointXp: xpCapsConfig.chapterCheckpointXp,
		},
		effectiveFrom: "2026-01-01T00:00:00.000Z",
	};
}

export interface EffectiveLedgerEntry {
	originalEntry: ScoreLedgerEntry;
	latestCorrection: ScoreLedgerEntry | null;
	effectiveNormalizedScore: number;
	effectiveSkillNodeId: string | null;
	correctionCount: number;
}

/**
 * Mirrors backend `resolveEffectiveLedgerEntries`:
 * resolves append-only `scorecard_correction` chains without modifying historical entries.
 */
export function resolveEffectiveLedgerEntries(
	entries: readonly ScoreLedgerEntry[],
): EffectiveLedgerEntry[] {
	const byId = new Map<string, ScoreLedgerEntry>();
	for (const entry of entries) byId.set(entry.id, entry);

	function findRootId(entryId: string): string {
		const visited = new Set<string>();
		let currentId = entryId;
		while (!visited.has(currentId)) {
			visited.add(currentId);
			const current = byId.get(currentId);
			if (!current?.correctsEntryId || !byId.has(current.correctsEntryId))
				break;
			currentId = current.correctsEntryId;
		}
		return currentId;
	}

	const latestCorrectionByRoot = new Map<
		string,
		{ correction: ScoreLedgerEntry; count: number }
	>();

	for (const entry of entries) {
		if (entry.eventType !== "scorecard_correction" || !entry.correctsEntryId) {
			continue;
		}
		const rootId = findRootId(entry.id);
		if (rootId === entry.id) continue;
		const existing = latestCorrectionByRoot.get(rootId);
		if (!existing) {
			latestCorrectionByRoot.set(rootId, { correction: entry, count: 1 });
			continue;
		}
		const isNewer =
			entry.createdAt > existing.correction.createdAt ||
			(entry.createdAt === existing.correction.createdAt &&
				entry.id > existing.correction.id);
		latestCorrectionByRoot.set(rootId, {
			correction: isNewer ? entry : existing.correction,
			count: existing.count + 1,
		});
	}

	const result: EffectiveLedgerEntry[] = [];
	for (const entry of entries) {
		if (entry.eventType === "scorecard_correction") continue;
		const chain = latestCorrectionByRoot.get(entry.id);
		const latestCorrection = chain?.correction ?? null;
		result.push({
			originalEntry: entry,
			latestCorrection,
			effectiveNormalizedScore: latestCorrection
				? latestCorrection.normalizedScore
				: entry.normalizedScore,
			effectiveSkillNodeId:
				latestCorrection?.skillNodeId ?? entry.skillNodeId ?? null,
			correctionCount: chain?.count ?? 0,
		});
	}

	return result;
}

/** Mirrors backend `mapMasteryScoreToStatus` (Doc §4.10). Unassessed skills are never failed. */
export function mapMasteryScoreToStatus(
	effectiveMastery: number,
	assessmentsCount: number,
): SkillProficiencyStatus {
	if (assessmentsCount === 0) return "not_assessed";
	if (effectiveMastery < 40) return "needs_improvement";
	if (effectiveMastery < 60) return "developing";
	if (effectiveMastery < 80) return "proficient";
	return "mastered";
}

/** Mirrors backend `computeBestOfLastAverage` (Doc §7.4). */
export function computeBestOfLastAverage(
	scores: readonly number[],
	best: number,
	last: number,
): { average: number; windowScoresUsed: number[] } {
	if (scores.length === 0) return { average: 0, windowScoresUsed: [] };
	const recentWindow = scores.slice(-last);
	const sortedDesc = [...recentWindow].sort((a, b) => b - a);
	const selected = sortedDesc.slice(0, Math.min(best, sortedDesc.length));
	const sum = selected.reduce((acc, value) => acc + value, 0);
	return {
		average: normalizeFloat(clamp(sum / selected.length, 0, 100)),
		windowScoresUsed: selected,
	};
}

/** Mirrors backend `computeFreshnessInterval` (Doc §7.5 & §7.17). */
export function computeFreshnessInterval(params: {
	lastPracticedDate: string;
	asOfDateStr: string;
	decayCutoffDate: string | null;
	suspendAllDecay: boolean;
	pauseDates: ReadonlySet<string>;
	freshnessRules: ScoringConfiguration["freshnessRules"];
}) {
	const {
		lastPracticedDate,
		asOfDateStr,
		decayCutoffDate,
		suspendAllDecay,
		pauseDates,
		freshnessRules,
	} = params;

	const rawElapsedDays = Math.max(
		0,
		diffCalendarDays(lastPracticedDate, asOfDateStr),
	);

	if (suspendAllDecay || rawElapsedDays === 0) {
		return {
			rawElapsedDays,
			pausedDays: 0,
			expiredSuspensionDays: suspendAllDecay ? rawElapsedDays : 0,
			effectiveInactiveDays: 0,
			decayDays: 0,
			freshnessFactor: 1,
			decaySuspended: suspendAllDecay,
		};
	}

	const effectiveEnd =
		decayCutoffDate && decayCutoffDate < asOfDateStr
			? decayCutoffDate
			: asOfDateStr;
	const decaySuspendedByCutoff =
		decayCutoffDate !== null && decayCutoffDate < asOfDateStr;

	if (effectiveEnd <= lastPracticedDate) {
		return {
			rawElapsedDays,
			pausedDays: 0,
			expiredSuspensionDays: rawElapsedDays,
			effectiveInactiveDays: 0,
			decayDays: 0,
			freshnessFactor: 1,
			decaySuspended: decaySuspendedByCutoff,
		};
	}

	const expiredSuspensionDays = Math.max(
		0,
		diffCalendarDays(effectiveEnd, asOfDateStr),
	);

	let pausedDays = 0;
	for (const pauseDate of pauseDates) {
		if (pauseDate > lastPracticedDate && pauseDate <= effectiveEnd) {
			pausedDays += 1;
		}
	}

	const effectiveInactiveDays = Math.max(
		0,
		rawElapsedDays - expiredSuspensionDays - pausedDays,
	);
	const decayDays = Math.max(
		0,
		effectiveInactiveDays - freshnessRules.gracePeriodDays,
	);
	const rawFactor = normalizeFloat(
		1 - (decayDays * freshnessRules.dailyDecayPercent) / 100,
	);
	const freshnessFactor = normalizeFloat(
		clamp(rawFactor, freshnessRules.floorRatioOfBestScore, 1),
	);

	return {
		rawElapsedDays,
		pausedDays,
		expiredSuspensionDays,
		effectiveInactiveDays,
		decayDays,
		freshnessFactor,
		decaySuspended: decaySuspendedByCutoff || pauseDates.has(asOfDateStr),
	};
}

/** Pure Readiness Score calculator aligned with backend `calculateReadinessScoresFromComponents` (Doc §7.2–§7.10). */
export function calculateReadinessScoresFromComponents(input: {
	masteryScore: number;
	consistencyScore: number;
	peerPoints: number;
	mentorScore: number | null;
	config: Pick<
		ScoringConfiguration,
		"practiceWeight" | "peerWeight" | "mentorWeight" | "practiceInternal"
	>;
}) {
	const { masteryScore, consistencyScore, peerPoints, mentorScore, config } =
		input;

	const practiceComposite = normalizeFloat(
		clamp(
			config.practiceInternal.mastery * clamp(masteryScore, 0, 100) +
				config.practiceInternal.consistency * clamp(consistencyScore, 0, 100),
			0,
			100,
		),
	);

	const practiceMaxPoints = config.practiceWeight;
	const practicePointsUnrounded = normalizeFloat(
		clamp((practiceComposite * practiceMaxPoints) / 100, 0, practiceMaxPoints),
	);

	const peerMaxPoints = config.peerWeight;
	const peerPointsUnrounded = normalizeFloat(
		clamp(peerPoints, 0, peerMaxPoints),
	);

	const preMentorMaxPoints = normalizeFloat(practiceMaxPoints + peerMaxPoints);
	const preMentorScoreUnrounded = normalizeFloat(
		clamp(practicePointsUnrounded + peerPointsUnrounded, 0, preMentorMaxPoints),
	);

	const mentorMaxPoints = config.mentorWeight;
	const mentorScoreUnrounded =
		mentorScore !== null ? normalizeFloat(clamp(mentorScore, 0, 100)) : null;
	const mentorPointsUnrounded =
		mentorScoreUnrounded !== null
			? normalizeFloat(
					clamp(
						(mentorScoreUnrounded * mentorMaxPoints) / 100,
						0,
						mentorMaxPoints,
					),
				)
			: null;

	const readinessMaxPoints = normalizeFloat(
		preMentorMaxPoints + mentorMaxPoints,
	);
	const isCompleteReadinessScore = mentorPointsUnrounded !== null;
	const readinessScoreUnrounded =
		mentorPointsUnrounded !== null
			? normalizeFloat(
					clamp(
						preMentorScoreUnrounded + mentorPointsUnrounded,
						0,
						readinessMaxPoints,
					),
				)
			: null;

	return {
		practiceComposite,
		practicePointsUnrounded,
		practicePoints: roundTo2(practicePointsUnrounded),
		practiceMaxPoints,
		peerPointsUnrounded,
		peerPoints: roundTo2(peerPointsUnrounded),
		peerMaxPoints,
		preMentorScoreUnrounded,
		preMentorScore: roundTo2(preMentorScoreUnrounded),
		preMentorMaxPoints,
		mentorScoreUnrounded,
		mentorScore:
			mentorScoreUnrounded !== null ? roundTo2(mentorScoreUnrounded) : null,
		mentorPointsUnrounded,
		mentorPoints:
			mentorPointsUnrounded !== null ? roundTo2(mentorPointsUnrounded) : null,
		mentorMaxPoints,
		readinessScoreUnrounded,
		readinessScore:
			readinessScoreUnrounded !== null
				? roundTo2(readinessScoreUnrounded)
				: null,
		readinessMaxPoints,
		isCompleteReadinessScore,
	};
}

/** Mirrors backend `ACHIEVEMENT_CATALOG` (`src/modules/scoring/achievements.service.ts`). */
export const ACHIEVEMENT_CATALOG: ReadonlyArray<{
	code: string;
	category: "readiness" | "preparation" | "peer";
	title: string;
	description: string;
	requirementText: string;
	passportEligible: boolean;
}> = [
	// Readiness
	{
		code: "EXPLORER",
		category: "readiness",
		title: "Explorer",
		description: "Reach a Pre-Mentor Score of 40 out of 60.",
		requirementText: "Pre-Mentor Score >= 40/60",
		passportEligible: false,
	},
	{
		code: "BUILDER",
		category: "readiness",
		title: "Builder",
		description: "Reach the full Pre-Mentor Score of 60 out of 60.",
		requirementText: "Pre-Mentor Score >= 60/60",
		passportEligible: false,
	},
	{
		code: "INTERVIEW_READY",
		category: "readiness",
		title: "Interview Ready",
		description:
			"Satisfy the Professional Mock Interview eligibility gate (score, checkpoints, and active pass).",
		requirementText: "Pre-Mentor >= 51/60 + required checkpoints + active pass",
		passportEligible: false,
	},
	{
		code: "VERIFIED",
		category: "readiness",
		title: "Verified",
		description:
			"Complete the required qualifying Professional Mock Interviews milestone.",
		requirementText: "3 qualifying Professional Mock Interviews",
		passportEligible: true,
	},
	{
		code: "HIRE_READY",
		category: "readiness",
		title: "Hire Ready",
		description: "Achieve Verified Jobs eligibility.",
		requirementText: "Readiness Score >= 95/100 + 3 qualifying interviews",
		passportEligible: true,
	},
	// Preparation
	{
		code: "FIRST_CHAPTER_CHECKPOINT",
		category: "preparation",
		title: "First Chapter Checkpoint Passed",
		description:
			"Pass your first Career Quest Chapter Checkpoint independently.",
		requirementText: "1 Chapter Checkpoint passed",
		passportEligible: false,
	},
	{
		code: "CAREER_QUEST_CHAPTER_COMPLETED",
		category: "preparation",
		title: "Career Quest Chapter Completed",
		description:
			"Complete all required Chapter Checkpoints for a Career Track skill.",
		requirementText: "All required checkpoints passed in any skill",
		passportEligible: false,
	},
	{
		code: "THIRTY_DAILY_QUESTS",
		category: "preparation",
		title: "Thirty Daily Quests Completed",
		description: "Complete 30 eligible Daily Quest assessments.",
		requirementText: "30 eligible Daily Quests",
		passportEligible: false,
	},
	{
		code: "SEVEN_ACTIVE_DAYS",
		category: "preparation",
		title: "Seven Active Preparation Days",
		description: "Accumulate 7 active preparation days.",
		requirementText: "7 active preparation days",
		passportEligible: false,
	},
	{
		code: "THIRTY_ACTIVE_DAYS",
		category: "preparation",
		title: "Thirty Active Preparation Days",
		description: "Accumulate 30 active preparation days.",
		requirementText: "30 active preparation days",
		passportEligible: false,
	},
	{
		code: "HUNDRED_ACTIVE_DAYS",
		category: "preparation",
		title: "One Hundred Active Preparation Days",
		description: "Accumulate 100 active preparation days.",
		requirementText: "100 active preparation days",
		passportEligible: false,
	},
	{
		code: "PREPARATION_COMEBACK",
		category: "preparation",
		title: "Preparation Comeback",
		description:
			"Return to active preparation after a break or restore a decayed skill.",
		requirementText: "Active return after 7+ day gap or freshness restore",
		passportEligible: false,
	},
	// Peer
	{
		code: "FIRST_PEER_INTERVIEW",
		category: "peer",
		title: "First Peer Interview",
		description: "Complete your first Peer-to-Peer Mock Interview.",
		requirementText: "1 Peer Mock Interview (upcoming phase)",
		passportEligible: false,
	},
	{
		code: "TEN_PEER_INTERVIEWS",
		category: "peer",
		title: "Ten Peer Interviews Completed",
		description: "Complete 10 Peer-to-Peer Mock Interviews.",
		requirementText: "10 Peer Mock Interviews (upcoming phase)",
		passportEligible: false,
	},
	{
		code: "TRUSTED_INTERVIEWER",
		category: "peer",
		title: "Trusted Interviewer",
		description:
			"Submit at least 3 high-quality verified Peer Scorecards as an interviewer.",
		requirementText: "3 high-quality Peer Scorecards (upcoming phase)",
		passportEligible: false,
	},
];

/**
 * Provisional Career Road milestones (XP-based preparation track only).
 * Explicitly separated from professional seniority and Readiness Score (Doc §4.12 & §7.13).
 */
export const CAREER_ROAD_MILESTONES: ReadonlyArray<{
	id: string;
	level: number;
	title: string;
	xpRequired: number;
	rewardLabel: string;
	rewardDetail: string;
}> = [
	{
		id: "road-1",
		level: 1,
		title: "Starter Pace",
		xpRequired: 0,
		rewardLabel: "Quest Log",
		rewardDetail: "Begin your Career Quest learning pathway.",
	},
	{
		id: "road-2",
		level: 2,
		title: "Concept Builder",
		xpRequired: 150,
		rewardLabel: "Foundation Marker",
		rewardDetail: "Completed initial core concept practice.",
	},
	{
		id: "road-3",
		level: 3,
		title: "Steady Practitioner",
		xpRequired: 350,
		rewardLabel: "Practice Badge Frame",
		rewardDetail: "Sustained practice across multiple concepts.",
	},
	{
		id: "road-4",
		level: 4,
		title: "Checkpoint Challenger",
		xpRequired: 650,
		rewardLabel: "Bonus Practice Drills",
		rewardDetail: "Consistent work toward chapter milestones.",
	},
	{
		id: "road-5",
		level: 5,
		title: "Interview Contender",
		xpRequired: 1000,
		rewardLabel: "Preparation Marker",
		rewardDetail: "Deep Career Quest practice commitment.",
	},
	{
		id: "road-6",
		level: 6,
		title: "Track Finisher",
		xpRequired: 1500,
		rewardLabel: "Completion Accent",
		rewardDetail: "Completed extensive preparation practice across the track.",
	},
];

export interface ScoringEngineInput {
	enrollment: Enrollment;
	sprintDays: readonly StoredSprintDay[];
	missionAttempts: readonly MissionAttempt[];
	scoreLedger: readonly ScoreLedgerEntry[];
	reviewQueue: readonly ReviewQueueItem[];
	xpEvents: readonly XPEvent[];
	persistedAchievements: readonly PersistedAchievementRecord[];
	dailyHistory: readonly DailyScoreSnapshot[];
	scoringConfigMode?: ScoringWeightMode;
	asOfDate?: Date;
}

export interface FullScoringEvaluation {
	readiness: ReadinessSummary;
	skillMap: SkillMapResponse;
	achievementsAndRoad: AchievementsAndRoadResponse;
	nextPersistedAchievements: PersistedAchievementRecord[];
}

const MASTERY_ELIGIBLE_EVENTS = new Set<ScoreLedgerEntry["eventType"]>([
	"diagnostic",
	"quest_mission",
	"chapter_checkpoint",
	"daily_quest",
	"mentor_scorecard",
]);

export function computeFullScoringEvaluation(
	input: ScoringEngineInput,
): FullScoringEvaluation {
	const {
		enrollment,
		sprintDays,
		missionAttempts,
		scoreLedger,
		reviewQueue,
		xpEvents,
		persistedAchievements,
		dailyHistory,
		scoringConfigMode = scoringConfig.mode,
		asOfDate = new Date(),
	} = input;

	const config = buildScoringConfiguration(scoringConfigMode);
	const pack = getTrackPack(enrollment.careerTrackSlug);
	const trackMissions = getTrackMissions(enrollment.careerTrackSlug);
	const asOfDateStr = toDhakaDateString(asOfDate);

	const activePaidPass = hasActivePaidPass(enrollment, asOfDate);
	const passExpired = isPassExpired(enrollment, asOfDate);
	const effectiveLedger = resolveEffectiveLedgerEntries(scoreLedger);

	const attemptsById = new Map<string, MissionAttempt>(
		missionAttempts.map((a) => [a.id, a]),
	);

	// 1. Collect pause dates that suspend Skill Freshness decay
	const pauseDates = new Set<string>();
	for (const day of sprintDays) {
		if (isFreshnessPauseDay(day)) pauseDates.add(day.calendarDate);
	}
	const suspendAllDecay = passExpired && enrollment.passExpiresAt === null;
	const decayCutoffDate =
		passExpired && enrollment.passExpiresAt !== null
			? toDhakaDateString(enrollment.passExpiresAt)
			: null;

	// 2. Passed chapter checkpoints (ONLY independent scoring-eligible passes count)
	const passedCheckpointChapterIds = new Set<string>();
	for (const attempt of missionAttempts) {
		if (
			attempt.status === "evaluated" &&
			attempt.passed &&
			attempt.isIndependent &&
			attempt.isScoringEligible
		) {
			const mission = trackMissions.find((m) => m.id === attempt.missionId);
			if (mission?.missionType === "chapter_checkpoint") {
				passedCheckpointChapterIds.add(mission.chapterId);
			}
		}
	}
	// Also respect chapter_checkpoint ledger rows when seeded without individual attempt objects
	for (const eff of effectiveLedger) {
		if (eff.originalEntry.eventType !== "chapter_checkpoint") continue;
		const passed =
			eff.originalEntry.evidence.passed ??
			eff.effectiveNormalizedScore >=
				config.freshnessRules.restoreOnPassScoreMin;
		const eligible = eff.originalEntry.evidence.isScoringEligible !== false;
		const chapterId =
			typeof eff.originalEntry.evidence.calculationInputs?.chapterId ===
			"string"
				? eff.originalEntry.evidence.calculationInputs.chapterId
				: null;
		if (passed && eligible && chapterId) {
			passedCheckpointChapterIds.add(chapterId);
		}
	}

	// 3. Mastery & Freshness per root skill (best 3 of last 5 independent eligible scores)
	type TimelineEvent = {
		kind: "assessment" | "freshness_restore";
		score: number;
		occurredAt: string;
		id: string;
	};
	const timelineBySkill = new Map<string, TimelineEvent[]>();
	for (const skill of pack.skills) timelineBySkill.set(skill.id, []);

	for (const eff of effectiveLedger) {
		const orig = eff.originalEntry;
		const skillId = eff.effectiveSkillNodeId;
		if (!skillId || !timelineBySkill.has(skillId)) continue;

		if (orig.eventType === "freshness_restore") {
			timelineBySkill.get(skillId)?.push({
				kind: "freshness_restore",
				score: eff.effectiveNormalizedScore,
				occurredAt: orig.createdAt,
				id: orig.id,
			});
			continue;
		}

		if (!MASTERY_ELIGIBLE_EVENTS.has(orig.eventType)) continue;
		if (orig.evidence.isScoringEligible === false) continue;
		if (orig.missionAttemptId) {
			const att = attemptsById.get(orig.missionAttemptId);
			if (att && (!att.isIndependent || !att.isScoringEligible)) continue;
		}

		timelineBySkill.get(skillId)?.push({
			kind: "assessment",
			score: clamp(eff.effectiveNormalizedScore, 0, 100),
			occurredAt: orig.createdAt,
			id: orig.id,
		});
	}

	const completedMissionIds = new Set<string>(
		missionAttempts
			.filter((a) => a.status === "evaluated" && a.passed)
			.map((a) => a.missionId),
	);

	const { best, last } = config.masteryBestOfLast;
	const skillsProgress: SkillProgress[] = [];
	let weightedMasterySum = 0;
	let totalWeight = 0;
	let assessedSkillsCount = 0;
	let requiredCheckpointsTotal = 0;
	let requiredCheckpointsPassed = 0;
	const missingCheckpointChapterIds: string[] = [];
	const missingCheckpointTitles: string[] = [];

	for (const skill of pack.skills) {
		const events = [...(timelineBySkill.get(skill.id) ?? [])].sort(
			(a, b) =>
				a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id),
		);

		const assessmentScores: number[] = [];
		let bestScore = 0;
		let lastFreshPracticeAt: string | null = null;

		for (const ev of events) {
			if (ev.kind === "freshness_restore") {
				lastFreshPracticeAt = ev.occurredAt;
				continue;
			}
			assessmentScores.push(ev.score);
			const prefix = computeBestOfLastAverage(assessmentScores, best, last);
			if (prefix.average > bestScore) bestScore = prefix.average;

			if (lastFreshPracticeAt === null) {
				lastFreshPracticeAt = ev.occurredAt;
			} else {
				const priorInterval = computeFreshnessInterval({
					lastPracticedDate: toDhakaDateString(lastFreshPracticeAt),
					asOfDateStr: toDhakaDateString(ev.occurredAt),
					decayCutoffDate,
					suspendAllDecay,
					pauseDates,
					freshnessRules: config.freshnessRules,
				});
				if (
					priorInterval.decayDays === 0 ||
					ev.score >= config.freshnessRules.restoreOnPassScoreMin
				) {
					lastFreshPracticeAt = ev.occurredAt;
				}
			}
		}

		const { average: baseMastery, windowScoresUsed } = computeBestOfLastAverage(
			assessmentScores,
			best,
			last,
		);
		bestScore = Math.max(bestScore, baseMastery);
		const assessmentsCount = assessmentScores.length;
		if (assessmentsCount > 0) assessedSkillsCount += 1;

		const freshness = lastFreshPracticeAt
			? computeFreshnessInterval({
					lastPracticedDate: toDhakaDateString(lastFreshPracticeAt),
					asOfDateStr,
					decayCutoffDate,
					suspendAllDecay,
					pauseDates,
					freshnessRules: config.freshnessRules,
				})
			: {
					rawElapsedDays: 0,
					pausedDays: 0,
					expiredSuspensionDays: 0,
					effectiveInactiveDays: 0,
					decayDays: 0,
					freshnessFactor: 1,
					decaySuspended: passExpired,
				};

		let effectiveMastery = 0;
		if (assessmentsCount > 0 && baseMastery > 0) {
			const decayed = normalizeFloat(baseMastery * freshness.freshnessFactor);
			const floorScore = normalizeFloat(
				bestScore * config.freshnessRules.floorRatioOfBestScore,
			);
			effectiveMastery = normalizeFloat(
				clamp(Math.max(decayed, Math.min(baseMastery, floorScore)), 0, 100),
			);
		}

		const status = mapMasteryScoreToStatus(effectiveMastery, assessmentsCount);
		totalWeight += skill.weight;
		weightedMasterySum += effectiveMastery * skill.weight;

		const skillMissions = trackMissions.filter(
			(m) => m.skillId === skill.id && m.missionType === "standard",
		);
		const completedMissionsCount = skillMissions.filter((m) =>
			completedMissionIds.has(m.id),
		).length;

		let skillReqCount = 0;
		let skillReqPassed = 0;

		const topics = skill.chapters.map((chapter) => {
			const chapterMissions = trackMissions.filter(
				(m) => m.chapterId === chapter.id && m.missionType === "standard",
			);
			const cpMission =
				trackMissions.find(
					(m) =>
						m.chapterId === chapter.id &&
						m.missionType === "chapter_checkpoint",
				) ?? null;
			const cpPassed = passedCheckpointChapterIds.has(chapter.id);

			if (chapter.isCheckpointRequired) {
				skillReqCount += 1;
				requiredCheckpointsTotal += 1;
				if (cpPassed) {
					skillReqPassed += 1;
					requiredCheckpointsPassed += 1;
				} else {
					missingCheckpointChapterIds.push(chapter.id);
					missingCheckpointTitles.push(chapter.title);
				}
			}

			const concepts = chapter.concepts.map((concept) => {
				const missionForConcept =
					chapterMissions.find((m) => m.conceptId === concept.id) ??
					chapterMissions[0] ??
					null;
				const dueReview =
					reviewQueue.find(
						(item) =>
							item.conceptId === concept.id && item.status !== "completed",
					) ?? null;
				const conceptAttempts = missionForConcept
					? missionAttempts.filter(
							(a) =>
								a.missionId === missionForConcept.id &&
								a.status === "evaluated" &&
								a.isIndependent &&
								a.isScoringEligible &&
								a.score !== null,
						)
					: [];
				const conceptBest =
					conceptAttempts.length > 0
						? Math.max(...conceptAttempts.map((a) => a.score ?? 0))
						: null;

				const conceptStatus: SkillProficiencyStatus =
					conceptBest !== null
						? mapMasteryScoreToStatus(conceptBest, conceptAttempts.length)
						: dueReview
							? "needs_improvement"
							: status === "not_assessed"
								? "not_assessed"
								: status;

				return {
					conceptId: concept.id,
					name: concept.name,
					slug: concept.slug,
					status: conceptStatus,
					dueReview,
					missionId: missionForConcept?.id ?? null,
				};
			});

			return {
				chapterId: chapter.id,
				name: chapter.title,
				slug: chapter.slug,
				isCheckpointRequired: chapter.isCheckpointRequired,
				checkpointPassed: cpPassed,
				checkpointMissionId: cpMission?.id ?? null,
				completedMissions: chapterMissions.filter((m) =>
					completedMissionIds.has(m.id),
				).length,
				totalMissions: chapterMissions.length,
				concepts,
			};
		});

		const skillDueReviews = reviewQueue.filter(
			(item) => item.skillId === skill.id && item.status !== "completed",
		);
		const weakConcepts = Array.from(
			new Set([
				...skillDueReviews.map((r) => r.conceptName),
				...topics
					.flatMap((t) => t.concepts)
					.filter(
						(c) =>
							c.status === "needs_improvement" || c.status === "developing",
					)
					.map((c) => c.name),
			]),
		);

		const draftMissionIds = new Set(
			missionAttempts
				.filter((a) => a.status === "in_progress")
				.map((a) => a.missionId),
		);

		const recommendedMissionIds = Array.from(
			new Set([
				...skillMissions
					.filter((m) => draftMissionIds.has(m.id))
					.map((m) => m.id),
				...skillMissions
					.filter((m) => !completedMissionIds.has(m.id))
					.map((m) => m.id),
				...topics
					.filter(
						(t) =>
							t.isCheckpointRequired &&
							!t.checkpointPassed &&
							t.checkpointMissionId,
					)
					.map((t) => t.checkpointMissionId as string),
			]),
		).slice(0, 3);

		const missionById = new Map(trackMissions.map((m) => [m.id, m]));
		const recommendedMissions = recommendedMissionIds
			.map((id) => missionById.get(id))
			.filter((m): m is NonNullable<typeof m> => Boolean(m))
			.map((m) => {
				const hasDraft = draftMissionIds.has(m.id);
				const isCompleted = completedMissionIds.has(m.id);
				return {
					id: m.id,
					title: m.title,
					hasDraft,
					status: hasDraft
						? ("in_progress" as const)
						: isCompleted
							? ("completed" as const)
							: ("available" as const),
				};
			});

		skillsProgress.push({
			skillNodeId: skill.id,
			name: skill.name,
			slug: skill.slug,
			weight: skill.weight,
			isMustHave: skill.isMustHave,
			status,
			masteryScore: roundTo2(effectiveMastery),
			baseMastery: roundTo2(baseMastery),
			bestScore: roundTo2(bestScore),
			freshnessFactor: roundTo2(freshness.freshnessFactor),
			rawElapsedDays: freshness.rawElapsedDays,
			pausedDays: freshness.pausedDays,
			expiredSuspensionDays: freshness.expiredSuspensionDays,
			effectiveInactiveDays: freshness.effectiveInactiveDays,
			decayDays: freshness.decayDays,
			decaySuspended: freshness.decaySuspended,
			lastPracticedAt: lastFreshPracticeAt,
			assessmentsCount,
			windowScoresUsed: windowScoresUsed.map(roundTo2),
			checkpointPassed:
				skillReqCount > 0 ? skillReqPassed === skillReqCount : false,
			requiredCheckpointTopicsCount: skillReqCount,
			passedCheckpointTopicsCount: skillReqPassed,
			completedMissionsCount,
			totalMissionsCount: skillMissions.length,
			weakConcepts,
			recommendedMissionIds,
			recommendedMissions,
			dueReviews: skillDueReviews,
			topics,
		});
	}

	const overallMastery =
		totalWeight > 0
			? normalizeFloat(clamp(weightedMasterySum / totalWeight, 0, 100))
			: 0;

	// 4. Consistency calculation (rolling 28-day exponentially weighted, Doc §7.6 & §7.17)
	let effectiveAsOfDate = asOfDateStr;
	let frozenByPassExpiry = false;
	if (passExpired && enrollment.passExpiresAt) {
		const expiryStr = toDhakaDateString(enrollment.passExpiresAt);
		if (expiryStr < asOfDateStr) {
			effectiveAsOfDate = expiryStr;
			frozenByPassExpiry = true;
		}
	} else if (passExpired) {
		frozenByPassExpiry = true;
	}

	const windowStartDate = addCalendarDays(
		effectiveAsOfDate,
		-(config.consistencyWindowDays - 1),
	);

	const lifetimeActiveDates = new Set<string>();
	for (const day of sprintDays) {
		if (isSprintDayActive(day, config.activeDayMinMinutes)) {
			lifetimeActiveDates.add(day.calendarDate);
		}
	}
	for (const eff of effectiveLedger) {
		if (eff.originalEntry.eventType === "active_day") {
			lifetimeActiveDates.add(toDhakaDateString(eff.originalEntry.createdAt));
		}
	}

	let plannedDaysCount = 0;
	let activeDaysInWindowCount = 0;
	let excludedDaysCount = 0;
	let weightedActiveSum = 0;
	let weightedPlannedSum = 0;

	for (const day of sprintDays) {
		if (
			day.calendarDate < windowStartDate ||
			day.calendarDate > effectiveAsOfDate
		) {
			continue;
		}
		const ageDays = Math.max(
			0,
			diffCalendarDays(day.calendarDate, effectiveAsOfDate),
		);
		const weight = 0.5 ** (ageDays / config.consistencyHalfLifeDays);
		const excluded = isSprintDayExcludedFromPlanned(day);
		const active = isSprintDayActive(day, config.activeDayMinMinutes);

		if (excluded) {
			excludedDaysCount += 1;
			if (active) {
				activeDaysInWindowCount += 1;
				weightedActiveSum += weight;
			}
			continue;
		}
		plannedDaysCount += 1;
		weightedPlannedSum += weight;
		if (active) {
			activeDaysInWindowCount += 1;
			weightedActiveSum += weight;
		}
	}

	let consistencyScore = 0;
	let consistencyRule: "weighted" | "pause_preserved" | "initialized" =
		"initialized";
	if (weightedPlannedSum > 0) {
		consistencyScore = normalizeFloat(
			clamp((100 * weightedActiveSum) / weightedPlannedSum, 0, 100),
		);
		consistencyRule = "weighted";
	} else if (dailyHistory.length > 0) {
		const latestHist = [...dailyHistory].sort((a, b) =>
			b.calendarDate.localeCompare(a.calendarDate),
		)[0];
		consistencyScore = latestHist?.consistency ?? 0;
		consistencyRule = "pause_preserved";
	} else if (activeDaysInWindowCount > 0) {
		consistencyScore = 100;
		consistencyRule = "initialized";
	}

	// 5. Peer & Mentor components (from append-only ledger if seeded for testing finalized states)
	const peerEntries = effectiveLedger.filter(
		(e) => e.originalEntry.eventType === "peer_scorecard",
	);
	const peerComposite =
		peerEntries.length > 0
			? normalizeFloat(
					peerEntries.reduce((s, e) => s + e.effectiveNormalizedScore, 0) /
						peerEntries.length,
				)
			: 0;
	const peerPointsRaw =
		config.peerWeight > 0
			? normalizeFloat((peerComposite * config.peerWeight) / 100)
			: 0;

	const mentorEntries = effectiveLedger.filter(
		(e) => e.originalEntry.eventType === "mentor_scorecard",
	);
	const mentorScores = mentorEntries.map((e) => e.effectiveNormalizedScore);
	const qualifyingMentorCount = mentorScores.length;
	const requiredMentorCount =
		config.unlockThresholds.passportMinQualifyingInterviews;
	const hasFinalMentor = qualifyingMentorCount >= requiredMentorCount;
	const computedMentorScore = hasFinalMentor
		? computeBestOfLastAverage(
				mentorScores,
				scoringConfig.mentorBestOfLast.best,
				scoringConfig.mentorBestOfLast.last,
			).average
		: null;
	const mentorAssessmentLevel: MentorAssessmentLevel | null =
		computedMentorScore === null
			? null
			: computedMentorScore >=
					config.unlockThresholds.mentorAssessmentLevels.jobReadyMin
				? "job_ready"
				: computedMentorScore >=
						config.unlockThresholds.mentorAssessmentLevels.proficientMin
					? "proficient"
					: "developing";

	// 6. Readiness Scores (exact unrounded + 2dp rounded)
	const scores = calculateReadinessScoresFromComponents({
		masteryScore: overallMastery,
		consistencyScore,
		peerPoints: peerPointsRaw,
		mentorScore: computedMentorScore,
		config,
	});

	// 7. Eligibility Gates (evaluated strictly on UNROUNDED underlying scores!)
	const allRequiredCheckpointsPassed = missingCheckpointChapterIds.length === 0;
	const mockScoreThresholdMet =
		scores.preMentorScoreUnrounded >=
		config.unlockThresholds.mockInterviewMinPreMentorScore;
	const checkpointsMet =
		!config.unlockThresholds.mockInterviewRequireAllCheckpoints ||
		allRequiredCheckpointsPassed;
	const mockMissing: string[] = [];
	if (!mockScoreThresholdMet) {
		mockMissing.push(
			`Reach a Pre-Mentor Score of at least ${config.unlockThresholds.mockInterviewMinPreMentorScore}/${scores.preMentorMaxPoints} (currently ${scores.preMentorScore.toFixed(2)}).`,
		);
	}
	if (!checkpointsMet) {
		mockMissing.push(
			`Pass all required Chapter Checkpoints (${requiredCheckpointsPassed}/${requiredCheckpointsTotal} passed).`,
		);
	}
	if (!activePaidPass) {
		mockMissing.push(
			"An active 3-Month Pass is required to unlock Professional Mock Interviews.",
		);
	}
	const mockInterviewUnlocked =
		mockScoreThresholdMet && checkpointsMet && activePaidPass;

	const passportMissing: string[] = [];
	if (!hasFinalMentor) {
		passportMissing.push(
			`Complete at least ${requiredMentorCount} qualifying Professional Mock Interviews (${qualifyingMentorCount}/${requiredMentorCount}).`,
		);
	}

	const everUnlockedJobs = Boolean(enrollment.verifiedJobsEverUnlocked);
	const applicableJobsThreshold = everUnlockedJobs
		? config.unlockThresholds.verifiedJobsContinuedReadinessScore
		: config.unlockThresholds.verifiedJobsInitialReadinessScore;
	const readinessForGate = scores.readinessScoreUnrounded ?? 0;
	const verifiedJobsScoreMet =
		hasFinalMentor && readinessForGate >= applicableJobsThreshold;
	const verifiedJobsUnlocked = hasFinalMentor && verifiedJobsScoreMet;
	const verifiedJobsEverUnlocked = everUnlockedJobs || verifiedJobsUnlocked;
	const jobsMissing: string[] = [];
	if (!hasFinalMentor) {
		jobsMissing.push(
			`Complete at least ${requiredMentorCount} qualifying Professional Mock Interviews.`,
		);
	}
	if (!verifiedJobsScoreMet) {
		jobsMissing.push(
			`Reach a finalized Readiness Score of at least ${applicableJobsThreshold}/100.`,
		);
	}

	const gates: EligibilityGateSummary = {
		mockInterviewUnlocked,
		verifiedJobsUnlocked,
		verifiedJobsEverUnlocked,
		mockInterviewGate: {
			unlocked: mockInterviewUnlocked,
			preMentorScoreUnrounded: scores.preMentorScoreUnrounded,
			requiredPreMentorScore:
				config.unlockThresholds.mockInterviewMinPreMentorScore,
			scoreThresholdMet: mockScoreThresholdMet,
			requireAllCheckpoints:
				config.unlockThresholds.mockInterviewRequireAllCheckpoints,
			requiredCheckpointsTotal,
			requiredCheckpointsPassed,
			missingCheckpointChapterIds,
			missingCheckpointTitles,
			checkpointsMet,
			hasActivePaidPass: activePaidPass,
			missingRequirements: mockMissing,
			moduleAvailableInCurrentPhase: false,
			moduleAvailabilityNote: mockInterviewUnlocked
				? "Eligibility satisfied. Professional Mock Interview booking launches in an upcoming phase."
				: "Professional Mock Interview booking launches in an upcoming phase once eligibility requirements are met.",
		},
		readinessPassportGate: {
			eligibleForApproval: hasFinalMentor,
			requiresHumanApproval: true,
			qualifyingInterviewsCount: qualifyingMentorCount,
			requiredInterviewsCount: requiredMentorCount,
			hasValidMentorScore: hasFinalMentor,
			missingRequirements: passportMissing,
		},
		verifiedJobsGate: {
			unlocked: verifiedJobsUnlocked,
			everUnlocked: verifiedJobsEverUnlocked,
			mode: everUnlockedJobs ? "continued" : "initial",
			readinessScoreUnrounded: readinessForGate,
			applicableThreshold: applicableJobsThreshold,
			initialThreshold:
				config.unlockThresholds.verifiedJobsInitialReadinessScore,
			continuedThreshold:
				config.unlockThresholds.verifiedJobsContinuedReadinessScore,
			scoreThresholdMet: verifiedJobsScoreMet,
			qualifyingInterviewsCount: qualifyingMentorCount,
			requiredInterviewsCount: requiredMentorCount,
			hasValidMentorScore: hasFinalMentor,
			activeSubscriptionRequired: false,
			missingRequirements: jobsMissing,
		},
	};

	// 8. Streak & Weekly activity strip
	const streak = computeEnrollmentStreak({
		enrollment,
		sprintDaysList: sprintDays,
		activeDayMinMinutes: config.activeDayMinMinutes,
		asOfDate,
	});

	// Check Preparation Comeback
	const sortedActiveDates = Array.from(lifetimeActiveDates).sort();
	let comebackQualified = effectiveLedger.some(
		(e) => e.originalEntry.eventType === "freshness_restore",
	);
	for (let i = 1; i < sortedActiveDates.length; i += 1) {
		const prev = sortedActiveDates[i - 1];
		const curr = sortedActiveDates[i];
		if (prev && curr && diffCalendarDays(prev, curr) >= 7) {
			comebackQualified = true;
			break;
		}
	}

	// 9. Permanent Achievements evaluation (monotonic — never removed once earned)
	const dailyQuestsCount = effectiveLedger.filter(
		(e) => e.originalEntry.eventType === "daily_quest",
	).length;
	const hasCompletedSkillCheckpoints = skillsProgress.some(
		(s) => s.requiredCheckpointTopicsCount > 0 && s.checkpointPassed,
	);

	const earnedByCode = new Map<string, PersistedAchievementRecord>();
	for (const existing of persistedAchievements) {
		if (!earnedByCode.has(existing.code)) {
			earnedByCode.set(existing.code, existing);
		}
	}

	const qualifiedMap: Record<string, boolean> = {
		EXPLORER: scores.preMentorScoreUnrounded >= 40,
		BUILDER: scores.preMentorScoreUnrounded >= scores.preMentorMaxPoints,
		INTERVIEW_READY: mockInterviewUnlocked,
		VERIFIED: hasFinalMentor,
		HIRE_READY: verifiedJobsUnlocked || verifiedJobsEverUnlocked,
		FIRST_CHAPTER_CHECKPOINT: passedCheckpointChapterIds.size >= 1,
		CAREER_QUEST_CHAPTER_COMPLETED:
			hasCompletedSkillCheckpoints || passedCheckpointChapterIds.size >= 1,
		THIRTY_DAILY_QUESTS: dailyQuestsCount >= 30,
		SEVEN_ACTIVE_DAYS: lifetimeActiveDates.size >= 7,
		THIRTY_ACTIVE_DAYS: lifetimeActiveDates.size >= 30,
		HUNDRED_ACTIVE_DAYS: lifetimeActiveDates.size >= 100,
		PREPARATION_COMEBACK: comebackQualified,
		FIRST_PEER_INTERVIEW: peerEntries.length >= 1,
		TEN_PEER_INTERVIEWS: peerEntries.length >= 10,
		TRUSTED_INTERVIEWER: false,
	};

	const earnedTimestamp = asOfDate.toISOString();
	for (const def of ACHIEVEMENT_CATALOG) {
		if (!earnedByCode.has(def.code) && qualifiedMap[def.code]) {
			earnedByCode.set(def.code, {
				code: def.code,
				category: def.category,
				title: def.title,
				earnedAt: earnedTimestamp,
				passportEligible: def.passportEligible,
			});
		}
	}

	const progressLookup: Record<
		string,
		{ current: number; target: number } | undefined
	> = {
		EXPLORER: { current: Math.round(scores.preMentorScore), target: 40 },
		BUILDER: {
			current: Math.round(scores.preMentorScore),
			target: scores.preMentorMaxPoints,
		},
		FIRST_CHAPTER_CHECKPOINT: {
			current: Math.min(1, passedCheckpointChapterIds.size),
			target: 1,
		},
		THIRTY_DAILY_QUESTS: { current: dailyQuestsCount, target: 30 },
		SEVEN_ACTIVE_DAYS: { current: lifetimeActiveDates.size, target: 7 },
		THIRTY_ACTIVE_DAYS: { current: lifetimeActiveDates.size, target: 30 },
		HUNDRED_ACTIVE_DAYS: { current: lifetimeActiveDates.size, target: 100 },
		VERIFIED: { current: qualifyingMentorCount, target: requiredMentorCount },
	};

	const allAchievements: Achievement[] = ACHIEVEMENT_CATALOG.map((def) => {
		const record = earnedByCode.get(def.code);
		const prog = progressLookup[def.code];
		return {
			...def,
			earned: Boolean(record),
			earnedAt: record?.earnedAt ?? null,
			progressCurrent: prog?.current,
			progressTarget: prog?.target,
		};
	});

	// 10. XP & Career Road
	const xpTotalFromEvents = xpEvents.reduce((sum, ev) => sum + ev.awardedXp, 0);
	const xpTotal = Math.max(xpTotalFromEvents, enrollment.xpTotal ?? 0);
	const todayXpEarned = xpEvents
		.filter((ev) => ev.calendarDate === asOfDateStr)
		.reduce((sum, ev) => sum + ev.awardedXp, 0);

	let currentIdx = 0;
	for (let i = 0; i < CAREER_ROAD_MILESTONES.length; i += 1) {
		if (xpTotal >= CAREER_ROAD_MILESTONES[i]!.xpRequired) currentIdx = i;
	}
	const milestones: CareerRoadMilestone[] = CAREER_ROAD_MILESTONES.map(
		(m, idx) => ({
			...m,
			reached: xpTotal >= m.xpRequired,
			isCurrent: idx === currentIdx,
		}),
	);
	const currentMilestone = milestones[currentIdx]!;
	const nextMilestone = milestones[currentIdx + 1] ?? null;
	const progressToNextPercent = nextMilestone
		? Math.min(
				100,
				Math.round(
					((xpTotal - currentMilestone.xpRequired) /
						Math.max(
							1,
							nextMilestone.xpRequired - currentMilestone.xpRequired,
						)) *
						100,
				),
			)
		: 100;

	// Build 7-day activity strip ending on effectiveAsOfDate
	const sprintByDate = new Map(sprintDays.map((d) => [d.calendarDate, d]));
	const weeklyActivity: WeeklyStreakDay[] = Array.from(
		{ length: 7 },
		(_, i) => {
			const dateStr = addCalendarDays(effectiveAsOfDate, i - 6);
			const day = sprintByDate.get(dateStr);
			const dayName = getDayNameFromIsoWeekday(getIsoDayOfWeek(dateStr)).slice(
				0,
				3,
			);
			let dayStatus: WeeklyStreakDay["status"] = "missed";
			if (day && isSprintDayActive(day, config.activeDayMinMinutes)) {
				dayStatus = "active";
			} else if (lifetimeActiveDates.has(dateStr)) {
				dayStatus = "active";
			} else if (day && isFreshnessPauseDay(day)) {
				dayStatus = "paused";
			} else if (day && day.dayType === "rest") {
				dayStatus = "rest";
			} else if (dateStr > asOfDateStr) {
				dayStatus = "upcoming";
			} else if (!day) {
				dayStatus = "rest";
			}
			return {
				calendarDate: dateStr,
				dayLabel: dayName,
				status: dayStatus,
				focusedMinutes: day?.focusedMinutes ?? 0,
			};
		},
	);

	const readiness: ReadinessSummary = {
		asOfDate: asOfDate.toISOString(),
		enrollmentId: enrollment.id,
		userId: enrollment.learnerId,
		careerTrackSlug: pack.careerTrackSlug,
		careerTrackName: pack.careerTrackName,
		packId: pack.packId,
		packVersion: pack.version,
		config,
		scores,
		mastery: {
			overallMastery: roundTo2(overallMastery),
			assessedSkillsCount,
			totalSkillsCount: pack.skills.length,
			totalWeight,
			skills: skillsProgress,
			requiredCheckpointsTotal,
			requiredCheckpointsPassed,
			allRequiredCheckpointsPassed,
			totalPassedCheckpointsCount: passedCheckpointChapterIds.size,
			decaySuspendedByPassExpiry: passExpired,
		},
		consistency: {
			consistencyScore: roundTo2(consistencyScore),
			windowDays: config.consistencyWindowDays,
			halfLifeDays: config.consistencyHalfLifeDays,
			activeDayMinMinutes: config.activeDayMinMinutes,
			windowStartDate,
			windowEndDate: effectiveAsOfDate,
			effectiveAsOfDate,
			plannedDaysCount,
			activeDaysInWindowCount,
			excludedDaysCount,
			totalLifetimeActiveDays: lifetimeActiveDates.size,
			ruleApplied: consistencyRule,
			frozenByPassExpiry,
		},
		peer: {
			participationScore: peerComposite,
			performanceScore: peerComposite,
			contributionScore: peerComposite,
			compositeScore: peerComposite,
			peerPoints: scores.peerPoints,
			maxPeerPoints: scores.peerMaxPoints,
			totalCompletedPeerInterviewsCount: peerEntries.length,
			availableInCurrentPhase: false,
		},
		mentor: {
			status: hasFinalMentor ? "final" : "pending",
			mentorScore: scores.mentorScore,
			mentorPoints: scores.mentorPoints,
			maxMentorPoints: scores.mentorMaxPoints,
			assessmentLevel: mentorAssessmentLevel,
			qualifyingInterviewsCount: qualifyingMentorCount,
			requiredInterviewsCount: requiredMentorCount,
			validUntil: hasFinalMentor ? addCalendarDays(asOfDateStr, 365) : null,
			availableInCurrentPhase: false,
		},
		gates,
		dailyHistory: [...dailyHistory].sort((a, b) =>
			a.calendarDate.localeCompare(b.calendarDate),
		),
		passState: {
			accessTier: enrollment.accessTier,
			status: passExpired ? "expired" : enrollment.status,
			hasActivePaidPass: activePaidPass,
			isPassExpired: passExpired,
			passStartedAt: enrollment.passStartedAt,
			passExpiresAt: enrollment.passExpiresAt,
			decaySuspended: passExpired,
		},
		xpAndEngagement: {
			xpTotal,
			practiceCredits: 3,
			currentStreak: streak.currentStreak,
			longestStreak: streak.longestStreak,
		},
	};

	const strengths = skillsProgress
		.filter((s) => s.assessmentsCount > 0 && s.masteryScore >= 60)
		.sort((a, b) => b.masteryScore - a.masteryScore)
		.map((s) => ({
			skillNodeId: s.skillNodeId,
			name: s.name,
			status: s.status,
			masteryScore: s.masteryScore,
			freshnessFactor: s.freshnessFactor,
		}));

	const weaknesses = skillsProgress
		.filter((s) => s.assessmentsCount > 0 && s.masteryScore < 60)
		.sort((a, b) => a.masteryScore - b.masteryScore)
		.map((s) => ({
			skillNodeId: s.skillNodeId,
			name: s.name,
			status: s.status,
			isMustHave: s.isMustHave,
			masteryScore: s.masteryScore,
			freshnessFactor: s.freshnessFactor,
		}));

	const skillMap: SkillMapResponse = {
		asOfDate: asOfDate.toISOString(),
		enrollmentId: enrollment.id,
		careerTrackSlug: pack.careerTrackSlug,
		careerTrackName: pack.careerTrackName,
		packId: pack.packId,
		packVersion: pack.version,
		overallMastery: readiness.mastery.overallMastery,
		assessedSkillsCount,
		totalSkillsCount: pack.skills.length,
		requiredCheckpointsPassed,
		requiredCheckpointsTotal,
		decaySuspendedByPassExpiry: passExpired,
		skills: skillsProgress,
		strengths,
		weaknesses,
		reviewQueueItems: [...reviewQueue].sort((a, b) =>
			a.scheduledFor.localeCompare(b.scheduledFor),
		),
		accessState: {
			accessTier: enrollment.accessTier,
			hasActivePaidPass: activePaidPass,
			isPassExpired: passExpired,
		},
	};

	const achievementsAndRoad: AchievementsAndRoadResponse = {
		careerTrackName: pack.careerTrackName,
		xpTotal,
		todayXpEarned,
		dailyXpCap: config.xpCaps.dailyXpCap,
		currentLevel: currentMilestone.level,
		currentTitle: currentMilestone.title,
		nextMilestone,
		progressToNextPercent,
		milestones,
		recentXpEvents: [...xpEvents]
			.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
			.slice(0, 12),
		earnedAchievements: allAchievements.filter((a) => a.earned),
		upcomingAchievements: allAchievements.filter((a) => !a.earned),
		currentEligibility: {
			mockInterviewUnlocked,
			verifiedJobsUnlocked,
			verifiedJobsEverUnlocked,
			readinessPassportEligibleForApproval: hasFinalMentor,
			hasActivePaidPass: activePaidPass,
			isPassExpired: passExpired,
		},
		streak: {
			currentStreak: streak.currentStreak,
			longestStreak: streak.longestStreak,
			activeToday: streak.activeToday,
			lastActiveDate: streak.lastActiveDate,
			consistencyScore: readiness.consistency.consistencyScore,
			weeklyActivity,
		},
	};

	return {
		readiness,
		skillMap,
		achievementsAndRoad,
		nextPersistedAchievements: Array.from(earnedByCode.values()),
	};
}

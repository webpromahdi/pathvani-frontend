import type {
	MissionAttempt,
	QuestMission,
	ReviewQueueItem,
	ReviewQueueSource,
} from "@/api/contracts/learner/career-quest";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type { ScoreLedgerEntry } from "@/api/contracts/learner/scoring";
import { addCalendarDays, toDhakaDateString } from "@/lib/dhaka-date";
import { reviewScheduleConfig } from "@/mocks/config/policy-defaults";
import {
	findMissionById,
	getTrackMissions,
	getTrackPack,
} from "@/mocks/data/career-quest";

/**
 * Seeds append-only diagnostic Score Ledger entries from a submitted Skill-Gap Report
 * so Skill Map and Readiness Score reflect diagnostic baseline assessments immediately.
 */
export function buildDiagnosticLedgerEntries(params: {
	enrollmentId: string;
	userId: string;
	careerTrackSlug: string;
	report: SkillGapReport;
	configId: string;
	configVersion: number;
}): ScoreLedgerEntry[] {
	const {
		enrollmentId,
		userId,
		careerTrackSlug,
		report,
		configId,
		configVersion,
	} = params;
	const pack = getTrackPack(careerTrackSlug);
	const entries: ScoreLedgerEntry[] = [];

	for (const skill of report.skills) {
		if (skill.estimate === null) continue;
		const packSkill = pack.skills.find((s) => s.id === skill.skillId);
		if (!packSkill) continue;
		entries.push({
			id: `led_diag_${enrollmentId}_${skill.skillId}`,
			enrollmentId,
			userId,
			careerTrackSlug,
			configId,
			configVersion,
			configType: "scoring_weights",
			packId: pack.packId,
			packVersion: pack.version,
			skillNodeId: packSkill.id,
			skillNodeName: packSkill.name,
			skillNodeType: "skill",
			eventType: "diagnostic",
			missionAttemptId: report.attemptId,
			scorecardId: null,
			sprintDayId: null,
			correctsEntryId: null,
			isSuperseded: false,
			normalizedScore: skill.estimate,
			pointsDelta: 0,
			evidence: {
				summary: `Baseline Skill Test for ${packSkill.name} (${skill.estimate}/100).`,
				packVersion: pack.version,
				activityTitle: `${pack.careerTrackName} Skill Test`,
				isIndependent: true,
				isScoringEligible: true,
				passed: skill.estimate >= 60,
			},
			createdAt: report.generatedAt,
		});
	}

	return entries;
}

/**
 * Seeds initial Targeted Review Queue recommendations from a Diagnostic Skill-Gap Report
 * by mapping weak skills/concepts onto existing Career Quest missions without duplicating content.
 */
export function buildInitialReviewQueueFromDiagnostic(params: {
	careerTrackSlug: string;
	report: SkillGapReport;
	asOfDate?: Date;
}): ReviewQueueItem[] {
	const { careerTrackSlug, report, asOfDate = new Date() } = params;
	const pack = getTrackPack(careerTrackSlug);
	const missions = getTrackMissions(careerTrackSlug).filter(
		(m) => m.missionType === "standard",
	);
	const todayDhaka = toDhakaDateString(asOfDate);

	const weakSkills = [...report.skills]
		.filter((s) => s.estimate !== null && s.estimate < 65)
		.sort((a, b) => (a.estimate ?? 100) - (b.estimate ?? 100));

	const items: ReviewQueueItem[] = [];
	const usedConceptIds = new Set<string>();

	for (const weakSkill of weakSkills) {
		const skillDef = pack.skills.find((s) => s.id === weakSkill.skillId);
		if (!skillDef) continue;

		const candidateMissions = missions.filter((m) => m.skillId === skillDef.id);
		for (const mission of candidateMissions.slice(0, 2)) {
			if (usedConceptIds.has(mission.conceptId)) continue;
			usedConceptIds.add(mission.conceptId);

			const offsetDays = items.length === 0 ? 0 : items.length === 1 ? 0 : 2;
			const scheduledFor = addCalendarDays(todayDhaka, offsetDays);

			items.push({
				id: `revq_${mission.conceptId}`,
				conceptId: mission.conceptId,
				conceptName: mission.conceptName,
				skillId: mission.skillId,
				skillName: mission.skillName,
				chapterId: mission.chapterId,
				chapterTitle: mission.chapterTitle,
				missionId: mission.id,
				reason:
					weakSkill.improvementAreas[0] ??
					`Skill Test flagged ${mission.skillName} (${weakSkill.estimate}/100) as a priority gap.`,
				source: "diagnostic",
				scheduledFor,
				status: scheduledFor <= todayDhaka ? "due" : "upcoming",
				intervalDays: reviewScheduleConfig.intervalsDays[0] ?? 1,
				consecutivePasses: 0,
				lastReviewedAt: null,
				history: [],
			});

			if (items.length >= 3) break;
		}
		if (items.length >= 3) break;
	}

	return items;
}

/**
 * Pure spaced-repetition update when a mission/checkpoint/review attempt is evaluated.
 * - Independent fail (< passScoreMin) adds or resets the concept to interval 1 day (due tomorrow or today).
 * - Independent pass (>= passScoreMin) on a queued concept advances intervalDays along configured
 *   intervals (`[1, 3, 7, 14, 30]`), marks `completed` after `masteryConsecutivePasses` passes, and
 *   always preserves review history.
 * - Assisted attempts log review history without advancing spaced-repetition mastery intervals.
 */
export function updateReviewQueueForAttempt(params: {
	currentQueue: readonly ReviewQueueItem[];
	mission: QuestMission;
	attempt: MissionAttempt;
	todayDhaka: string;
}): ReviewQueueItem[] {
	const { currentQueue, mission, attempt, todayDhaka } = params;
	if (attempt.status !== "evaluated" || attempt.score === null) {
		return [...currentQueue];
	}

	const intervals = reviewScheduleConfig.intervalsDays;
	const source: ReviewQueueSource =
		mission.missionType === "chapter_checkpoint"
			? "chapter_checkpoint"
			: "quest_mission";

	// Resolve standard mission backing a chapter checkpoint so Targeted Review reuses mission content
	const targetMission =
		mission.missionType === "chapter_checkpoint"
			? (getTrackMissions(mission.careerTrackSlug).find(
					(m) =>
						m.chapterId === mission.chapterId && m.missionType === "standard",
				) ?? mission)
			: mission;

	const existingIdx = currentQueue.findIndex(
		(item) =>
			item.conceptId === targetMission.conceptId ||
			item.missionId === targetMission.id ||
			(attempt.savedState.reviewQueueItemId &&
				item.id === attempt.savedState.reviewQueueItemId),
	);

	// Idempotency: if this attemptId is already recorded in history, do not double-advance
	const existingItem = existingIdx !== -1 ? currentQueue[existingIdx] : null;
	if (existingItem?.history.some((h) => h.attemptId === attempt.id)) {
		return [...currentQueue];
	}

	const passedIndependent =
		attempt.isIndependent &&
		attempt.isScoringEligible &&
		attempt.score >= reviewScheduleConfig.passScoreMin;

	const nextQueue = currentQueue.map((item) => ({
		...item,
		history: [...item.history],
	}));

	if (existingIdx === -1) {
		// Only queue new items when performance indicates a weak concept (< 70%)
		if (attempt.score < reviewScheduleConfig.passScoreMin) {
			const nextInterval = intervals[0] ?? 1;
			nextQueue.push({
				id: `revq_${targetMission.conceptId}`,
				conceptId: targetMission.conceptId,
				conceptName: targetMission.conceptName,
				skillId: targetMission.skillId,
				skillName: targetMission.skillName,
				chapterId: targetMission.chapterId,
				chapterTitle: targetMission.chapterTitle,
				missionId: targetMission.id,
				reason:
					attempt.aiEvaluation?.improvementPoint ??
					`Scored ${attempt.score}% on ${mission.title}; targeted review recommended.`,
				source,
				scheduledFor: todayDhaka,
				status: "due",
				intervalDays: nextInterval,
				consecutivePasses: 0,
				lastReviewedAt: attempt.submittedAt,
				history: [
					{
						id: `revh_${attempt.id}`,
						reviewedAt: attempt.submittedAt ?? new Date().toISOString(),
						attemptId: attempt.id,
						score: attempt.score,
						passed: attempt.passed,
						isIndependent: attempt.isIndependent,
						nextIntervalDays: nextInterval,
					},
				],
			});
		}
		return refreshReviewQueueStatuses(nextQueue, todayDhaka);
	}

	const item = nextQueue[existingIdx]!;
	if (passedIndependent) {
		const nextConsecutive = item.consecutivePasses + 1;
		const nextInterval =
			intervals[Math.min(nextConsecutive, intervals.length - 1)] ?? 30;
		const isMastered =
			nextConsecutive >= reviewScheduleConfig.masteryConsecutivePasses;
		const nextScheduledFor = addCalendarDays(todayDhaka, nextInterval);

		item.consecutivePasses = nextConsecutive;
		item.intervalDays = nextInterval;
		item.scheduledFor = nextScheduledFor;
		item.status = isMastered ? "completed" : "upcoming";
		item.lastReviewedAt = attempt.submittedAt;
		item.history.unshift({
			id: `revh_${attempt.id}`,
			reviewedAt: attempt.submittedAt ?? new Date().toISOString(),
			attemptId: attempt.id,
			score: attempt.score,
			passed: true,
			isIndependent: true,
			nextIntervalDays: nextInterval,
		});
	} else {
		// Assisted pass or failing attempt: keep review due without inflating mastery interval
		const resetInterval = intervals[0] ?? 1;
		item.consecutivePasses = attempt.passed ? item.consecutivePasses : 0;
		item.intervalDays = resetInterval;
		item.scheduledFor = todayDhaka;
		item.status = "due";
		item.lastReviewedAt = attempt.submittedAt;
		if (!attempt.passed && attempt.aiEvaluation?.improvementPoint) {
			item.reason = attempt.aiEvaluation.improvementPoint;
		}
		item.history.unshift({
			id: `revh_${attempt.id}`,
			reviewedAt: attempt.submittedAt ?? new Date().toISOString(),
			attemptId: attempt.id,
			score: attempt.score,
			passed: attempt.passed,
			isIndependent: attempt.isIndependent,
			nextIntervalDays: resetInterval,
		});
	}

	return refreshReviewQueueStatuses(nextQueue, todayDhaka);
}

export function refreshReviewQueueStatuses(
	queue: readonly ReviewQueueItem[],
	todayDhaka: string,
): ReviewQueueItem[] {
	return queue
		.filter((item) => Boolean(findMissionById(item.missionId)))
		.map((item) => {
			if (item.status === "completed") return item;
			return {
				...item,
				status: item.scheduledFor <= todayDhaka ? "due" : "upcoming",
			};
		});
}

import type {
	AchievementsAndRoadResponse,
	ReadinessSummary,
	ScoreLedgerListFilters,
	ScoreLedgerListResponse,
	ScoringWeightMode,
	SkillMapResponse,
} from "@/api/contracts/learner/scoring";
import { getTrackPack } from "@/mocks/data/career-quest";
import { computeFullScoringEvaluation } from "@/mocks/engines/scoring-engine";
import { requireEnrollment } from "@/mocks/engines/shared";
import {
	hydrateMockRecordFromLiveEnrollment,
	type OverviewSyncContext,
} from "@/mocks/handlers/learner/career-quest.handler";
import { mockApi } from "@/mocks/runtime";
import {
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

/**
 * Scoring, Skill Map, Score Ledger, and Achievements mock service.
 * Mirrors implemented backend endpoints under `/api/v1/scoring/enrollments/:enrollmentId/*`:
 * - `GET /readiness`
 * - `GET /ledger` (append-only, read-only for learners)
 * - `GET /progress`
 */
export const scoringService = {
	getReadiness(historyLimit = 30) {
		return mockApi(
			(): ReadinessSummary => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const evaluation = computeFullScoringEvaluation({
					enrollment,
					sprintDays: record.sprintDays,
					missionAttempts: record.missionAttempts,
					scoreLedger: record.scoreLedger,
					reviewQueue: record.reviewQueue,
					xpEvents: record.xpEvents,
					persistedAchievements: record.persistedAchievements,
					dailyHistory: record.dailyScoreHistory,
					scoringConfigMode: record.scoringConfigMode,
					asOfDate: new Date(),
				});

				return {
					...evaluation.readiness,
					dailyHistory: evaluation.readiness.dailyHistory.slice(-historyLimit),
				};
			},
			"Readiness score breakdown fetched successfully.",
			220,
		);
	},

	getSkillMap(context?: OverviewSyncContext) {
		return mockApi(
			(): SkillMapResponse => {
				const user = requireLearnerSession();
				const now = new Date();
				const record = hydrateMockRecordFromLiveEnrollment(
					user.id,
					context,
					now,
				);
				const enrollment = requireEnrollment(record);
				const evaluation = computeFullScoringEvaluation({
					enrollment,
					sprintDays: record.sprintDays,
					missionAttempts: record.missionAttempts,
					scoreLedger: record.scoreLedger,
					reviewQueue: record.reviewQueue,
					xpEvents: record.xpEvents,
					persistedAchievements: record.persistedAchievements,
					dailyHistory: record.dailyScoreHistory,
					scoringConfigMode: record.scoringConfigMode,
					asOfDate: now,
				});
				return evaluation.skillMap;
			},
			"Skill Map fetched successfully.",
			200,
		);
	},

	listScoreLedger(filters: ScoreLedgerListFilters = {}) {
		return mockApi(
			(): ScoreLedgerListResponse => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const pack = getTrackPack(enrollment.careerTrackSlug);

				const page = Math.max(1, filters.page ?? 1);
				const limit = Math.max(1, Math.min(50, filters.limit ?? 15));

				// Mark superseded entries dynamically from append-only scorecard_correction rows
				const supersededIds = new Set(
					record.scoreLedger
						.map((entry) => entry.correctsEntryId)
						.filter((id): id is string => Boolean(id)),
				);

				let entries = [...record.scoreLedger]
					.map((entry) => ({
						...entry,
						isSuperseded: entry.isSuperseded || supersededIds.has(entry.id),
					}))
					.sort(
						(a, b) =>
							b.createdAt.localeCompare(a.createdAt) ||
							b.id.localeCompare(a.id),
					);

				if (filters.eventType && filters.eventType !== "all") {
					entries = entries.filter((e) => e.eventType === filters.eventType);
				}
				if (filters.skillNodeId && filters.skillNodeId !== "all") {
					entries = entries.filter(
						(e) => e.skillNodeId === filters.skillNodeId,
					);
				}
				if (filters.eligibility === "eligible") {
					entries = entries.filter(
						(e) =>
							e.evidence.isScoringEligible !== false &&
							e.eventType !== "active_day" &&
							e.eventType !== "freshness_decay",
					);
				} else if (filters.eligibility === "assisted_or_info") {
					entries = entries.filter(
						(e) =>
							e.evidence.isScoringEligible === false ||
							e.eventType === "active_day" ||
							e.eventType === "freshness_decay" ||
							e.eventType === "freshness_restore",
					);
				}

				const total = entries.length;
				const offset = (page - 1) * limit;
				const items = entries.slice(offset, offset + limit);

				return {
					items,
					total,
					page,
					limit,
					availableSkills: pack.skills.map((s) => ({ id: s.id, name: s.name })),
					activeConfigVersion: 1,
					activeConfigMode: record.scoringConfigMode,
				};
			},
			"Score Ledger history fetched successfully.",
			200,
		);
	},

	getAchievementsAndRoad() {
		return mockApi(
			(): AchievementsAndRoadResponse => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const evaluation = computeFullScoringEvaluation({
					enrollment,
					sprintDays: record.sprintDays,
					missionAttempts: record.missionAttempts,
					scoreLedger: record.scoreLedger,
					reviewQueue: record.reviewQueue,
					xpEvents: record.xpEvents,
					persistedAchievements: record.persistedAchievements,
					dailyHistory: record.dailyScoreHistory,
					scoringConfigMode: record.scoringConfigMode,
					asOfDate: new Date(),
				});
				return evaluation.achievementsAndRoad;
			},
			"Achievements and Career Road fetched successfully.",
			200,
		);
	},

	/** DEV ONLY helper to test both 45/15/40 and 60/0/40 scoring configurations dynamically. */
	setScoringConfigMode(mode: ScoringWeightMode) {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				learnerStore.update(user.id, (record) => ({
					...record,
					scoringConfigMode: mode,
				}));
				return mode;
			},
			"Scoring configuration updated.",
			150,
		);
	},
};

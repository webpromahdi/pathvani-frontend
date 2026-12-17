import { httpSessionStore } from "@/api/auth-session-store";
import type {
	MissionAttempt,
	ReviewQueueItem,
} from "@/api/contracts/learner/career-quest";
import type {
	DiagnosticAttempt,
	SkillGapReport,
} from "@/api/contracts/learner/diagnostic";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	LearnerPersonalInfo,
	LearnerProgress,
} from "@/api/contracts/learner/learner";
import type {
	DailyScoreSnapshot,
	PersistedAchievementRecord,
	ScoreLedgerEntry,
	ScoringWeightMode,
	XPEvent,
} from "@/api/contracts/learner/scoring";
import type {
	ExtendedPauseRequestView,
	PreparationActivityRecord,
	StoredSprintDay,
} from "@/api/contracts/learner/sprint";
import type { SanitizedPaymentRecord } from "@/api/contracts/learner/subscription";
import { isAuthMockMode } from "@/config/env";
import { scoringConfig } from "@/mocks/config/policy-defaults";
import { seededLearnerScenarios } from "@/mocks/data/learner-scenarios";
import { authService } from "@/mocks/handlers/auth.handler";
import { apiFail } from "@/mocks/runtime";
import { buildScenarioRecord } from "@/mocks/seeders/scenario-builder";
import { mockPersistence } from "@/mocks/stores/persistence";

/*
 * MOCK ONLY. Per-learner records keyed by account id so demo accounts never share data.
 * The learner id always comes from the active session, mirroring server-side derivation.
 */

export interface LearnerRecord {
	personal: LearnerPersonalInfo;
	enrollment: Enrollment | null;
	attempt: DiagnosticAttempt | null;
	report: SkillGapReport | null;
	progress: LearnerProgress | null;
	payments: SanitizedPaymentRecord[];
	sprintDays: StoredSprintDay[];
	activityRecords: PreparationActivityRecord[];
	extendedPauseRequests: ExtendedPauseRequestView[];
	// Phase 04 — Career Quest, Scoring Engine, Append-Only Score Ledger, Review Queue & XP
	missionAttempts: MissionAttempt[];
	scoreLedger: ScoreLedgerEntry[];
	reviewQueue: ReviewQueueItem[];
	xpEvents: XPEvent[];
	persistedAchievements: PersistedAchievementRecord[];
	dailyScoreHistory: DailyScoreSnapshot[];
	scoringConfigMode: ScoringWeightMode;
	devFlags: {
		failNextSubmission: boolean;
		failNextPaymentHistory?: boolean;
	};
}

const keyFor = (learnerId: string) =>
	isAuthMockMode
		? `pathvani.mock.v1.learner.${learnerId}`
		: `pathvani.mock.v1.http-learner.${learnerId}`;

export function emptyLearnerRecord(): LearnerRecord {
	return {
		personal: {},
		enrollment: null,
		attempt: null,
		report: null,
		progress: null,
		payments: [],
		sprintDays: [],
		activityRecords: [],
		extendedPauseRequests: [],
		missionAttempts: [],
		scoreLedger: [],
		reviewQueue: [],
		xpEvents: [],
		persistedAchievements: [],
		dailyScoreHistory: [],
		scoringConfigMode: scoringConfig.mode,
		devFlags: { failNextSubmission: false, failNextPaymentHistory: false },
	};
}

/** Normalizes older Phase 02/03 persisted records so Phase 04 fields are always defined. */
function normalizeRecord(raw: Partial<LearnerRecord>): LearnerRecord {
	return {
		personal: raw.personal ?? {},
		enrollment: raw.enrollment ?? null,
		attempt: raw.attempt ?? null,
		report: raw.report ?? null,
		progress: raw.progress ?? null,
		payments: Array.isArray(raw.payments) ? raw.payments : [],
		sprintDays: Array.isArray(raw.sprintDays) ? raw.sprintDays : [],
		activityRecords: Array.isArray(raw.activityRecords)
			? raw.activityRecords
			: [],
		extendedPauseRequests: Array.isArray(raw.extendedPauseRequests)
			? raw.extendedPauseRequests
			: [],
		missionAttempts: Array.isArray(raw.missionAttempts)
			? raw.missionAttempts
			: [],
		scoreLedger: Array.isArray(raw.scoreLedger) ? raw.scoreLedger : [],
		reviewQueue: Array.isArray(raw.reviewQueue) ? raw.reviewQueue : [],
		xpEvents: Array.isArray(raw.xpEvents) ? raw.xpEvents : [],
		persistedAchievements: Array.isArray(raw.persistedAchievements)
			? raw.persistedAchievements
			: [],
		dailyScoreHistory: Array.isArray(raw.dailyScoreHistory)
			? raw.dailyScoreHistory
			: [],
		scoringConfigMode:
			raw.scoringConfigMode === "full_45_15_40" ||
			raw.scoringConfigMode === "pre_peer_60_0_40"
				? raw.scoringConfigMode
				: scoringConfig.mode,
		devFlags: {
			failNextSubmission: Boolean(raw.devFlags?.failNextSubmission),
			failNextPaymentHistory: Boolean(raw.devFlags?.failNextPaymentHistory),
		},
	};
}

export function requireLearnerSession() {
	const session = isAuthMockMode
		? authService.getSession()
		: httpSessionStore.getSession();
	if (!session)
		apiFail("UNAUTHENTICATED", "Your session has ended. Log in again.");
	if (session.user.role !== "learner") {
		apiFail("FORBIDDEN", "This area is available to learner accounts only.");
	}
	return session.user;
}

export const learnerStore = {
	read(learnerId: string): LearnerRecord {
		const stored = mockPersistence.get<Partial<LearnerRecord>>(
			keyFor(learnerId),
		);
		if (stored) {
			// Upgrade legacy Phase 02/03 seeded paid learner records that lack Phase 04 quest/ledger history
			const isLegacySeedWithoutPhase4 =
				stored.enrollment?.accessTier === "paid_pass" &&
				!Array.isArray(stored.scoreLedger) &&
				!Array.isArray(stored.missionAttempts);

			if (isLegacySeedWithoutPhase4) {
				const seed = seededLearnerScenarios[learnerId];
				if (seed) {
					const upgraded = buildScenarioRecord(
						seed.scenario,
						learnerId,
						stored.enrollment?.careerTrackSlug || seed.careerTrackSlug,
					);
					const merged: LearnerRecord = {
						...upgraded,
						personal: stored.personal ?? upgraded.personal,
					};
					mockPersistence.set(keyFor(learnerId), merged);
					return merged;
				}
			}
			return normalizeRecord(stored);
		}
		const seed = seededLearnerScenarios[learnerId];
		const record = seed
			? buildScenarioRecord(seed.scenario, learnerId, seed.careerTrackSlug)
			: emptyLearnerRecord();
		mockPersistence.set(keyFor(learnerId), record);
		return record;
	},
	write(learnerId: string, record: LearnerRecord) {
		mockPersistence.set(keyFor(learnerId), record);
		return record;
	},
	update(learnerId: string, change: (record: LearnerRecord) => LearnerRecord) {
		return this.write(learnerId, change(this.read(learnerId)));
	},
};

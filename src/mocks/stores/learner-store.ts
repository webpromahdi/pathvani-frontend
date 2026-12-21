import { httpSessionStore } from "@/api/auth-session-store";
import type {
	MissionAttempt,
	ReviewQueueItem,
} from "@/api/contracts/learner/career-quest";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type {
	DailyScoreSnapshot,
	PersistedAchievementRecord,
	ScoreLedgerEntry,
	ScoringWeightMode,
	XPEvent,
} from "@/api/contracts/learner/scoring";
import type {
	PreparationActivityRecord,
	StoredSprintDay,
} from "@/api/contracts/learner/sprint";
import { scoringConfig } from "@/mocks/config/policy-defaults";
import { apiFail } from "@/mocks/runtime";
import { mockPersistence } from "@/mocks/stores/persistence";

/*
 * MOCK ONLY (Deferred Phase 04 — Career Quest & Scoring modules).
 * Integrated modules (Auth, Tracks, Pricing, Enrollment, Profile, CV, Diagnostics,
 * Subscription/Payments, Batches, Sprint) never read or write this store.
 */

export const LEARNER_MOCK_SCHEMA_VERSION = 3;

export interface LearnerRecord {
	mockSchemaVersion?: number;
	enrollment: Enrollment | null;
	report: SkillGapReport | null;
	sprintDays: StoredSprintDay[];
	activityRecords: PreparationActivityRecord[];
	// Deferred Phase 04 — Career Quest, Scoring Engine, Append-Only Score Ledger, Review Queue & XP
	missionAttempts: MissionAttempt[];
	scoreLedger: ScoreLedgerEntry[];
	reviewQueue: ReviewQueueItem[];
	xpEvents: XPEvent[];
	persistedAchievements: PersistedAchievementRecord[];
	dailyScoreHistory: DailyScoreSnapshot[];
	scoringConfigMode: ScoringWeightMode;
}

const keyFor = (learnerId: string) => `pathvani.mock.v1.learner.${learnerId}`;

export function emptyLearnerRecord(): LearnerRecord {
	return {
		mockSchemaVersion: LEARNER_MOCK_SCHEMA_VERSION,
		enrollment: null,
		report: null,
		sprintDays: [],
		activityRecords: [],
		missionAttempts: [],
		scoreLedger: [],
		reviewQueue: [],
		xpEvents: [],
		persistedAchievements: [],
		dailyScoreHistory: [],
		scoringConfigMode: scoringConfig.mode,
	};
}

function normalizeRecord(raw: Partial<LearnerRecord>): LearnerRecord {
	return {
		mockSchemaVersion: LEARNER_MOCK_SCHEMA_VERSION,
		enrollment: raw.enrollment ?? null,
		report: raw.report ?? null,
		sprintDays: Array.isArray(raw.sprintDays) ? raw.sprintDays : [],
		activityRecords: Array.isArray(raw.activityRecords)
			? raw.activityRecords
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
	};
}

export function requireLearnerSession() {
	const session = httpSessionStore.getSession();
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
			if ((stored.mockSchemaVersion ?? 1) < LEARNER_MOCK_SCHEMA_VERSION) {
				const migrated = emptyLearnerRecord();
				mockPersistence.set(keyFor(learnerId), migrated);
				return migrated;
			}
			return normalizeRecord(stored);
		}
		const record = emptyLearnerRecord();
		mockPersistence.set(keyFor(learnerId), record);
		return record;
	},
	write(learnerId: string, record: LearnerRecord) {
		const versioned: LearnerRecord = {
			...record,
			mockSchemaVersion: LEARNER_MOCK_SCHEMA_VERSION,
		};
		mockPersistence.set(keyFor(learnerId), versioned);
		return versioned;
	},
	update(learnerId: string, change: (record: LearnerRecord) => LearnerRecord) {
		return this.write(learnerId, change(this.read(learnerId)));
	},
};

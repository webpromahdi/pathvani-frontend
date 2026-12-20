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
	PendingScheduleChange,
	PreparationActivityRecord,
	SprintDevViewHint,
	SprintInterviewFeedbackSignal,
	StoredPauseRecord,
	StoredSprintDay,
} from "@/api/contracts/learner/sprint";
import type {
	MockCheckoutOutcome,
	PaymentVerificationOutcome,
	SanitizedPaymentRecord,
	SubscriptionDevViewHint,
} from "@/api/contracts/learner/subscription";
import { scoringConfig } from "@/mocks/config/policy-defaults";
import { apiFail } from "@/mocks/runtime";
import { mockPersistence } from "@/mocks/stores/persistence";

/*
 * MOCK ONLY. Per-learner records keyed by account id so demo accounts never share data.
 * The learner id always comes from the active session, mirroring server-side derivation.
 */

export const LEARNER_MOCK_SCHEMA_VERSION = 2;

export interface LearnerDevFlags {
	failNextSubmission: boolean;
	failNextPaymentHistory?: boolean;
	/** Mock-only SSLCommerz checkout simulation outcome for the next attempt (resets after firing). */
	nextPaymentOutcome?: MockCheckoutOutcome;
	/** Mock-only channel returned by SSLCommerz on verified settlement (null tests provider-only fallback). */
	mockPaymentChannel?: string | null;
	/** Mock-only outcome when checking status on a persisted pending payment. */
	pendingResolutionOutcome?: PaymentVerificationOutcome;
	/** Mock-only single-shot network error on pending payment status check. */
	failNextStatusCheck?: boolean;
	/** Mock-only view hint activated exclusively from /dev/scenarios. */
	subscriptionViewHint?: SubscriptionDevViewHint | null;
	/** Mock-only single-shot failure flag for Sprint generation testing. */
	failNextSprintGeneration?: boolean;
	/** Mock-only view hint for Sprint generation / failure preview from /dev/scenarios. */
	sprintViewHint?: SprintDevViewHint | null;
}

export interface LearnerRecord {
	mockSchemaVersion?: number;
	personal: LearnerPersonalInfo;
	enrollment: Enrollment | null;
	attempt: DiagnosticAttempt | null;
	report: SkillGapReport | null;
	progress: LearnerProgress | null;
	payments: SanitizedPaymentRecord[];
	sprintDays: StoredSprintDay[];
	sprintSetupCompleted?: boolean;
	pendingNextWeekSchedule?: PendingScheduleChange | null;
	pauseRecords?: StoredPauseRecord[];
	interviewFeedback?: SprintInterviewFeedbackSignal[];
	sprintWhyFocusOverride?: string | null;
	/** Optional pinned ISO timestamp used exclusively by deterministic dev scenarios & tests. */
	mockReferenceNowIso?: string | null;
	lastSprintGenerationKey?: string | null;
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
	devFlags: LearnerDevFlags;
}

const keyFor = (learnerId: string) => `pathvani.mock.v1.learner.${learnerId}`;

export function emptyLearnerRecord(): LearnerRecord {
	return {
		mockSchemaVersion: LEARNER_MOCK_SCHEMA_VERSION,
		personal: {},
		enrollment: null,
		attempt: null,
		report: null,
		progress: null,
		payments: [],
		sprintDays: [],
		sprintSetupCompleted: false,
		pendingNextWeekSchedule: null,
		pauseRecords: [],
		interviewFeedback: [],
		sprintWhyFocusOverride: null,
		mockReferenceNowIso: null,
		lastSprintGenerationKey: null,
		activityRecords: [],
		extendedPauseRequests: [],
		missionAttempts: [],
		scoreLedger: [],
		reviewQueue: [],
		xpEvents: [],
		persistedAchievements: [],
		dailyScoreHistory: [],
		scoringConfigMode: scoringConfig.mode,
		devFlags: {
			failNextSubmission: false,
			failNextPaymentHistory: false,
			nextPaymentOutcome: "completed",
			mockPaymentChannel: "bKash",
			pendingResolutionOutcome: "pending",
			failNextStatusCheck: false,
			subscriptionViewHint: null,
			failNextSprintGeneration: false,
			sprintViewHint: null,
		},
	};
}

function inferLegacyPaymentMethod(
	payment: Partial<SanitizedPaymentRecord>,
): string | null {
	if (payment.paymentMethod !== undefined) {
		return payment.paymentMethod;
	}
	if (payment.status !== "completed") return null;
	switch (payment.provider) {
		case "bkash":
			return "bKash";
		case "nagad":
			return "Nagad";
		case "card":
			return "Card";
		default:
			return null;
	}
}

function normalizePaymentRecord(
	raw: SanitizedPaymentRecord,
): SanitizedPaymentRecord {
	return {
		...raw,
		paymentGateway: raw.paymentGateway ?? "SSLCommerz",
		paymentMethod: inferLegacyPaymentMethod(raw),
		activatedAt:
			raw.activatedAt ?? (raw.status === "completed" ? raw.settledAt : null),
		expiresAt: raw.expiresAt ?? null,
	};
}

/** Normalizes older Phase 02/03 persisted records so Phase 04 & SSLCommerz fields are always defined. */
function normalizeRecord(raw: Partial<LearnerRecord>): LearnerRecord {
	const normalizedAttempt: DiagnosticAttempt | null = raw.attempt
		? {
				...raw.attempt,
				flaggedQuestionIds: Array.isArray(raw.attempt.flaggedQuestionIds)
					? raw.attempt.flaggedQuestionIds
					: [],
			}
		: null;

	return {
		mockSchemaVersion: LEARNER_MOCK_SCHEMA_VERSION,
		personal: raw.personal ?? {},
		enrollment: raw.enrollment ?? null,
		attempt: normalizedAttempt,
		report: raw.report ?? null,
		progress: raw.progress ?? null,
		payments: Array.isArray(raw.payments)
			? raw.payments.map(normalizePaymentRecord)
			: [],
		sprintDays: Array.isArray(raw.sprintDays) ? raw.sprintDays : [],
		sprintSetupCompleted:
			typeof raw.sprintSetupCompleted === "boolean"
				? raw.sprintSetupCompleted
				: Array.isArray(raw.sprintDays) && raw.sprintDays.length > 0,
		pendingNextWeekSchedule: raw.pendingNextWeekSchedule ?? null,
		pauseRecords: Array.isArray(raw.pauseRecords) ? raw.pauseRecords : [],
		interviewFeedback: Array.isArray(raw.interviewFeedback)
			? raw.interviewFeedback
			: [],
		sprintWhyFocusOverride: raw.sprintWhyFocusOverride ?? null,
		mockReferenceNowIso: raw.mockReferenceNowIso ?? null,
		lastSprintGenerationKey: raw.lastSprintGenerationKey ?? null,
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
			nextPaymentOutcome: raw.devFlags?.nextPaymentOutcome ?? "completed",
			mockPaymentChannel:
				raw.devFlags && "mockPaymentChannel" in raw.devFlags
					? raw.devFlags.mockPaymentChannel
					: "bKash",
			pendingResolutionOutcome:
				raw.devFlags?.pendingResolutionOutcome ?? "pending",
			failNextStatusCheck: Boolean(raw.devFlags?.failNextStatusCheck),
			subscriptionViewHint: raw.devFlags?.subscriptionViewHint ?? null,
			failNextSprintGeneration: Boolean(raw.devFlags?.failNextSprintGeneration),
			sprintViewHint: raw.devFlags?.sprintViewHint ?? null,
		},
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
			// Targeted versioned migration: clear stale pre-v2 mock career track enrollment
			// and dependent journey records while preserving learner personal info & dev flags.
			if ((stored.mockSchemaVersion ?? 1) < LEARNER_MOCK_SCHEMA_VERSION) {
				const migrated: LearnerRecord = {
					...emptyLearnerRecord(),
					personal: stored.personal ?? {},
					devFlags: {
						...emptyLearnerRecord().devFlags,
						failNextSubmission: Boolean(stored.devFlags?.failNextSubmission),
						failNextPaymentHistory: Boolean(
							stored.devFlags?.failNextPaymentHistory,
						),
					},
				};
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

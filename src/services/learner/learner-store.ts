import { seededLearnerScenarios } from "@/data/mocks/learner-scenarios";
import { mockPersistence } from "@/lib/storage";
import { apiFail } from "@/services/api-client";
import { authService } from "@/services/auth-service";
import { buildScenarioRecord } from "@/services/learner/scenario-builder";
import type { DiagnosticAttempt, SkillGapReport } from "@/types/diagnostic";
import type { Enrollment } from "@/types/enrollment";
import type { LearnerPersonalInfo, LearnerProgress } from "@/types/learner";
import type {
	ExtendedPauseRequestView,
	PreparationActivityRecord,
	StoredSprintDay,
} from "@/types/sprint";
import type { SanitizedPaymentRecord } from "@/types/subscription";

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
	devFlags: {
		failNextSubmission: boolean;
		failNextPaymentHistory?: boolean;
	};
}

const keyFor = (learnerId: string) => `pathvani.mock.v1.learner.${learnerId}`;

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
		devFlags: { failNextSubmission: false, failNextPaymentHistory: false },
	};
}

/** Normalizes older Phase 02 persisted records so Phase 03 fields are always defined. */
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
		devFlags: {
			failNextSubmission: Boolean(raw.devFlags?.failNextSubmission),
			failNextPaymentHistory: Boolean(raw.devFlags?.failNextPaymentHistory),
		},
	};
}

export function requireLearnerSession() {
	const session = authService.getSession();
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
			// Upgrade legacy Phase 02 seeded paid learner record that had no Phase 03 payment/sprint history
			if (
				stored.enrollment?.accessTier === "paid_pass" &&
				!Array.isArray(stored.payments) &&
				!Array.isArray(stored.sprintDays)
			) {
				const seed = seededLearnerScenarios[learnerId];
				if (seed) {
					const upgraded = buildScenarioRecord(
						seed.scenario,
						learnerId,
						stored.enrollment.careerTrackSlug || seed.careerTrackSlug,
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

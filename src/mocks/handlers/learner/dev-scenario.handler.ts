import type { LearnerScenario } from "@/api/contracts/learner/learner";
import { mockApi } from "@/mocks/runtime";
import { buildScenarioRecord } from "@/mocks/seeders/scenario-builder";
import {
	emptyLearnerRecord,
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

/**
 * DEVELOPMENT ONLY (Deferred Phase 04 — Career Quest & Scoring mock scenarios).
 * Integrated modules (Auth, Tracks, Pricing, Enrollment, Profile, CV, Diagnostics,
 * Subscription/Payments, Batches, Sprint) use live backend APIs exclusively.
 */
export const devScenarioService = {
	applyScenario: (scenario: LearnerScenario, careerTrackSlug: string) =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				const record = buildScenarioRecord(scenario, user.id, careerTrackSlug);
				learnerStore.write(user.id, record);
				return scenario;
			},
			"Deferred Career Quest & Scoring mock scenario applied.",
			120,
		),

	resetScenario: (careerTrackSlug?: string) =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				const previous = learnerStore.read(user.id);
				const targetTrack =
					careerTrackSlug ?? previous.enrollment?.careerTrackSlug;
				const nextRecord = targetTrack
					? buildScenarioRecord("quest_in_progress", user.id, targetTrack)
					: emptyLearnerRecord();
				learnerStore.write(user.id, nextRecord);
				return true;
			},
			"Deferred Career Quest & Scoring mock state reset.",
			120,
		),
};

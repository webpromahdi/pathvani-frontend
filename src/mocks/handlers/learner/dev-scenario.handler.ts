import type { LearnerScenario } from "@/api/contracts/learner/learner";
import { mockApi } from "@/mocks/runtime";
import { buildScenarioRecord } from "@/mocks/seeders/scenario-builder";
import {
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

/** DEVELOPMENT ONLY. Rewrites the signed-in learner's mock record to a known scenario. */
export const devScenarioService = {
	applyScenario: (scenario: LearnerScenario, careerTrackSlug: string) =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				const previous = learnerStore.read(user.id);
				const record = buildScenarioRecord(scenario, user.id, careerTrackSlug);
				learnerStore.write(user.id, { ...record, personal: previous.personal });
				return scenario;
			},
			"Scenario applied.",
			220,
		),

	setFailNextSubmission: (value: boolean) =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				learnerStore.update(user.id, (record) => ({
					...record,
					devFlags: { ...record.devFlags, failNextSubmission: value },
				}));
				return value;
			},
			"Development flag updated.",
			150,
		),

	setFailNextPaymentHistory: (value: boolean) =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				learnerStore.update(user.id, (record) => ({
					...record,
					devFlags: { ...record.devFlags, failNextPaymentHistory: value },
				}));
				return value;
			},
			"Development flag updated.",
			150,
		),

	getFlags: () =>
		mockApi(
			() => learnerStore.read(requireLearnerSession().id).devFlags,
			"Flags retrieved.",
			100,
		),
};

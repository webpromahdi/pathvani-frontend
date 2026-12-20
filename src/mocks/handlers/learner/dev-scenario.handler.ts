import type { LearnerScenario } from "@/api/contracts/learner/learner";
import type {
	MockCheckoutOutcome,
	PaymentVerificationOutcome,
	SubscriptionDevViewHint,
} from "@/api/contracts/learner/subscription";
import { mockApi } from "@/mocks/runtime";
import { buildScenarioRecord } from "@/mocks/seeders/scenario-builder";
import { batchStore } from "@/mocks/stores/batch-store";
import {
	emptyLearnerRecord,
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

export interface PaymentSimulationOptionsInput {
	nextPaymentOutcome?: MockCheckoutOutcome;
	mockPaymentChannel?: string | null;
	pendingResolutionOutcome?: PaymentVerificationOutcome;
	failNextStatusCheck?: boolean;
	subscriptionViewHint?: SubscriptionDevViewHint | null;
}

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
			200,
		),

	resetScenario: (careerTrackSlug?: string) =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				const previous = learnerStore.read(user.id);
				if (previous.enrollment) {
					batchStore.removeEnrollmentFromBatches(previous.enrollment.id);
				}
				const targetTrack =
					careerTrackSlug ?? previous.enrollment?.careerTrackSlug;
				const nextRecord = targetTrack
					? buildScenarioRecord("diagnosed_free", user.id, targetTrack)
					: emptyLearnerRecord();
				learnerStore.write(user.id, {
					...nextRecord,
					personal: previous.personal,
				});
				return true;
			},
			"Learner mock state reset.",
			180,
		),

	setPaymentSimulationOptions: (input: PaymentSimulationOptionsInput) =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				const updated = learnerStore.update(user.id, (record) => ({
					...record,
					devFlags: {
						...record.devFlags,
						...(input.nextPaymentOutcome !== undefined
							? { nextPaymentOutcome: input.nextPaymentOutcome }
							: {}),
						...("mockPaymentChannel" in input
							? { mockPaymentChannel: input.mockPaymentChannel }
							: {}),
						...(input.pendingResolutionOutcome !== undefined
							? { pendingResolutionOutcome: input.pendingResolutionOutcome }
							: {}),
						...(input.failNextStatusCheck !== undefined
							? { failNextStatusCheck: input.failNextStatusCheck }
							: {}),
						...("subscriptionViewHint" in input
							? { subscriptionViewHint: input.subscriptionViewHint }
							: {}),
					},
				}));
				return updated.devFlags;
			},
			"SSLCommerz simulation options updated.",
			120,
		),

	clearSubscriptionViewHint: () =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				learnerStore.update(user.id, (record) => ({
					...record,
					devFlags: { ...record.devFlags, subscriptionViewHint: null },
				}));
				return true;
			},
			"Subscription view hint cleared.",
			60,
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

	setFailNextSprintGeneration: (value: boolean) =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				learnerStore.update(user.id, (record) => ({
					...record,
					devFlags: { ...record.devFlags, failNextSprintGeneration: value },
				}));
				return value;
			},
			"Sprint generation failure flag updated.",
			120,
		),

	clearSprintViewHint: () =>
		mockApi(
			() => {
				const user = requireLearnerSession();
				learnerStore.update(user.id, (record) => ({
					...record,
					devFlags: { ...record.devFlags, sprintViewHint: null },
				}));
				return true;
			},
			"Sprint view hint cleared.",
			60,
		),

	getFlags: () =>
		mockApi(
			() => learnerStore.read(requireLearnerSession().id).devFlags,
			"Flags retrieved.",
			100,
		),
};

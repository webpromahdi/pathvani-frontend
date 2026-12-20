import type { LearnerScenario } from "@/api/contracts/learner/learner";
import { unwrapEnvelope } from "@/api/http-client";
import {
	devScenarioService,
	type PaymentSimulationOptionsInput,
} from "@/mocks/handlers/learner/dev-scenario.handler";

export type { PaymentSimulationOptionsInput };

export const devScenarioClient = {
	applyScenario: (scenario: LearnerScenario, careerTrackSlug: string) =>
		unwrapEnvelope(devScenarioService.applyScenario(scenario, careerTrackSlug)),

	resetScenario: (careerTrackSlug?: string) =>
		unwrapEnvelope(devScenarioService.resetScenario(careerTrackSlug)),

	setPaymentSimulationOptions: (input: PaymentSimulationOptionsInput) =>
		unwrapEnvelope(devScenarioService.setPaymentSimulationOptions(input)),

	clearSubscriptionViewHint: () =>
		unwrapEnvelope(devScenarioService.clearSubscriptionViewHint()),

	setFailNextSubmission: (value: boolean) =>
		unwrapEnvelope(devScenarioService.setFailNextSubmission(value)),

	setFailNextPaymentHistory: (value: boolean) =>
		unwrapEnvelope(devScenarioService.setFailNextPaymentHistory(value)),

	setFailNextSprintGeneration: (value: boolean) =>
		unwrapEnvelope(devScenarioService.setFailNextSprintGeneration(value)),

	clearSprintViewHint: () =>
		unwrapEnvelope(devScenarioService.clearSprintViewHint()),

	getFlags: () => unwrapEnvelope(devScenarioService.getFlags()),
};

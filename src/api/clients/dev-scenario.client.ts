import type { LearnerScenario } from "@/api/contracts/learner/learner";
import { unwrapEnvelope } from "@/api/http-client";
import { devScenarioService } from "@/mocks/handlers/learner/dev-scenario.handler";

export const devScenarioClient = {
	applyScenario: (scenario: LearnerScenario, careerTrackSlug: string) =>
		unwrapEnvelope(devScenarioService.applyScenario(scenario, careerTrackSlug)),

	setFailNextSubmission: (value: boolean) =>
		unwrapEnvelope(devScenarioService.setFailNextSubmission(value)),

	setFailNextPaymentHistory: (value: boolean) =>
		unwrapEnvelope(devScenarioService.setFailNextPaymentHistory(value)),

	getFlags: () => unwrapEnvelope(devScenarioService.getFlags()),
};

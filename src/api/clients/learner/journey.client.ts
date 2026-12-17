import type { LearnerJourney } from "@/api/contracts/learner/learner";
import { httpRequest, unwrapEnvelope } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import {
	learnerService,
	type PreferencesInput,
	type ProfileUpdateInput,
} from "@/mocks/handlers/learner/journey.handler";

export type { PreferencesInput, ProfileUpdateInput };

export const learnerJourneyClient = {
	getJourney: (): Promise<LearnerJourney> =>
		isMockMode
			? unwrapEnvelope(learnerService.getJourney())
			: httpRequest<LearnerJourney>("/api/v1/learner/journey"),

	updateProfile: (input: ProfileUpdateInput) =>
		isMockMode
			? unwrapEnvelope(learnerService.updateProfile(input))
			: httpRequest("/api/v1/learner/profile", {
					method: "PATCH",
					body: input,
				}),

	updatePreferences: (input: PreferencesInput) =>
		isMockMode
			? unwrapEnvelope(learnerService.updatePreferences(input))
			: httpRequest("/api/v1/learner/preferences", {
					method: "PATCH",
					body: input,
				}),
};

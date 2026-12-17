import type { OnboardingProgress } from "@/api/contracts/learner/enrollment";
import { LEARNER_ROUTES } from "@/config/routes";

export const onboardingSteps = [
	{
		id: "career-track",
		label: "Career Track",
		href: LEARNER_ROUTES.onboardingTrack,
		doneKey: "careerTrackSelectedAt",
	},
	{
		id: "profile",
		label: "Candidate Profile",
		href: LEARNER_ROUTES.onboardingProfile,
		doneKey: "profileCompletedAt",
	},
	{
		id: "cv",
		label: "CV",
		href: LEARNER_ROUTES.onboardingCv,
		doneKey: "cvUploadedAt",
	},
] as const satisfies readonly {
	id: string;
	label: string;
	href: string;
	doneKey: keyof OnboardingProgress;
}[];

export type OnboardingStepId = (typeof onboardingSteps)[number]["id"];

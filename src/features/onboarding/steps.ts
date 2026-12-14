import { LEARNER_ROUTES } from "@/lib/routes";
import type { OnboardingProgress } from "@/types/enrollment";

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

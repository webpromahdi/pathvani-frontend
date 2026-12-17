import type { Metadata } from "next";
import OnboardingCareerTrackView from "@/features/learner/onboarding/screens/OnboardingCareerTrackScreen";

export const metadata: Metadata = {
	title: "Choose Career Track",
};

export default function OnboardingCareerTrackPage() {
	return <OnboardingCareerTrackView />;
}

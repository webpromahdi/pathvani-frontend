import type { Metadata } from "next";
import OnboardingCareerTrackView from "./onboarding-career-track-view";

export const metadata: Metadata = {
	title: "Choose Career Track",
};

export default function OnboardingCareerTrackPage() {
	return <OnboardingCareerTrackView />;
}

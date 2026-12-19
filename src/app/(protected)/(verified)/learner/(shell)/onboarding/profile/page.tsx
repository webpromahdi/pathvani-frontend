import type { Metadata } from "next";
import OnboardingProfileView from "@/features/learner/onboarding/screens/OnboardingProfileScreen";

export const metadata: Metadata = {
	title: "Candidate Profile",
};

export default function OnboardingProfilePage() {
	return <OnboardingProfileView />;
}

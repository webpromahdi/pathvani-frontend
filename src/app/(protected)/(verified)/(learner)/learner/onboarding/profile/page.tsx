import type { Metadata } from "next";
import OnboardingProfileView from "./onboarding-profile-view";

export const metadata: Metadata = {
	title: "Candidate Profile",
};

export default function OnboardingProfilePage() {
	return <OnboardingProfileView />;
}

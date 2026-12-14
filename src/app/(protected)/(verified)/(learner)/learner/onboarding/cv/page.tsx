import type { Metadata } from "next";
import OnboardingCvView from "./onboarding-cv-view";

export const metadata: Metadata = {
	title: "Upload CV",
};

export default function OnboardingCvPage() {
	return <OnboardingCvView />;
}

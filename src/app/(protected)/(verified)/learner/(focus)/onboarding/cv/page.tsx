import type { Metadata } from "next";
import OnboardingCvView from "@/features/learner/onboarding/screens/OnboardingCvScreen";

export const metadata: Metadata = {
	title: "Upload CV",
};

export default function OnboardingCvPage() {
	return <OnboardingCvView />;
}

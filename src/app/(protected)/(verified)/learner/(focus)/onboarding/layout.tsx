import type { ReactNode } from "react";
import OnboardingLayout from "@/features/learner/onboarding/components/OnboardingShell";

export default function OnboardingGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <OnboardingLayout>{children}</OnboardingLayout>;
}

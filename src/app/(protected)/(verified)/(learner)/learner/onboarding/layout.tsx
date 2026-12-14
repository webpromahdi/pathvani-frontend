import type { ReactNode } from "react";
import OnboardingLayout from "@/layouts/OnboardingLayout";

export default function OnboardingGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <OnboardingLayout>{children}</OnboardingLayout>;
}

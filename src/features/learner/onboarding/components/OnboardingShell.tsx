"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import FocusedFlowShell from "@/components/shells/FocusedFlowShell";
import { LEARNER_ROUTES } from "@/config/routes";
import OnboardingStepper from "@/features/learner/onboarding/components/OnboardingStepper";
import { onboardingSteps } from "@/features/learner/onboarding/steps";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";

/** Distraction-free onboarding shell without the workspace sidebar. Progress is saved by each step. */
export default function OnboardingShell({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const journey = useLearnerJourney();
	useScrollToHash(pathname);
	const current =
		onboardingSteps.find((step) => pathname.startsWith(step.href))?.id ??
		"career-track";
	const progress = journey.data?.enrollment?.onboarding ?? null;

	return (
		<FocusedFlowShell
			homeHref={LEARNER_ROUTES.home}
			homeLabel="Pathvani learner overview"
			exitHref={LEARNER_ROUTES.home}
			exitLabel="Save and Exit"
			maxWidthClassName="max-w-3xl"
			mainClassName="px-4 py-10 sm:px-6 sm:py-14"
			headerCenter={
				<div className="hidden sm:block">
					<OnboardingStepper current={current} progress={progress} />
				</div>
			}
			mobileProgress={
				<div className="mb-6 sm:hidden">
					<OnboardingStepper current={current} progress={progress} />
				</div>
			}
		>
			{children}
		</FocusedFlowShell>
	);
}

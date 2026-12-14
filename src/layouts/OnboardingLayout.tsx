"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import { Button } from "@/components/ui/button";
import { useLearnerJourney } from "@/features/learner/hooks/use-learner-queries";
import OnboardingStepper from "@/features/onboarding/components/OnboardingStepper";
import { onboardingSteps } from "@/features/onboarding/steps";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
import { LEARNER_ROUTES } from "@/lib/routes";

/** Distraction-free onboarding shell without the workspace sidebar. Progress is saved by each step. */
export default function OnboardingLayout({
	children,
}: {
	children: ReactNode;
}) {
	const pathname = usePathname();
	const journey = useLearnerJourney();
	useScrollToHash(pathname);
	const current =
		onboardingSteps.find((step) => pathname.startsWith(step.href))?.id ??
		"career-track";

	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="sticky top-0 z-30 border-b bg-background">
				<div className="mx-auto flex h-(--header-height) w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
					<AppLink
						href={LEARNER_ROUTES.home}
						aria-label="Pathvani learner overview"
					>
						<BrandLogo size="sm" />
					</AppLink>
					<div className="hidden sm:block">
						<OnboardingStepper
							current={current}
							progress={journey.data?.enrollment?.onboarding ?? null}
						/>
					</div>
					<Button
						asChild
						variant="outline"
						size="lg"
						className="h-9 px-3 text-[13px]"
					>
						<AppLink href={LEARNER_ROUTES.home}>Save and Exit</AppLink>
					</Button>
				</div>
			</header>
			<main id="main" className="flex-1 px-4 py-10 sm:px-6 sm:py-14">
				<div className="mx-auto w-full max-w-3xl">
					<div className="mb-6 sm:hidden">
						<OnboardingStepper
							current={current}
							progress={journey.data?.enrollment?.onboarding ?? null}
						/>
					</div>
					{children}
				</div>
			</main>
		</div>
	);
}

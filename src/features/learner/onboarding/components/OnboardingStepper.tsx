"use client";

import { CheckIcon } from "lucide-react";
import type { OnboardingProgress } from "@/api/contracts/learner/enrollment";
import {
	type OnboardingStepId,
	onboardingSteps,
} from "@/features/learner/onboarding/steps";
import { cn } from "@/lib/utils";

type OnboardingStepperProps = {
	current: OnboardingStepId;
	progress: OnboardingProgress | null;
};

export default function OnboardingStepper({
	current,
	progress,
}: OnboardingStepperProps) {
	const currentIndex = onboardingSteps.findIndex((step) => step.id === current);
	const currentStep = onboardingSteps[currentIndex];

	return (
		<>
			<p
				className="font-mono text-xs text-muted-foreground sm:hidden"
				aria-live="polite"
			>
				Step {currentIndex + 1} of {onboardingSteps.length} ·{" "}
				<span className="text-foreground">{currentStep?.label}</span>
			</p>
			<ol
				aria-label="Onboarding progress"
				className="hidden items-center gap-3 sm:flex"
			>
				{onboardingSteps.map((step, index) => {
					const done =
						Boolean(progress?.[step.doneKey]) && index !== currentIndex;
					const active = index === currentIndex;
					return (
						<li
							key={step.id}
							className="flex items-center gap-3"
							aria-current={active ? "step" : undefined}
						>
							<span className="flex items-center gap-2">
								<span
									className={cn(
										"flex size-6 items-center justify-center border font-mono text-[11px]",
										active &&
											"border-primary bg-primary text-primary-foreground",
										done && "border-primary text-primary",
										!active && !done && "text-muted-foreground",
									)}
								>
									{done ? (
										<CheckIcon className="size-3.5" aria-hidden="true" />
									) : (
										index + 1
									)}
								</span>
								<span
									className={cn(
										"text-[13px]",
										active
											? "font-medium text-foreground"
											: "text-muted-foreground",
									)}
								>
									{step.label}
									{done ? <span className="sr-only"> (completed)</span> : null}
								</span>
							</span>
							{index < onboardingSteps.length - 1 ? (
								<span
									aria-hidden="true"
									className="h-px w-8 bg-border lg:w-12"
								/>
							) : null}
						</li>
					);
				})}
			</ol>
		</>
	);
}

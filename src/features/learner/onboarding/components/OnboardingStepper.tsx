"use client";

import { CheckIcon } from "lucide-react";
import { Fragment } from "react";
import type { OnboardingProgress } from "@/api/contracts/learner/enrollment";
import {
	type OnboardingStepId,
	onboardingSteps,
} from "@/features/learner/onboarding/steps";
import { cn } from "@/lib/utils";

const STEP_LABELS: Record<OnboardingStepId, string> = {
	"career-track": "Career Track",
	profile: "Profile",
	cv: "CV upload",
};

type OnboardingStepperProps = {
	current: OnboardingStepId;
	progress: OnboardingProgress | null;
	onSelectStep?: (stepId: OnboardingStepId) => void;
};

/**
 * Centered 3-step horizontal onboarding progress indicator:
 * Career Track → Profile → CV upload.
 */
export default function OnboardingStepper({
	current,
	progress,
	onSelectStep,
}: OnboardingStepperProps) {
	const currentIndex = onboardingSteps.findIndex((step) => step.id === current);

	return (
		<nav aria-label="Onboarding progress" className="mx-auto w-full max-w-2xl">
			<ol className="flex items-start">
				{onboardingSteps.map((step, index) => {
					const isCompleted =
						Boolean(progress?.[step.doneKey]) && index !== currentIndex;
					const isActive = index === currentIndex;
					const isBeforeCurrent = index < currentIndex;
					const done = isCompleted || isBeforeCurrent;
					const canNavigate = Boolean(onSelectStep && done && !isActive);
					const label = STEP_LABELS[step.id];

					const indicator = (
						<span
							className={cn(
								"flex size-8 items-center justify-center border font-mono text-xs font-semibold transition-colors",
								isActive && "border-primary bg-primary text-primary-foreground",
								done &&
									!isActive &&
									"border-primary bg-primary text-primary-foreground",
								!isActive &&
									!done &&
									"border-input bg-background text-foreground",
							)}
						>
							{done && !isActive ? (
								<CheckIcon className="size-4" aria-hidden="true" />
							) : (
								index + 1
							)}
						</span>
					);

					const textLabel = (
						<span
							className={cn(
								"mt-2 text-center text-xs whitespace-nowrap sm:text-[13px]",
								isActive || done
									? "font-semibold text-foreground"
									: "font-medium text-muted-foreground",
							)}
						>
							{label}
							{done && !isActive ? (
								<span className="sr-only"> (completed)</span>
							) : null}
						</span>
					);

					return (
						<Fragment key={step.id}>
							<li
								aria-current={isActive ? "step" : undefined}
								className="flex shrink-0 flex-col items-center"
							>
								{canNavigate ? (
									<button
										type="button"
										onClick={() => onSelectStep?.(step.id)}
										className="group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
									>
										{indicator}
										{textLabel}
									</button>
								) : (
									<div className="flex flex-col items-center">
										{indicator}
										{textLabel}
									</div>
								)}
							</li>
							{index < onboardingSteps.length - 1 ? (
								<li
									aria-hidden="true"
									className="mx-3 mt-4 h-px flex-1 bg-border sm:mx-5"
								/>
							) : null}
						</Fragment>
					);
				})}
			</ol>
		</nav>
	);
}

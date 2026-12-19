"use client";

import { useState } from "react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import CandidateProfileStep from "@/features/learner/onboarding/components/CandidateProfileStep";
import CareerTrackSearchStep from "@/features/learner/onboarding/components/CareerTrackSearchStep";
import CvUploadStep from "@/features/learner/onboarding/components/CvUploadStep";
import OnboardingStepper from "@/features/learner/onboarding/components/OnboardingStepper";
import type { OnboardingStepId } from "@/features/learner/onboarding/steps";

type CareerTrackOnboardingFlowProps = {
	journey: LearnerJourney;
	/** Optional explicit step controlled by dedicated `/learner/onboarding/*` routes. */
	forcedStep?: OnboardingStepId;
	onNavigateStep?: (step: OnboardingStepId) => void;
	onCompleted?: () => void;
};

function deriveStepFromJourney(journey: LearnerJourney): OnboardingStepId {
	if (!journey.enrollment) return "career-track";
	if (!journey.enrollment.onboarding.profileCompletedAt) return "profile";
	return "cv";
}

/**
 * Shared 3-step onboarding flow (Career Track → Profile → CV upload)
 * embedded directly inside My Career Track and reused by `/learner/onboarding/*`.
 */
export default function CareerTrackOnboardingFlow({
	journey,
	forcedStep,
	onNavigateStep,
	onCompleted,
}: CareerTrackOnboardingFlowProps) {
	const [localStep, setLocalStep] = useState<OnboardingStepId | null>(null);

	const naturalStep = deriveStepFromJourney(journey);
	const rawStep = forcedStep ?? localStep ?? naturalStep;

	// Ensure prerequisites exist before displaying later steps.
	const activeStep: OnboardingStepId =
		rawStep === "cv" && !journey.enrollment?.onboarding.profileCompletedAt
			? journey.enrollment
				? "profile"
				: "career-track"
			: rawStep === "profile" && !journey.enrollment
				? "career-track"
				: rawStep;

	const diagnosticStarted = journey.diagnostic.status !== "not_started";
	const trackTitle = journey.careerTrack?.title ?? "your Career Track";

	const goToStep = (step: OnboardingStepId) => {
		if (step === "career-track" && diagnosticStarted) return;
		if (onNavigateStep) {
			onNavigateStep(step);
		} else {
			setLocalStep(step);
		}
	};

	const handleStepSelect = (step: OnboardingStepId) => {
		if (step === "career-track" && diagnosticStarted) return;
		goToStep(step);
	};

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-10 py-2 sm:gap-12 sm:py-4">
			<OnboardingStepper
				current={activeStep}
				progress={journey.enrollment?.onboarding ?? null}
				onSelectStep={handleStepSelect}
			/>

			{activeStep === "career-track" ? (
				<CareerTrackSearchStep
					savedSlug={journey.enrollment?.careerTrackSlug ?? null}
					locked={diagnosticStarted}
					onConfirmed={() => goToStep("profile")}
				/>
			) : null}

			{activeStep === "profile" && journey.enrollment ? (
				<CandidateProfileStep
					key={journey.enrollment.id}
					enrollment={journey.enrollment}
					careerTrackTitle={trackTitle}
					onContinue={() => goToStep("cv")}
				/>
			) : null}

			{activeStep === "cv" && journey.enrollment ? (
				<CvUploadStep
					enrollment={journey.enrollment}
					careerTrackTitle={trackTitle}
					onBack={() => goToStep("profile")}
					onComplete={() => {
						setLocalStep(null);
						onCompleted?.();
					}}
				/>
			) : null}
		</div>
	);
}

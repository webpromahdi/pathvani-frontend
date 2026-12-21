"use client";

import { useState } from "react";
import type { CareerTrackSearchItem } from "@/api/contracts/career-track";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import CandidateProfileStep from "@/features/learner/onboarding/components/CandidateProfileStep";
import CareerTrackSearchStep from "@/features/learner/onboarding/components/CareerTrackSearchStep";
import CvUploadStep from "@/features/learner/onboarding/components/CvUploadStep";
import OnboardingStepper from "@/features/learner/onboarding/components/OnboardingStepper";
import type { OnboardingStepId } from "@/features/learner/onboarding/steps";
import { useActiveEnrollment } from "@/features/learner/shared/hooks/use-learner-queries";

type CareerTrackOnboardingFlowProps = {
	journey: LearnerJourney;
	/** Optional live enrollment resolved from `GET /api/v1/enrollments/me`. */
	enrollmentOverride?: Enrollment | null;
	/** Optional explicit step controlled by dedicated `/learner/onboarding/*` routes. */
	forcedStep?: OnboardingStepId;
	onNavigateStep?: (step: OnboardingStepId) => void;
	onCompleted?: () => void;
};

function deriveStepFromEnrollment(
	enrollment: Enrollment | null,
): OnboardingStepId {
	if (!enrollment) return "career-track";
	if (!enrollment.onboarding.profileCompletedAt) return "profile";
	return "cv";
}

/**
 * Shared 3-step onboarding flow (Career Track → Profile → CV upload)
 * embedded directly inside My Career Track and reused by `/learner/onboarding/*`.
 */
export default function CareerTrackOnboardingFlow({
	journey,
	enrollmentOverride,
	forcedStep,
	onNavigateStep,
	onCompleted,
}: CareerTrackOnboardingFlowProps) {
	const [localStep, setLocalStep] = useState<OnboardingStepId | null>(null);
	const liveEnrollment = useActiveEnrollment(enrollmentOverride === undefined);
	const enrollment =
		enrollmentOverride !== undefined
			? (enrollmentOverride ?? journey.enrollment)
			: (liveEnrollment.data ?? journey.enrollment);

	const naturalStep = deriveStepFromEnrollment(enrollment);
	const rawStep = forcedStep ?? localStep ?? naturalStep;

	// Ensure prerequisites exist before displaying later steps.
	const activeStep: OnboardingStepId =
		rawStep === "cv" && !enrollment?.onboarding.profileCompletedAt
			? enrollment
				? "profile"
				: "career-track"
			: rawStep === "profile" && !enrollment
				? "career-track"
				: rawStep;

	const diagnosticStarted = journey.diagnostic.status !== "not_started";
	const trackLocked =
		diagnosticStarted || enrollment?.accessTier === "paid_pass";
	const savedTrack: CareerTrackSearchItem | null = enrollment?.careerTrack
		? {
				id: enrollment.careerTrack.id,
				slug: enrollment.careerTrack.slug,
				title: enrollment.careerTrack.title,
				category: enrollment.careerTrack.category,
				icon: enrollment.careerTrack.icon,
			}
		: journey.careerTrack && enrollment
			? {
					slug: journey.careerTrack.slug,
					title: journey.careerTrack.title,
					category: journey.careerTrack.category,
					icon: journey.careerTrack.icon,
				}
			: null;
	const trackTitle =
		savedTrack?.title ?? journey.careerTrack?.title ?? "your Career Track";

	const goToStep = (step: OnboardingStepId) => {
		if (step === "career-track" && trackLocked) return;
		if (onNavigateStep) {
			onNavigateStep(step);
		} else {
			setLocalStep(step);
		}
	};

	const handleStepSelect = (step: OnboardingStepId) => {
		if (step === "career-track" && trackLocked) return;
		goToStep(step);
	};

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-10 py-2 sm:gap-12 sm:py-4">
			<OnboardingStepper
				current={activeStep}
				progress={enrollment?.onboarding ?? null}
				onSelectStep={handleStepSelect}
			/>

			{activeStep === "career-track" ? (
				<CareerTrackSearchStep
					enrollmentId={enrollment?.id ?? null}
					savedSlug={enrollment?.careerTrackSlug ?? null}
					savedTrack={savedTrack}
					locked={trackLocked}
					onConfirmed={() => goToStep("profile")}
				/>
			) : null}

			{activeStep === "profile" && enrollment ? (
				<CandidateProfileStep
					key={enrollment.id}
					enrollment={enrollment}
					careerTrackTitle={trackTitle}
					onContinue={() => goToStep("cv")}
				/>
			) : null}

			{activeStep === "cv" && enrollment ? (
				<CvUploadStep
					enrollment={enrollment}
					careerTrackTitle={trackTitle}
					cvExpired={
						journey.onboarding?.cvExpired ?? enrollment.cv?.isExpired ?? false
					}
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

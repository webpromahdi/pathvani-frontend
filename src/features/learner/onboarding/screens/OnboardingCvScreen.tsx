"use client";

import { useRouter } from "next/navigation";
import ClientRedirect from "@/components/shared/ClientRedirect";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { LEARNER_ROUTES } from "@/config/routes";
import CareerTrackOnboardingFlow from "@/features/learner/onboarding/components/CareerTrackOnboardingFlow";
import type { OnboardingStepId } from "@/features/learner/onboarding/steps";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

const ROUTE_BY_STEP: Record<OnboardingStepId, string> = {
	"career-track": LEARNER_ROUTES.onboardingTrack,
	profile: LEARNER_ROUTES.onboardingProfile,
	cv: LEARNER_ROUTES.onboardingCv,
};

export default function OnboardingCvView() {
	const router = useRouter();
	const journey = useLearnerJourney();

	if (journey.isPending) return <LoadingState />;
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	const enrollment = journey.data.enrollment;
	if (!enrollment) {
		return <ClientRedirect to={LEARNER_ROUTES.onboardingTrack} />;
	}
	if (!enrollment.onboarding.profileCompletedAt) {
		return <ClientRedirect to={LEARNER_ROUTES.onboardingProfile} />;
	}

	return (
		<CareerTrackOnboardingFlow
			journey={journey.data}
			forcedStep="cv"
			onNavigateStep={(step) => router.push(ROUTE_BY_STEP[step])}
			onCompleted={() => router.push(LEARNER_ROUTES.careerTrack)}
		/>
	);
}

"use client";

import { useRouter } from "next/navigation";
import ClientRedirect from "@/components/shared/ClientRedirect";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { LEARNER_ROUTES } from "@/config/routes";
import CareerTrackOnboardingFlow from "@/features/learner/onboarding/components/CareerTrackOnboardingFlow";
import type { OnboardingStepId } from "@/features/learner/onboarding/steps";
import {
	useActiveEnrollment,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";

const ROUTE_BY_STEP: Record<OnboardingStepId, string> = {
	"career-track": LEARNER_ROUTES.onboardingTrack,
	profile: LEARNER_ROUTES.onboardingProfile,
	cv: LEARNER_ROUTES.onboardingCv,
};

export default function OnboardingCvView() {
	const router = useRouter();
	const journey = useLearnerJourney();
	const activeEnrollment = useActiveEnrollment();

	if (journey.isPending || activeEnrollment.isLoading) return <LoadingState />;
	if (journey.isError || activeEnrollment.isError) {
		return (
			<ErrorState
				onRetry={() => {
					if (journey.isError) void journey.refetch();
					if (activeEnrollment.isError) void activeEnrollment.refetch();
				}}
			/>
		);
	}

	const enrollment = activeEnrollment.data ?? journey.data.enrollment;
	if (!enrollment) {
		return <ClientRedirect to={LEARNER_ROUTES.onboardingTrack} />;
	}
	if (!enrollment.onboarding.profileCompletedAt) {
		return <ClientRedirect to={LEARNER_ROUTES.onboardingProfile} />;
	}

	return (
		<CareerTrackOnboardingFlow
			journey={journey.data}
			enrollmentOverride={enrollment}
			forcedStep="cv"
			onNavigateStep={(step) => router.push(ROUTE_BY_STEP[step])}
			onCompleted={() => router.push(LEARNER_ROUTES.careerTrack)}
		/>
	);
}

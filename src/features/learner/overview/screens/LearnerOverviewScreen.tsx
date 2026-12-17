"use client";

import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import DiagnosedOverview from "@/features/learner/overview/components/DiagnosedOverview";
import ExpiredLearnerOverview from "@/features/learner/overview/components/ExpiredLearnerOverview";
import NewLearnerOverview from "@/features/learner/overview/components/NewLearnerOverview";
import NewlyActivatedPaidOverview from "@/features/learner/overview/components/NewlyActivatedPaidOverview";
import PaidLearnerOverview from "@/features/learner/overview/components/PaidLearnerOverview";
import PreDiagnosticOverview from "@/features/learner/overview/components/PreDiagnosticOverview";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { isOnboardingStage } from "@/lib/learner-stage";

/** Chooses one overview composition from the learner's journey stage. */
export default function LearnerOverviewView() {
	const journey = useLearnerJourney();

	if (journey.isPending) return <LoadingState />;
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	const data = journey.data;
	if (isOnboardingStage(data.stage))
		return <NewLearnerOverview journey={data} />;
	if (
		data.stage === "diagnostic_ready" ||
		data.stage === "diagnostic_in_progress"
	) {
		return <PreDiagnosticOverview journey={data} />;
	}
	if (data.stage === "paid_expired") {
		return <ExpiredLearnerOverview journey={data} />;
	}
	if (data.stage === "paid_new") {
		return <NewlyActivatedPaidOverview journey={data} />;
	}
	if (data.stage === "paid_active" && data.progress) {
		return <PaidLearnerOverview journey={data} progress={data.progress} />;
	}
	return <DiagnosedOverview journey={data} />;
}

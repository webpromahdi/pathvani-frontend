"use client";

import { buildLearnerProgressFromSprint } from "@/api/contracts/learner/learner";
import { ErrorState } from "@/components/shared/QueryState";
import WorkspaceSkeleton from "@/components/shared/WorkspaceSkeleton";
import DiagnosedOverview from "@/features/learner/overview/components/DiagnosedOverview";
import ExpiredLearnerOverview from "@/features/learner/overview/components/ExpiredLearnerOverview";
import NewLearnerOverview from "@/features/learner/overview/components/NewLearnerOverview";
import NewlyActivatedPaidOverview from "@/features/learner/overview/components/NewlyActivatedPaidOverview";
import PaidLearnerOverview from "@/features/learner/overview/components/PaidLearnerOverview";
import PreDiagnosticOverview from "@/features/learner/overview/components/PreDiagnosticOverview";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { useCurrentSprint } from "@/features/learner/sprint/hooks/use-sprint";
import { isOnboardingStage } from "@/lib/learner-stage";

/** Chooses one overview composition from the learner's journey stage. */
export default function LearnerOverviewView() {
	const journey = useLearnerJourney();
	const enrollmentId =
		journey.data?.enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const needsSprintHydration =
		journey.data?.stage === "paid_active" && !journey.data.progress;
	const currentSprint = useCurrentSprint(
		enrollmentId,
		Boolean(needsSprintHydration && enrollmentId),
	);

	if (journey.isPending) return <WorkspaceSkeleton />;
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	const data = journey.data;
	if (isOnboardingStage(data.stage)) {
		return <NewLearnerOverview journey={data} />;
	}
	if (
		data.stage === "diagnostic_ready" ||
		data.stage === "diagnostic_in_progress" ||
		data.stage === "diagnostic_processing" ||
		data.stage === "diagnostic_failed"
	) {
		return <PreDiagnosticOverview journey={data} />;
	}
	if (data.stage === "paid_expired") {
		return <ExpiredLearnerOverview journey={data} />;
	}
	if (data.stage === "paid_new") {
		return <NewlyActivatedPaidOverview journey={data} />;
	}
	if (data.stage === "paid_active") {
		if (needsSprintHydration && currentSprint.isPending) {
			return <WorkspaceSkeleton />;
		}
		const progress =
			data.progress ??
			buildLearnerProgressFromSprint({
				sprint: currentSprint.data ?? null,
				enrollment: data.enrollment,
				sprintSummary: data.sprintSummary,
			});
		return (
			<PaidLearnerOverview
				journey={{ ...data, progress }}
				progress={progress}
			/>
		);
	}
	return <DiagnosedOverview journey={data} />;
}

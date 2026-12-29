"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { ErrorState } from "@/components/shared/QueryState";
import { Skeleton } from "@/components/ui/skeleton";
import {
	useAttemptDetail,
	useCareerQuestOverview,
} from "@/features/learner/career-quest/hooks/use-career-quest";
import DashboardHeader from "@/features/learner/overview/components/DashboardHeader";
import DashboardSkeleton from "@/features/learner/overview/components/DashboardSkeleton";
import NextActionBanner from "@/features/learner/overview/components/NextActionBanner";
import {
	DiagnosedSummaryCard,
	PassStatusContextCard,
	PreDiagnosticContextCards,
} from "@/features/learner/overview/components/OverviewContextCards";
import TodayActivitiesCard from "@/features/learner/overview/components/TodayActivitiesCard";

const ReadinessOverviewCard = dynamic(
	() => import("@/features/learner/overview/components/ReadinessOverviewCard"),
	{
		ssr: false,
		loading: () => (
			<div className="flex flex-col gap-5 border border-border bg-card p-6">
				<Skeleton className="h-5 w-40" />
				<Skeleton className="mx-auto size-44 rounded-full" />
				<Skeleton className="h-16 w-full" />
			</div>
		),
	},
);

const WeeklyActivityCard = dynamic(
	() => import("@/features/learner/overview/components/WeeklyActivityCard"),
	{
		ssr: false,
		loading: () => (
			<div className="flex flex-col gap-4 border border-border bg-card p-6">
				<Skeleton className="h-5 w-36" />
				<Skeleton className="h-36 w-full" />
			</div>
		),
	},
);

import {
	resolveHeroBannerModel,
	resolveReadinessOverviewModel,
	resolveTodayActivitiesModel,
	resolveWeeklyActivityModel,
	resolveWelcomeModel,
	shouldFetchCareerQuestForJourney,
	shouldFetchReadinessForStage,
	shouldFetchSprintForStage,
} from "@/features/learner/overview/lib/dashboard-selectors";
import { useReadinessSummary } from "@/features/learner/scoring/hooks/use-scoring";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { useCurrentSprint } from "@/features/learner/sprint/hooks/use-sprint";
import { toDhakaDateString } from "@/lib/dhaka-date";

const emptySubscribe = () => () => {};

/** Client-safe Asia/Dhaka date string (avoids prerender `new Date()` errors under `cacheComponents: true`). */
function useClientDhakaDate(): string {
	return useSyncExternalStore(
		emptySubscribe,
		() => toDhakaDateString(new Date()),
		() => "",
	);
}

/**
 * Dynamic, context-aware Learner Dashboard (Overview).
 * Adapts layout cards, CTAs, and visualizations to the learner's live backend stage
 * across onboarding, diagnostics, Free tier, first Sprint setup, active preparation,
 * rest/pause days, and expired passes without fabricating progress or empty charts.
 */
export default function LearnerOverviewScreen() {
	const clientDhakaDate = useClientDhakaDate();
	const journeyQuery = useLearnerJourney();
	const journey = journeyQuery.data;

	const enrollmentId = journey?.enrollment?.id ?? journey?.enrollmentId ?? null;
	const stage = journey?.stage;

	const fetchSprint = Boolean(
		enrollmentId && stage && shouldFetchSprintForStage(stage),
	);
	const fetchReadiness = Boolean(
		enrollmentId && stage && shouldFetchReadinessForStage(stage),
	);
	const fetchCareerQuest = Boolean(
		enrollmentId && shouldFetchCareerQuestForJourney(journey),
	);

	const sprintQuery = useCurrentSprint(enrollmentId, fetchSprint);
	const readinessQuery = useReadinessSummary(enrollmentId, 30, fetchReadiness);
	const careerQuestQuery = useCareerQuestOverview(
		enrollmentId,
		fetchCareerQuest,
	);

	const activeAttemptId =
		stage === "paid_active"
			? (careerQuestQuery.data?.continueMission?.activeAttemptId ?? null)
			: null;
	const attemptQuery = useAttemptDetail(
		enrollmentId,
		activeAttemptId,
		Boolean(enrollmentId && activeAttemptId),
	);

	if (journeyQuery.isPending) {
		return <DashboardSkeleton />;
	}

	if (journeyQuery.isError || !journey) {
		return <ErrorState onRetry={() => journeyQuery.refetch()} />;
	}

	// Wait for initial Sprint resolution on active paid learners so hero and today's activities render cleanly without flickering
	if (journey.stage === "paid_active" && sprintQuery.isPending) {
		return <DashboardSkeleton />;
	}

	const sprint = sprintQuery.data ?? null;
	const readiness = readinessQuery.data ?? null;
	const careerQuest = careerQuestQuery.data ?? null;
	const activeAttempt = attemptQuery.data?.attempt ?? null;

	const fallbackDhakaDate =
		sprint?.todayDate ??
		(readiness?.asOfDate ? toDhakaDateString(readiness.asOfDate) : "") ??
		clientDhakaDate;
	const effectiveDhakaDate = fallbackDhakaDate || clientDhakaDate;

	const welcomeModel = resolveWelcomeModel({
		journey,
		sprint,
		todayDhakaDate: effectiveDhakaDate,
	});
	const heroModel = resolveHeroBannerModel({
		journey,
		sprint,
		careerQuest,
		activeAttempt,
	});
	const todayModel = resolveTodayActivitiesModel({
		journey,
		sprint,
		careerQuest,
	});

	const readinessModel = readiness
		? resolveReadinessOverviewModel(readiness)
		: null;
	const weeklyActivityModel =
		sprint && sprint.days.length > 0
			? resolveWeeklyActivityModel(sprint)
			: null;

	const showReadinessCard = shouldFetchReadinessForStage(journey.stage);
	const showWeeklyActivityChart =
		(journey.stage === "paid_active" &&
			(sprintQuery.isPending ||
				sprintQuery.isError ||
				Boolean(sprint?.hasGeneratedPlan && sprint.days.length > 0))) ||
		(journey.stage === "paid_expired" &&
			Boolean(sprint?.hasPersistedDaysInWeek && sprint.days.length > 0));

	return (
		<div className="flex flex-col gap-6">
			<DashboardHeader model={welcomeModel} />

			<div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
				{/* Primary left column (~58%): Hero Banner + Today's Activities */}
				<div className="flex min-w-0 flex-col gap-6 xl:col-span-7">
					<NextActionBanner model={heroModel} />
					<TodayActivitiesCard
						model={todayModel}
						isSprintError={
							journey.stage === "paid_active" && sprintQuery.isError
						}
						onRetrySprint={() => sprintQuery.refetch()}
					/>
				</div>

				{/* Secondary right column (~42%): Readiness Overview + Weekly Activity (or stage-appropriate context cards) */}
				<aside
					aria-label="Readiness and weekly preparation summary"
					className="flex min-w-0 flex-col gap-6 xl:col-span-5"
				>
					{showReadinessCard ? (
						<>
							<ReadinessOverviewCard
								model={readinessModel}
								isLoading={readinessQuery.isPending}
								isError={readinessQuery.isError}
								onRetry={() => readinessQuery.refetch()}
							/>

							{showWeeklyActivityChart ? (
								<WeeklyActivityCard
									model={weeklyActivityModel}
									isLoading={sprintQuery.isPending}
									isError={sprintQuery.isError}
									onRetry={() => sprintQuery.refetch()}
								/>
							) : journey.stage === "diagnosed" ? (
								<DiagnosedSummaryCard journey={journey} />
							) : (
								<PassStatusContextCard journey={journey} />
							)}
						</>
					) : (
						<PreDiagnosticContextCards journey={journey} />
					)}
				</aside>
			</div>
		</div>
	);
}

"use client";

import { ArrowRightIcon, CompassIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import CareerRoadCard from "@/features/learner/career-quest/components/CareerRoadCard";
import ContinueLearningCard from "@/features/learner/career-quest/components/ContinueLearningCard";
import DailyQuestCard from "@/features/learner/career-quest/components/DailyQuestCard";
import LearningPathSection from "@/features/learner/career-quest/components/LearningPathSection";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import TargetedReviewCard from "@/features/learner/career-quest/components/TargetedReviewCard";
import { useCareerQuestOverview } from "@/features/learner/career-quest/hooks/use-career-quest";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

/**
 * Career Quest Home (`/learner/career-quest`).
 * Unified mission-based learning hub combining Continue Learning, Learning Path,
 * Career Road & Streak, Daily Quest, and Targeted Review.
 */
export default function CareerQuestOverviewScreen() {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const hasEnrollment = Boolean(enrollment);
	const overviewQuery = useCareerQuestOverview(hasEnrollment, {
		enrollment,
		stage: journey.data?.stage ?? null,
		careerTrackTitle: journey.data?.careerTrack?.title ?? null,
	});

	if (journey.isPending || (hasEnrollment && overviewQuery.isPending)) {
		return <LoadingState label="Loading Career Quest" />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	if (!enrollment) {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-5 border border-border bg-card p-6 sm:p-8">
				<div className="flex items-start gap-3">
					<CompassIcon
						className="mt-1 size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<h1 className="text-xl font-bold tracking-tight text-foreground">
							Select a Career Track first
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							Choose your target Career Track and complete your free Skill Test
							to unlock your guided Career Quest pathway.
						</p>
					</div>
				</div>
				<Button asChild size="xl" className="w-full sm:w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	if (overviewQuery.isError || !overviewQuery.data) {
		return <ErrorState onRetry={() => overviewQuery.refetch()} />;
	}

	const data = overviewQuery.data;

	if (data.accessState.accessTier === "free") {
		const pending = journey.data.subscription?.pendingPayment ?? null;
		return (
			<FreeQuestGate
				trackName={data.careerTrackName}
				pendingPaymentId={pending?.id}
				pendingPaymentRef={pending?.providerRef}
			/>
		);
	}

	if (data.learnerState === "pack_unavailable") {
		return (
			<div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-1 sm:py-2">
				<header className="flex flex-col gap-1.5">
					<Eyebrow className="font-semibold text-primary">
						{data.careerTrackName}
					</Eyebrow>
					<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
						Career Quest
					</h1>
				</header>
				<div className="max-w-xl border border-border bg-card p-6 sm:p-8">
					<h2 className="text-lg font-semibold text-foreground">
						Career Quest pack in preparation
					</h2>
					<p className="mt-2 text-sm/relaxed text-muted-foreground">
						Role Knowledge Pack missions for {data.careerTrackName} are not
						published in this preview yet. Your enrollment and Skill Test
						results stay safely saved.
					</p>
					<div className="mt-5 flex flex-wrap gap-3">
						<Button asChild size="lg">
							<AppLink href={LEARNER_ROUTES.sprint}>Open Weekly Sprint</AppLink>
						</Button>
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.careerTrack}>
								My Career Track
							</AppLink>
						</Button>
					</div>
				</div>
			</div>
		);
	}

	const isExpired = data.accessState.isPassExpired;

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-1 sm:py-2">
			<header className="flex flex-col gap-1.5">
				<Eyebrow className="font-semibold text-primary">
					{data.careerTrackName}
				</Eyebrow>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					Career Quest
				</h1>
				<p className="text-sm text-muted-foreground sm:text-base">
					Pick up where you left off or explore a skill.
				</p>
			</header>

			{isExpired ? (
				<ExpiredPassBanner
					passExpiresAt={data.accessState.passExpiresAt}
					contextNote="You can browse your chapters and inspect completed attempts in read-only mode. Renew your pass to start new missions."
				/>
			) : null}

			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem] xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-8">
				{/* Main left column */}
				<div className="flex min-w-0 flex-col gap-8">
					<ContinueLearningCard
						learnerState={data.learnerState}
						careerTrackName={data.careerTrackName}
						recommendedMission={data.recommendedMission}
						summary={data.summary}
						isPassExpired={isExpired}
					/>

					<LearningPathSection skills={data.skills} />
				</div>

				{/* Right rail */}
				<aside
					aria-label="Career Road, Daily Quest, and Targeted review"
					className="flex min-w-0 flex-col gap-5"
				>
					<CareerRoadCard careerRoad={data.careerRoad} streak={data.streak} />

					<DailyQuestCard
						dailyQuest={data.dailyQuest}
						isPassExpired={isExpired}
					/>

					<TargetedReviewCard dueReviews={data.dueReviews} />
				</aside>
			</div>
		</div>
	);
}

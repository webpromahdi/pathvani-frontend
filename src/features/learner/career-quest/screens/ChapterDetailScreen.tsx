"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { getErrorCode, getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { FreeQuestGate } from "@/features/learner/career-quest/components/QuestAccessGate";
import { useChapterDetail } from "@/features/learner/career-quest/hooks/use-career-quest";
import SkillDetailScreen from "@/features/learner/career-quest/screens/SkillDetailScreen";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

/**
 * Resolves a deep-linked `/learner/career-quest/chapters/[chapterId]` route
 * directly into the unified Skill Pathway with the target chapter expanded.
 */
export default function ChapterDetailScreen({
	chapterId,
}: {
	chapterId: string;
}) {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const isFreeTier = enrollment?.accessTier === "free";

	const chapterQuery = useChapterDetail(
		enrollmentId,
		chapterId,
		Boolean(enrollmentId) && !isFreeTier,
	);

	if (
		journey.isPending ||
		(Boolean(enrollmentId) && !isFreeTier && chapterQuery.isPending)
	) {
		return <LoadingState label="Loading Chapter Pathway" />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	const trackName = journey.data?.careerTrack?.title ?? "Career Quest";
	const isPaidPassRequired =
		chapterQuery.isError &&
		getErrorCode(chapterQuery.error) === "PAID_PASS_REQUIRED";

	if (isFreeTier || isPaidPassRequired) {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<FreeQuestGate
				trackName={trackName}
				moduleTitle="Chapter Pathway"
				pendingPaymentId={pending?.id}
				pendingPaymentRef={pending?.providerRef}
			/>
		);
	}

	if (chapterQuery.isError) {
		return (
			<ErrorState
				description={getErrorMessage(chapterQuery.error)}
				onRetry={() => chapterQuery.refetch()}
			/>
		);
	}

	const data = chapterQuery.data;
	if (!data) return null;

	if (data.chapter.skillNodeId) {
		return (
			<SkillDetailScreen
				skillId={data.chapter.skillNodeId}
				initialChapterId={data.chapter.chapterNodeId}
			/>
		);
	}

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6 py-1 sm:py-2">
			<AppLink
				href={LEARNER_ROUTES.careerQuest}
				className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
			>
				<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
				Back to Career Quest
			</AppLink>

			<header className="flex flex-col gap-1.5">
				<Eyebrow className="font-semibold text-primary">{trackName}</Eyebrow>
				<h1 className="text-3xl font-bold tracking-tight text-foreground">
					{data.chapter.name}
				</h1>
				{data.chapter.description ? (
					<p className="text-sm text-muted-foreground">
						{data.chapter.description}
					</p>
				) : null}
			</header>

			<ul className="divide-y divide-border border border-border bg-card">
				{data.missions.map((mission) => (
					<li
						key={mission.id}
						className="flex items-center justify-between gap-4 px-5 py-4"
					>
						<div>
							<p className="text-sm font-semibold text-foreground">
								{mission.title}
							</p>
							<p className="text-xs text-muted-foreground">
								{mission.estimatedMinutes} min · {mission.challengeCount}{" "}
								challenge{mission.challengeCount === 1 ? "" : "s"}
							</p>
						</div>
						<Button asChild size="sm">
							<AppLink href={LEARNER_ROUTES.careerQuestMission(mission.id)}>
								Open
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</AppLink>
						</Button>
					</li>
				))}
			</ul>
		</div>
	);
}

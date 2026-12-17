"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	ClockIcon,
	FlagIcon,
	LockIcon,
	RotateCcwIcon,
	ShieldCheckIcon,
} from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import MissionStatusBadge from "@/features/learner/career-quest/components/MissionStatusBadge";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import { useChapterDetail } from "@/features/learner/career-quest/hooks/use-career-quest";
import { difficultyLabels } from "@/features/learner/career-quest/lib/quest-labels";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

export default function ChapterDetailView({
	chapterId,
}: {
	chapterId: string;
}) {
	const journey = useLearnerJourney();
	const chapterQuery = useChapterDetail(
		chapterId,
		Boolean(journey.data?.enrollment),
	);

	if (journey.isPending || chapterQuery.isPending) {
		return <LoadingState label="Loading chapter pathway" />;
	}
	if (journey.isError || chapterQuery.isError) {
		return (
			<ErrorState
				onRetry={() =>
					journey.isError ? journey.refetch() : chapterQuery.refetch()
				}
			/>
		);
	}
	const data = chapterQuery.data;
	if (!data) return null;

	if (data.accessState.accessTier === "free") {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<FreeQuestGate
				trackName={data.careerTrackName}
				moduleTitle={data.chapter.title}
				pendingPaymentId={pending?.id}
				pendingPaymentRef={pending?.providerRef}
			/>
		);
	}

	const isExpired = data.accessState.isPassExpired;
	const progressPct =
		data.totalMissions > 0
			? Math.round((data.completedMissions / data.totalMissions) * 100)
			: 0;

	return (
		<div className="flex flex-col gap-10">
			<div className="flex flex-col gap-4">
				<Breadcrumb>
					<BreadcrumbList className="text-xs">
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<AppLink href={LEARNER_ROUTES.careerQuest}>
									Career Quest
								</AppLink>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<AppLink href={LEARNER_ROUTES.careerQuestSkill(data.skill.id)}>
									{data.skill.name}
								</AppLink>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>{data.chapter.title}</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>

				<WorkspacePageHeader
					eyebrow={`${data.careerTrackName} · ${data.skill.name}`}
					title={data.chapter.title}
					description={data.chapter.description}
				/>
			</div>

			{isExpired ? (
				<ExpiredPassBanner passExpiresAt={data.accessState.passExpiresAt} />
			) : null}

			{data.isLocked && data.lockReason ? (
				<div
					role="status"
					className="flex items-start gap-3 border border-primary/30 bg-surface px-5 py-4 text-sm/relaxed"
				>
					<LockIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div>
						<p className="font-semibold text-foreground">
							Prerequisite chapter required
						</p>
						<p className="text-muted-foreground">{data.lockReason}</p>
						{data.chapter.prerequisiteChapterId ? (
							<Button asChild variant="outline" size="sm" className="mt-3">
								<AppLink
									href={LEARNER_ROUTES.careerQuestChapter(
										data.chapter.prerequisiteChapterId,
									)}
								>
									Open Prerequisite Chapter
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
						) : null}
					</div>
				</div>
			) : null}

			{/* Learning objectives & compact progress */}
			<div className="grid gap-8 border-y py-6 lg:grid-cols-12">
				<section
					aria-labelledby="objectives-title"
					className="flex flex-col gap-2.5 lg:col-span-7"
				>
					<h2
						id="objectives-title"
						className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase"
					>
						Learning objectives
					</h2>
					<ul className="flex flex-col gap-2 text-sm/relaxed text-foreground">
						{data.chapter.objectives.map((obj) => (
							<li key={obj} className="flex items-start gap-2">
								<CheckCircle2Icon
									className="mt-1 size-3.5 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<span>{obj}</span>
							</li>
						))}
					</ul>
				</section>

				<section
					aria-label="Chapter progress"
					className="flex flex-col justify-center gap-3 border-t pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6"
				>
					<div className="flex items-baseline justify-between gap-2">
						<span className="text-sm font-semibold text-foreground">
							Chapter progress
						</span>
						<span className="font-mono text-xs text-muted-foreground">
							{data.completedMissions}/{data.totalMissions} missions
							{data.checkpoint
								? ` · Checkpoint ${data.checkpoint.passed ? "passed" : "pending"}`
								: ""}
						</span>
					</div>
					<Progress
						value={progressPct}
						aria-label={`${progressPct}% of chapter missions completed`}
						className="h-1.5"
					/>
					<p className="text-xs text-muted-foreground">
						Completed missions stay preserved permanently—even if you miss an
						answer or retry a checkpoint.
					</p>
				</section>
			</div>

			{/* Ordered Quest Mission Pathway */}
			<section
				aria-labelledby="missions-pathway-heading"
				className="flex flex-col gap-4"
			>
				<h2
					id="missions-pathway-heading"
					className="text-lg font-semibold text-foreground"
				>
					Quest Missions
				</h2>
				<ol className="divide-y border-y">
					{data.missions.map(({ mission, progress }, idx) => (
						<li
							key={mission.id}
							className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
						>
							<div className="flex min-w-0 items-start gap-4">
								<span className="mt-0.5 flex size-7 shrink-0 items-center justify-center border font-mono text-xs text-muted-foreground">
									0{idx + 1}
								</span>
								<div className="min-w-0 flex-1">
									<div className="flex flex-wrap items-center gap-2">
										<h3 className="text-base font-medium text-foreground">
											{mission.title}
										</h3>
										<MissionStatusBadge status={progress.status} />
									</div>
									<p className="mt-1 text-sm text-muted-foreground">
										{mission.conceptName}
									</p>
									<p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
										<span>{difficultyLabels[mission.difficulty]}</span>
										<span className="inline-flex items-center gap-1">
											<ClockIcon className="size-3" aria-hidden="true" />
											{mission.estimatedMinutes} min
										</span>
										{progress.bestIndependentScore !== null ? (
											<span className="text-foreground">
												Best independent: {progress.bestIndependentScore}%
											</span>
										) : progress.assistedOnlyCompleted ? (
											<span className="text-warning">
												Assisted completion ({progress.bestScore}%) · retry
												independently for Mastery
											</span>
										) : null}
									</p>
								</div>
							</div>

							<div className="flex shrink-0 items-center gap-2 pl-11 sm:pl-0">
								{progress.status === "locked" ? (
									<Button type="button" variant="outline" size="lg" disabled>
										<LockIcon data-icon="inline-start" />
										Locked
									</Button>
								) : (
									<Button
										asChild
										variant={
											progress.status === "in_progress" ||
											progress.status === "review_recommended"
												? "default"
												: "outline"
										}
										size="lg"
									>
										<AppLink
											href={LEARNER_ROUTES.careerQuestMission(mission.id)}
										>
											{isExpired
												? "Inspect"
												: progress.hasDraft
													? "Resume Mission"
													: progress.status === "completed"
														? "Review Mission"
														: progress.status === "review_recommended"
															? "Review & Retry"
															: "Start Mission"}
											<ArrowRightIcon data-icon="inline-end" />
										</AppLink>
									</Button>
								)}
							</div>
						</li>
					))}
				</ol>
			</section>

			{/* Chapter Checkpoint Milestone */}
			{data.checkpoint ? (
				<section
					aria-labelledby="checkpoint-heading"
					className="flex flex-col gap-5 border-l-2 border-primary bg-surface p-6"
				>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
						<div className="flex flex-col gap-1.5">
							<div className="flex flex-wrap items-center gap-2">
								<span className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.12em] text-primary uppercase">
									<FlagIcon className="size-3.5" aria-hidden="true" />
									{data.checkpoint.isRequired
										? "Required Chapter Checkpoint"
										: "Chapter Checkpoint"}
								</span>
								<MissionStatusBadge status={data.checkpoint.status} />
							</div>
							<h2
								id="checkpoint-heading"
								className="text-xl font-semibold text-foreground"
							>
								{data.checkpoint.mission.title}
							</h2>
							<p className="max-w-2xl text-sm/relaxed text-muted-foreground">
								{data.checkpoint.mission.content.missionBrief}
							</p>
						</div>

						{!data.isLocked ? (
							<Button
								asChild
								size="xl"
								variant={data.checkpoint.passed ? "outline" : "default"}
								disabled={
									!isExpired &&
									!data.checkpoint.canAttemptNow &&
									!data.checkpoint.passed
								}
								className="w-fit shrink-0"
							>
								<AppLink
									href={LEARNER_ROUTES.careerQuestMission(
										data.checkpoint.mission.id,
									)}
								>
									{isExpired
										? "Inspect Checkpoint"
										: data.checkpoint.passed
											? "Review Checkpoint"
											: data.checkpoint.latestAttempt
												? "Start Equivalent Retry"
												: "Start Checkpoint"}
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
						) : null}
					</div>

					<dl className="grid gap-4 border-t pt-4 text-xs sm:grid-cols-3">
						<div>
							<dt className="text-muted-foreground">Passing standard</dt>
							<dd className="mt-0.5 font-mono font-medium text-foreground">
								{data.checkpoint.mission.passThreshold}% independent
							</dd>
						</div>
						<div>
							<dt className="text-muted-foreground">Weekly attempt limit</dt>
							<dd className="mt-0.5 font-mono font-medium text-foreground">
								{data.checkpoint.attemptsUsedThisWeek} /{" "}
								{data.checkpoint.maxAttemptsPerWeek} used this week
							</dd>
						</div>
						<div>
							<dt className="text-muted-foreground">Eligibility effect</dt>
							<dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-foreground">
								<ShieldCheckIcon
									className="size-3.5 text-primary"
									aria-hidden="true"
								/>
								Updates Skill Map &amp; Mock Interview gate
							</dd>
						</div>
					</dl>

					{data.checkpoint.latestAttempt &&
					data.checkpoint.latestAttempt.status === "evaluated" &&
					!data.checkpoint.passed ? (
						<div className="border bg-background px-4 py-3 text-xs/relaxed text-muted-foreground">
							<p className="font-medium text-foreground">
								Last checkpoint score:{" "}
								<span className="font-mono">
									{data.checkpoint.latestAttempt.score}%
								</span>{" "}
								— not yet passed.
							</p>
							<p className="mt-0.5">
								Your completed chapter missions, XP, and achievements stay
								preserved. Revisit any mission above to reinforce missed
								concepts, then start an equivalent independent retry.
							</p>
						</div>
					) : null}
				</section>
			) : null}

			{data.dueReviews.length > 0 ? (
				<section
					aria-labelledby="chapter-reviews-title"
					className="flex flex-col gap-3 border-t pt-6"
				>
					<h2
						id="chapter-reviews-title"
						className="text-sm font-semibold text-foreground"
					>
						Queued reviews in this chapter
					</h2>
					<ul className="divide-y border-y">
						{data.dueReviews.map((item) => (
							<li
								key={item.id}
								className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
							>
								<div>
									<p className="font-medium text-foreground">
										{item.conceptName}
									</p>
									<p className="text-xs text-muted-foreground">{item.reason}</p>
								</div>
								<Button asChild variant="outline" size="sm">
									<AppLink
										href={`${LEARNER_ROUTES.careerQuestMission(item.missionId)}?reviewId=${encodeURIComponent(item.id)}`}
									>
										<RotateCcwIcon data-icon="inline-start" />
										Start Review
									</AppLink>
								</Button>
							</li>
						))}
					</ul>
				</section>
			) : null}
		</div>
	);
}

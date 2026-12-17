"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	ClockIcon,
	FlagIcon,
	LockIcon,
} from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import MissionStatusBadge from "@/features/learner/career-quest/components/MissionStatusBadge";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import { useSkillDetail } from "@/features/learner/career-quest/hooks/use-career-quest";
import { difficultyLabels } from "@/features/learner/career-quest/lib/quest-labels";
import ProficiencyBadge from "@/features/learner/diagnose/components/ProficiencyBadge";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

export default function SkillDetailView({ skillId }: { skillId: string }) {
	const journey = useLearnerJourney();
	const detailQuery = useSkillDetail(
		skillId,
		Boolean(journey.data?.enrollment),
	);

	if (journey.isPending || detailQuery.isPending) {
		return <LoadingState label="Loading skill pathway" />;
	}
	if (journey.isError || detailQuery.isError) {
		return (
			<ErrorState
				onRetry={() =>
					journey.isError ? journey.refetch() : detailQuery.refetch()
				}
			/>
		);
	}
	const data = detailQuery.data;
	if (!data) return null;

	if (data.accessState.accessTier === "free") {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<FreeQuestGate
				trackName={data.careerTrackName}
				moduleTitle={data.skill.name}
				pendingPaymentId={pending?.id}
				pendingPaymentRef={pending?.providerRef}
			/>
		);
	}

	const isExpired = data.accessState.isPassExpired;

	return (
		<div className="flex flex-col gap-10">
			<div className="flex flex-col gap-4">
				<AppLink
					href={LEARNER_ROUTES.careerQuest}
					className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
				>
					<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
					Back to Career Quest
				</AppLink>

				<WorkspacePageHeader
					eyebrow={`${data.careerTrackName} · Skill Weight ${data.skill.weight}%${data.skill.isMustHave ? " · Must-have" : ""}`}
					title={data.skill.name}
					description={data.skill.summary}
					actions={
						<div className="flex flex-wrap items-center gap-2">
							<ProficiencyBadge level={data.proficiencyStatus} />
							{data.assessmentsCount > 0 ? (
								<span className="border bg-surface px-2.5 py-1 font-mono text-xs text-foreground">
									Mastery {Math.round(data.masteryScore)}% · Freshness{" "}
									{Math.round(data.freshnessFactor * 100)}%
								</span>
							) : null}
						</div>
					}
				/>
			</div>

			{isExpired ? (
				<ExpiredPassBanner passExpiresAt={data.accessState.passExpiresAt} />
			) : null}

			<div className="flex flex-col gap-10">
				{data.chapters.map((ch) => (
					<section
						key={ch.chapter.id}
						aria-labelledby={`ch-${ch.chapter.id}`}
						className="flex flex-col gap-4"
					>
						<div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
							<div>
								<div className="flex flex-wrap items-center gap-2">
									<h2
										id={`ch-${ch.chapter.id}`}
										className="text-lg font-semibold text-foreground"
									>
										{ch.chapter.title}
									</h2>
									{ch.isLocked ? (
										<Badge
											variant="outline"
											className="gap-1 font-mono text-[10px]"
										>
											<LockIcon className="size-3" aria-hidden="true" />
											Prerequisite required
										</Badge>
									) : null}
									{ch.chapter.isCheckpointRequired ? (
										<Badge
											variant={ch.checkpoint?.passed ? "secondary" : "outline"}
											className="gap-1 font-mono text-[10px]"
										>
											<FlagIcon className="size-3" aria-hidden="true" />
											{ch.checkpoint?.passed
												? "Checkpoint passed"
												: "Required checkpoint"}
										</Badge>
									) : null}
								</div>
								<p className="mt-1 text-sm text-muted-foreground">
									{ch.isLocked && ch.lockReason
										? ch.lockReason
										: ch.chapter.description}
								</p>
							</div>

							<AppLink
								href={LEARNER_ROUTES.careerQuestChapter(ch.chapter.id)}
								className="shrink-0 text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								Open Chapter Details
							</AppLink>
						</div>

						<ul className="divide-y border-y">
							{ch.missions.map(({ mission, progress }) => (
								<li
									key={mission.id}
									className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
								>
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<span className="text-sm font-medium text-foreground">
												{mission.title}
											</span>
											<MissionStatusBadge status={progress.status} />
										</div>
										<p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
											<span>{mission.conceptName}</span>
											<span aria-hidden="true">·</span>
											<span>{difficultyLabels[mission.difficulty]}</span>
											<span aria-hidden="true">·</span>
											<span className="inline-flex items-center gap-1 font-mono">
												<ClockIcon className="size-3" aria-hidden="true" />
												{mission.estimatedMinutes} min
											</span>
											{progress.bestIndependentScore !== null ? (
												<>
													<span aria-hidden="true">·</span>
													<span className="font-mono text-foreground">
														Best independent: {progress.bestIndependentScore}%
													</span>
												</>
											) : progress.assistedOnlyCompleted ? (
												<>
													<span aria-hidden="true">·</span>
													<span className="text-warning">
														Assisted only (retry independently for Mastery)
													</span>
												</>
											) : null}
										</p>
									</div>

									<Button
										asChild
										variant={
											progress.status === "in_progress" ? "default" : "outline"
										}
										size="sm"
										disabled={progress.status === "locked"}
										className="w-fit shrink-0"
									>
										<AppLink
											href={LEARNER_ROUTES.careerQuestMission(mission.id)}
										>
											{progress.status === "locked"
												? "Locked"
												: isExpired
													? "Inspect"
													: progress.hasDraft
														? "Resume"
														: progress.status === "completed"
															? "Review"
															: "Start"}
											{progress.status !== "locked" ? (
												<ArrowRightIcon data-icon="inline-end" />
											) : null}
										</AppLink>
									</Button>
								</li>
							))}

							{ch.checkpoint ? (
								<li className="flex flex-col gap-3 bg-surface px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<FlagIcon
												className="size-4 shrink-0 text-primary"
												aria-hidden="true"
											/>
											<span className="text-sm font-semibold text-foreground">
												{ch.checkpoint.mission.title}
											</span>
											<MissionStatusBadge status={ch.checkpoint.status} />
										</div>
										<p className="mt-1 text-xs text-muted-foreground">
											Independent chapter milestone ·{" "}
											<span className="font-mono">
												{ch.checkpoint.attemptsUsedThisWeek}/
												{ch.checkpoint.maxAttemptsPerWeek}
											</span>{" "}
											attempts this week
											{ch.checkpoint.bestIndependentScore !== null
												? ` · Best score: ${ch.checkpoint.bestIndependentScore}%`
												: ""}
										</p>
									</div>

									<Button
										asChild
										variant={ch.checkpoint.passed ? "outline" : "default"}
										size="sm"
										disabled={ch.isLocked}
										className="w-fit shrink-0"
									>
										<AppLink
											href={LEARNER_ROUTES.careerQuestMission(
												ch.checkpoint.mission.id,
											)}
										>
											{ch.isLocked
												? "Locked"
												: isExpired
													? "Inspect Result"
													: ch.checkpoint.passed
														? "Review Checkpoint"
														: ch.checkpoint.latestAttempt
															? "Retry Checkpoint"
															: "Start Checkpoint"}
										</AppLink>
									</Button>
								</li>
							) : null}
						</ul>
					</section>
				))}
			</div>
		</div>
	);
}

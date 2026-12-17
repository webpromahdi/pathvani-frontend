"use client";

import {
	ArrowRightIcon,
	CalendarCheckIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	ChevronRightIcon,
	ClockIcon,
	CopyIcon,
	FlagIcon,
	LockIcon,
	RotateCcwIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import { useCareerQuestOverview } from "@/features/learner/career-quest/hooks/use-career-quest";
import {
	difficultyLabels,
	missionTypeLabels,
} from "@/features/learner/career-quest/lib/quest-labels";
import ProficiencyBadge from "@/features/learner/diagnose/components/ProficiencyBadge";
import PrimaryActionPanel, {
	onPrimaryButton,
	onPrimaryOutlineButton,
} from "@/features/learner/overview/components/PrimaryActionPanel";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { cn } from "@/lib/utils";

export default function CareerQuestOverviewView() {
	const journey = useLearnerJourney();
	const hasEnrollment = Boolean(journey.data?.enrollment);
	const overviewQuery = useCareerQuestOverview(hasEnrollment);
	const [openSkills, setOpenSkills] = useState<Record<string, boolean>>({});

	if (journey.isPending || (hasEnrollment && overviewQuery.isPending)) {
		return <LoadingState label="Loading Career Quest" />;
	}
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	if (!journey.data?.enrollment) {
		return (
			<div className="flex max-w-xl flex-col gap-5 py-4">
				<WorkspacePageHeader
					eyebrow="Preparation"
					title="Career Quest"
					description="Select a Career Track and complete your free Skill Test to unlock your guided Career Quest pathway."
				/>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" />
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

	const isExpired = data.accessState.isPassExpired;
	const rec = data.recommendedMission;
	const missionPercent =
		data.summary.totalMissions > 0
			? Math.round(
					(data.summary.completedMissions / data.summary.totalMissions) * 100,
				)
			: 0;

	const isSkillExpanded = (skillId: string, defaultOpen: boolean) =>
		openSkills[skillId] !== undefined ? openSkills[skillId] : defaultOpen;

	const copyDailyShare = async () => {
		if (!data.dailyQuest.shareSummaryText) return;
		try {
			await navigator.clipboard.writeText(data.dailyQuest.shareSummaryText);
			toast.success("Answer-free Daily Quest summary copied.");
		} catch {
			toast.error("Unable to copy automatically.");
		}
	};

	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow={`Career Quest · ${data.careerTrackName} · Pack v${data.packVersion}`}
				title="Learn and practice by concept"
				description={data.currentObjective}
				actions={
					<div className="flex flex-wrap gap-2.5">
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.careerQuestReview}>
								<RotateCcwIcon data-icon="inline-start" />
								Targeted Review
								{data.summary.dueReviewsCount > 0
									? ` (${data.summary.dueReviewsCount})`
									: ""}
							</AppLink>
						</Button>
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.skillMap}>Skill Map</AppLink>
						</Button>
					</div>
				}
			/>

			{isExpired ? (
				<ExpiredPassBanner
					passExpiresAt={data.accessState.passExpiresAt}
					contextNote="You can browse your chapters and inspect completed attempts in read-only mode. Renew your pass to start new missions."
				/>
			) : null}

			{/* Single dominant Continue Mission action */}
			{rec ? (
				<PrimaryActionPanel
					eyebrow={
						rec.progress.hasDraft
							? "Resume saved mission"
							: `Recommended · ${missionTypeLabels[rec.mission.missionType]}`
					}
					title={rec.mission.title}
					description={
						<>
							<span>{rec.reason}</span>
							<span className="mt-1.5 block font-mono text-xs text-primary-foreground/80">
								{rec.mission.skillName} · {rec.mission.chapterTitle} ·{" "}
								{difficultyLabels[rec.mission.difficulty]} · ~
								{rec.mission.estimatedMinutes} min
							</span>
						</>
					}
					actions={
						<>
							<Button asChild size="xl" className={onPrimaryButton}>
								<AppLink
									href={LEARNER_ROUTES.careerQuestMission(rec.mission.id)}
								>
									{isExpired
										? "Inspect Mission"
										: rec.progress.hasDraft
											? "Resume Mission"
											: "Continue Mission"}
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
							<Button
								asChild
								variant="outline"
								size="xl"
								className={onPrimaryOutlineButton}
							>
								<AppLink
									href={LEARNER_ROUTES.careerQuestChapter(
										rec.mission.chapterId,
									)}
								>
									Open Chapter
								</AppLink>
							</Button>
						</>
					}
				/>
			) : null}

			{/* Compact mission completion bar + Daily Quest & Targeted Review shortcuts */}
			<div className="grid gap-8 border-y py-6 lg:grid-cols-12">
				<section
					aria-label="Mission completion summary"
					className="flex flex-col justify-between gap-3 lg:col-span-5"
				>
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<h2 className="text-sm font-semibold text-foreground">
							Track mission progress
						</h2>
						<span className="font-mono text-xs text-muted-foreground">
							{data.summary.completedMissions}/{data.summary.totalMissions}{" "}
							missions · {data.summary.passedCheckpoints}/
							{data.summary.requiredCheckpoints} checkpoints
						</span>
					</div>
					<Progress
						value={missionPercent}
						aria-label={`${missionPercent}% of track missions completed`}
						className="h-1.5"
					/>
					<p className="text-xs text-muted-foreground">
						Mission completion tracks practice progress. Independent Mastery
						evidence is tracked separately in the{" "}
						<AppLink
							href={LEARNER_ROUTES.skillMap}
							className="font-medium text-primary underline-offset-4 hover:underline"
						>
							Skill Map
						</AppLink>
						.
					</p>
				</section>

				{/* Daily Quest shortcut */}
				<section
					aria-labelledby="daily-quest-title"
					className="flex flex-col justify-between gap-3 border-t pt-5 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6"
				>
					<div className="flex items-start justify-between gap-2">
						<div>
							<p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
								Daily Quest · {data.dailyQuest.dateDhaka}
								{data.dailyQuest.batchCode
									? ` · ${data.dailyQuest.batchCode}`
									: ""}
							</p>
							<h2
								id="daily-quest-title"
								className="mt-1 text-sm font-semibold text-foreground"
							>
								{data.dailyQuest.mission.title.replace(/^Daily Quest:\s*/i, "")}
							</h2>
						</div>
						{data.dailyQuest.completedToday ? (
							<span className="inline-flex shrink-0 items-center gap-1 border border-success/35 bg-success/5 px-2 py-0.5 font-mono text-[11px] text-success">
								<CalendarCheckIcon className="size-3" aria-hidden="true" />
								Done
							</span>
						) : null}
					</div>
					<p className="text-xs text-muted-foreground">
						{data.dailyQuest.mission.skillName} · ~
						{data.dailyQuest.mission.estimatedMinutes} min · No missed-day
						backlog
					</p>
					<div className="flex flex-wrap items-center gap-2">
						<Button asChild variant="outline" size="sm">
							<AppLink
								href={LEARNER_ROUTES.careerQuestMission(
									data.dailyQuest.mission.id,
								)}
							>
								{data.dailyQuest.completedToday
									? "Review Today's Quest"
									: "Start Daily Quest"}
							</AppLink>
						</Button>
						{data.dailyQuest.completedToday &&
						data.dailyQuest.shareSummaryText ? (
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={copyDailyShare}
								className="gap-1 text-xs"
							>
								<CopyIcon className="size-3" aria-hidden="true" />
								Share Summary
							</Button>
						) : null}
					</div>
				</section>

				{/* Targeted Review shortcut */}
				<section
					aria-labelledby="review-shortcut-title"
					className="flex flex-col justify-between gap-3 border-t pt-5 lg:col-span-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6"
				>
					<div>
						<p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
							Spaced repetition
						</p>
						<h2
							id="review-shortcut-title"
							className="mt-1 text-sm font-semibold text-foreground"
						>
							Targeted Review Queue
						</h2>
					</div>
					<p className="text-xs text-muted-foreground">
						{data.summary.dueReviewsCount > 0
							? `${data.summary.dueReviewsCount} concept${data.summary.dueReviewsCount === 1 ? "" : "s"} due for focused reinforcement today.`
							: "No overdue reviews today. You can still practice upcoming concepts early."}
					</p>
					<Button asChild variant="outline" size="sm" className="w-fit">
						<AppLink href={LEARNER_ROUTES.careerQuestReview}>
							Open Review Queue
						</AppLink>
					</Button>
				</section>
			</div>

			{/* Expandable Skill & Chapter Learning Hierarchy */}
			<section
				aria-labelledby="pathway-heading"
				className="flex flex-col gap-4"
			>
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<div>
						<h2
							id="pathway-heading"
							className="text-lg font-semibold text-foreground"
						>
							Skill &amp; Chapter Pathway
						</h2>
						<p className="text-sm text-muted-foreground">
							Open any available chapter directly. Only explicit prerequisite
							chapters remain locked until their foundational checkpoint is
							passed.
						</p>
					</div>
				</div>

				<div className="divide-y border-y">
					{data.skills.map((row) => {
						const expanded = isSkillExpanded(
							row.skill.id,
							row.isCurrentFocus || row.skill.order <= 2,
						);
						return (
							<Collapsible
								key={row.skill.id}
								open={expanded}
								onOpenChange={(next) =>
									setOpenSkills((prev) => ({ ...prev, [row.skill.id]: next }))
								}
							>
								<div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
									<CollapsibleTrigger className="group flex min-w-0 flex-1 items-start gap-3 text-left outline-none focus-visible:ring-1 focus-visible:ring-ring">
										<ChevronDownIcon
											className={cn(
												"mt-1 size-4 shrink-0 text-muted-foreground transition-transform",
												expanded ? "rotate-0" : "-rotate-90",
											)}
											aria-hidden="true"
										/>
										<div className="min-w-0 flex-1">
											<div className="flex flex-wrap items-center gap-2">
												<span className="text-base font-semibold text-foreground">
													{row.skill.name}
												</span>
												{row.isCurrentFocus ? (
													<Badge className="h-5 px-2 font-mono text-[10px] uppercase">
														Current focus
													</Badge>
												) : null}
												<ProficiencyBadge level={row.proficiencyStatus} />
											</div>
											<p className="mt-1 text-xs text-muted-foreground">
												{row.completedMissions}/{row.totalMissions} missions
												completed
												{row.requiredCheckpointsTotal > 0
													? ` · ${row.requiredCheckpointsPassed}/${row.requiredCheckpointsTotal} required checkpoint${row.requiredCheckpointsTotal === 1 ? "" : "s"} passed`
													: ""}
											</p>
										</div>
									</CollapsibleTrigger>

									<div className="flex shrink-0 items-center gap-3 pl-7 sm:pl-0">
										<AppLink
											href={LEARNER_ROUTES.careerQuestSkill(row.skill.id)}
											className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
										>
											Skill view
											<ChevronRightIcon
												className="size-3.5"
												aria-hidden="true"
											/>
										</AppLink>
									</div>
								</div>

								<CollapsibleContent className="pb-4 pl-7">
									<ul className="divide-y border-y bg-surface/60">
										{row.chapters.map((ch) => (
											<li
												key={ch.chapter.id}
												className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
											>
												<div className="min-w-0 flex-1">
													<div className="flex flex-wrap items-center gap-2">
														{ch.isLocked ? (
															<LockIcon
																className="size-3.5 shrink-0 text-muted-foreground"
																aria-label="Locked"
															/>
														) : ch.checkpoint?.passed ||
															(ch.completedMissions === ch.totalMissions &&
																ch.totalMissions > 0) ? (
															<CheckCircle2Icon
																className="size-3.5 shrink-0 text-success"
																aria-label="Completed"
															/>
														) : (
															<ClockIcon
																className="size-3.5 shrink-0 text-primary"
																aria-label="Available"
															/>
														)}
														<AppLink
															href={LEARNER_ROUTES.careerQuestChapter(
																ch.chapter.id,
															)}
															className="text-sm font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
														>
															{ch.chapter.title}
														</AppLink>
														{ch.hasInProgress ? (
															<span className="border border-primary/40 bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-primary">
																In progress
															</span>
														) : null}
														{ch.chapter.isCheckpointRequired ? (
															<span
																className={cn(
																	"inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[10px]",
																	ch.checkpoint?.passed
																		? "border-success/35 bg-success/5 text-success"
																		: "border-border text-muted-foreground",
																)}
															>
																<FlagIcon
																	className="size-2.5"
																	aria-hidden="true"
																/>
																{ch.checkpoint?.passed
																	? "Checkpoint passed"
																	: "Checkpoint required"}
															</span>
														) : null}
													</div>
													<p className="mt-1 text-xs text-muted-foreground">
														{ch.isLocked && ch.lockReason
															? ch.lockReason
															: `${ch.completedMissions}/${ch.totalMissions} missions completed · ${ch.chapter.concepts.map((c) => c.name).join(" · ")}`}
													</p>
												</div>

												<div className="flex shrink-0 items-center gap-2">
													<Button asChild variant="outline" size="sm">
														<AppLink
															href={LEARNER_ROUTES.careerQuestChapter(
																ch.chapter.id,
															)}
														>
															{ch.isLocked
																? "View Requirement"
																: ch.hasInProgress
																	? "Resume Chapter"
																	: "Open Chapter"}
														</AppLink>
													</Button>
												</div>
											</li>
										))}
									</ul>
								</CollapsibleContent>
							</Collapsible>
						);
					})}
				</div>
			</section>
		</div>
	);
}

"use client";

import {
	ArrowRightIcon,
	CheckIcon,
	ChevronDownIcon,
	ChevronUpIcon,
	FlagIcon,
	LockIcon,
	PlayIcon,
	RotateCcwIcon,
} from "lucide-react";
import { useState } from "react";
import type { SkillDetailResponse } from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

interface SkillPathwayChapterListProps {
	chapters: SkillDetailResponse["chapters"];
	isPassExpired: boolean;
	initialExpandedChapterId?: string | null;
}

function getDefaultExpandedChapterId(
	chapters: SkillDetailResponse["chapters"],
	initialExpandedChapterId?: string | null,
): string | null {
	if (
		initialExpandedChapterId &&
		chapters.some((c) => c.chapter.id === initialExpandedChapterId)
	) {
		return initialExpandedChapterId;
	}
	const inProgress = chapters.find((c) => c.hasInProgress);
	if (inProgress) return inProgress.chapter.id;
	const firstIncomplete = chapters.find(
		(c) =>
			!c.isLocked &&
			(c.completedMissions < c.totalMissions ||
				(c.checkpoint && !c.checkpoint.passed)),
	);
	if (firstIncomplete) return firstIncomplete.chapter.id;
	return chapters[0]?.chapter.id ?? null;
}

export default function SkillPathwayChapterList({
	chapters,
	isPassExpired,
	initialExpandedChapterId,
}: SkillPathwayChapterListProps) {
	const [expandedId, setExpandedId] = useState<string | null>(() =>
		getDefaultExpandedChapterId(chapters, initialExpandedChapterId),
	);

	return (
		<section
			aria-labelledby="chapters-heading"
			className="flex flex-col gap-3.5"
		>
			<h2
				id="chapters-heading"
				className="text-xl font-bold tracking-tight text-foreground"
			>
				Chapters
			</h2>

			<div className="flex flex-col gap-3">
				{chapters.map((ch, idx) => {
					const chapterNumber = String(idx + 1).padStart(2, "0");
					const isExpanded = expandedId === ch.chapter.id;
					const allMissionsComplete =
						ch.totalMissions > 0 && ch.completedMissions >= ch.totalMissions;
					const isChapterDone =
						allMissionsComplete && (!ch.checkpoint || ch.checkpoint.passed);

					const checkpointLockedByMissions =
						Boolean(ch.checkpoint) &&
						!ch.isLocked &&
						!allMissionsComplete &&
						!ch.checkpoint?.passed &&
						!ch.checkpoint?.latestAttempt;

					const timelineCount = ch.missions.length + (ch.checkpoint ? 1 : 0);

					return (
						<div
							key={ch.chapter.id}
							className={cn(
								"border bg-card transition-colors",
								isExpanded ? "border-primary" : "border-border",
							)}
						>
							<button
								type="button"
								aria-expanded={isExpanded}
								aria-controls={`chapter-panel-${ch.chapter.id}`}
								onClick={() =>
									setExpandedId((prev) =>
										prev === ch.chapter.id ? null : ch.chapter.id,
									)
								}
								className={cn(
									"flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface/70",
									isExpanded && "border-b border-border bg-surface/60",
								)}
							>
								<div className="flex min-w-0 items-center gap-3.5">
									{isChapterDone ? (
										<span
											aria-hidden="true"
											className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground"
										>
											<CheckIcon className="size-3 stroke-[2.75]" />
										</span>
									) : ch.isLocked ? (
										<LockIcon
											className="size-4 shrink-0 text-muted-foreground"
											aria-hidden="true"
										/>
									) : !isExpanded ? (
										<span
											aria-hidden="true"
											className="size-5 shrink-0 rounded-full border border-input bg-background"
										/>
									) : null}

									<span
										className={cn(
											"font-mono text-sm font-semibold tabular-nums",
											isExpanded ? "text-primary" : "text-muted-foreground",
										)}
									>
										{chapterNumber}
									</span>
									<span
										className={cn(
											"truncate text-[15px] font-semibold",
											isExpanded ? "text-primary" : "text-foreground",
										)}
									>
										{ch.chapter.title}
									</span>
								</div>

								<div className="flex shrink-0 items-center gap-3">
									<span className="font-mono text-xs text-muted-foreground tabular-nums">
										{ch.completedMissions}/{ch.totalMissions}
									</span>
									{isExpanded ? (
										<ChevronUpIcon
											className="size-4 text-primary"
											aria-hidden="true"
										/>
									) : (
										<ChevronDownIcon
											className="size-4 text-muted-foreground"
											aria-hidden="true"
										/>
									)}
								</div>
							</button>

							{isExpanded ? (
								<div id={`chapter-panel-${ch.chapter.id}`} className="py-1.5">
									{ch.isLocked && ch.lockReason ? (
										<div
											role="status"
											className="mx-5 my-3 flex items-start gap-2.5 border border-border bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground"
										>
											<LockIcon
												className="mt-0.5 size-3.5 shrink-0 text-primary"
												aria-hidden="true"
											/>
											<p>{ch.lockReason}</p>
										</div>
									) : null}

									<ol className="flex flex-col">
										{ch.missions.map(
											({ mission, progress, remainingMinutes }, mIdx) => {
												const isCompleted = progress.status === "completed";
												const isInProgress = progress.status === "in_progress";
												const isReviewRec =
													progress.status === "review_recommended";
												const isLocked = progress.status === "locked";
												const isLast = mIdx === timelineCount - 1;

												return (
													<li
														key={mission.id}
														className={cn(
															"relative flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between",
															isInProgress && "bg-surface-strong/70",
															!isLast &&
																"after:pointer-events-none after:absolute after:right-5 after:bottom-0 after:left-12 after:h-px after:bg-border/70",
														)}
													>
														{/* Vertical timeline connector */}
														{!isLast ? (
															<span
																aria-hidden="true"
																className="pointer-events-none absolute top-9 bottom-0 left-[1.8125rem] w-px bg-border"
															/>
														) : null}
														{mIdx > 0 ? (
															<span
																aria-hidden="true"
																className="pointer-events-none absolute top-0 left-[1.8125rem] h-4 w-px bg-border"
															/>
														) : null}

														<div className="flex min-w-0 items-center gap-3.5">
															{/* Status indicator node */}
															{isCompleted ? (
																<span
																	aria-hidden="true"
																	className="relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground"
																>
																	<CheckIcon className="size-3 stroke-[2.75]" />
																</span>
															) : isInProgress ? (
																<span
																	aria-hidden="true"
																	className="relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
																>
																	<PlayIcon className="size-2.5 fill-current" />
																</span>
															) : isReviewRec ? (
																<span
																	aria-hidden="true"
																	className="relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full border border-warning bg-background text-warning"
																>
																	<RotateCcwIcon className="size-2.5" />
																</span>
															) : (
																<span
																	aria-hidden="true"
																	className="relative z-10 size-5 shrink-0 rounded-full border border-input bg-background"
																/>
															)}

															<div className="min-w-0">
																<p
																	className={cn(
																		"truncate text-sm",
																		isInProgress
																			? "font-semibold text-foreground"
																			: isLocked
																				? "text-muted-foreground"
																				: "font-medium text-foreground",
																	)}
																>
																	{mission.title}
																</p>
																{isInProgress ? (
																	<p className="mt-0.5 text-xs text-muted-foreground">
																		In progress · {remainingMinutes} min left
																	</p>
																) : isReviewRec ? (
																	<p className="mt-0.5 text-xs text-warning">
																		{progress.assistedOnlyCompleted
																			? "Assisted only · Retry independently for Mastery"
																			: "Review recommended"}
																	</p>
																) : !isCompleted ? (
																	<p className="mt-0.5 text-xs text-muted-foreground">
																		{mission.estimatedMinutes} min
																	</p>
																) : null}
															</div>
														</div>

														<div className="flex shrink-0 items-center pl-8 sm:pl-0">
															{isLocked ? (
																<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
																	<LockIcon
																		className="size-3"
																		aria-hidden="true"
																	/>
																	Locked
																</span>
															) : isInProgress ? (
																<Button asChild size="lg" className="h-9 px-4">
																	<AppLink
																		href={LEARNER_ROUTES.careerQuestMission(
																			mission.id,
																		)}
																	>
																		{isPassExpired ? "Inspect" : "Resume"}
																		<ArrowRightIcon
																			data-icon="inline-end"
																			aria-hidden="true"
																		/>
																	</AppLink>
																</Button>
															) : isCompleted ? (
																<AppLink
																	href={`${LEARNER_ROUTES.careerQuestMission(mission.id)}?mode=review`}
																	className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
																>
																	Review
																</AppLink>
															) : isReviewRec ? (
																<Button
																	asChild
																	variant="outline"
																	size="sm"
																	className="border-primary/50 text-primary hover:bg-secondary"
																>
																	<AppLink
																		href={LEARNER_ROUTES.careerQuestMission(
																			mission.id,
																		)}
																	>
																		{isPassExpired ? "Inspect" : "Retry"}
																		<ArrowRightIcon
																			data-icon="inline-end"
																			aria-hidden="true"
																		/>
																	</AppLink>
																</Button>
															) : (
																<AppLink
																	href={LEARNER_ROUTES.careerQuestMission(
																		mission.id,
																	)}
																	className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
																>
																	<span>
																		{isPassExpired ? "Inspect" : "Start"}
																	</span>
																	<ArrowRightIcon
																		className="size-3.5"
																		aria-hidden="true"
																	/>
																</AppLink>
															)}
														</div>
													</li>
												);
											},
										)}

										{/* Chapter Checkpoint Row */}
										{ch.checkpoint ? (
											<li className="relative flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
												{ch.missions.length > 0 ? (
													<span
														aria-hidden="true"
														className="pointer-events-none absolute top-0 left-[1.8125rem] h-4 w-px bg-border"
													/>
												) : null}

												<div className="flex min-w-0 items-center gap-3.5">
													{ch.checkpoint.passed ? (
														<span
															aria-hidden="true"
															className="relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground"
														>
															<CheckIcon className="size-3 stroke-[2.75]" />
														</span>
													) : (
														<span
															aria-hidden="true"
															className="relative z-10 flex size-5 shrink-0 items-center justify-center bg-card text-primary"
														>
															<FlagIcon className="size-4" />
														</span>
													)}

													<div className="min-w-0">
														<p className="text-sm font-medium text-foreground">
															Chapter checkpoint
														</p>
														{ch.isLocked ? (
															<p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
																<LockIcon
																	className="size-3 shrink-0"
																	aria-hidden="true"
																/>
																<span>
																	{ch.lockReason ??
																		"Chapter prerequisite locked"}
																</span>
															</p>
														) : checkpointLockedByMissions ? (
															<p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
																<LockIcon
																	className="size-3 shrink-0"
																	aria-hidden="true"
																/>
																<span>
																	Complete all {ch.totalMissions} missions
																</span>
															</p>
														) : ch.checkpoint.passed ? (
															<p className="mt-0.5 text-xs text-success">
																Passed independently
																{ch.checkpoint.bestIndependentScore !== null
																	? ` · ${ch.checkpoint.bestIndependentScore}%`
																	: ""}
															</p>
														) : (
															<p className="mt-0.5 text-xs text-muted-foreground">
																Independent assessment ·{" "}
																{ch.checkpoint.mission.estimatedMinutes} min ·{" "}
																{ch.checkpoint.attemptsUsedThisWeek}/
																{ch.checkpoint.maxAttemptsPerWeek} weekly
																attempts
															</p>
														)}
													</div>
												</div>

												<div className="flex shrink-0 items-center pl-8 sm:pl-0">
													{ch.isLocked || checkpointLockedByMissions ? null : ch
															.checkpoint.passed ? (
														<AppLink
															href={`${LEARNER_ROUTES.careerQuestMission(ch.checkpoint.mission.id)}?mode=review`}
															className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
														>
															Review
														</AppLink>
													) : (
														<Button
															asChild
															size="lg"
															variant={
																ch.checkpoint.latestAttempt
																	? "outline"
																	: "default"
															}
															disabled={
																!isPassExpired && !ch.checkpoint.canAttemptNow
															}
															className="h-9 px-4"
														>
															<AppLink
																href={LEARNER_ROUTES.careerQuestMission(
																	ch.checkpoint.mission.id,
																)}
															>
																{isPassExpired
																	? "Inspect"
																	: ch.checkpoint.latestAttempt?.status ===
																			"in_progress"
																		? "Resume checkpoint"
																		: ch.checkpoint.latestAttempt
																			? "Retry checkpoint"
																			: "Start checkpoint"}
																<ArrowRightIcon
																	data-icon="inline-end"
																	aria-hidden="true"
																/>
															</AppLink>
														</Button>
													)}
												</div>
											</li>
										) : null}
									</ol>
								</div>
							) : null}
						</div>
					);
				})}
			</div>
		</section>
	);
}

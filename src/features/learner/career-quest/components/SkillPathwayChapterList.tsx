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
	SparklesIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type {
	GenerateMissionInput,
	SkillPathwayChapterView,
} from "@/api/contracts/learner/career-quest";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import MissionGenerationBanner from "@/features/learner/career-quest/components/MissionGenerationBanner";
import { useGenerateMission } from "@/features/learner/career-quest/hooks/use-career-quest";
import { cn } from "@/lib/utils";

interface SkillPathwayChapterListProps {
	enrollmentId: string;
	skillNodeId: string;
	chapters: SkillPathwayChapterView[];
	isPassExpired: boolean;
	initialExpandedChapterId?: string | null;
	onMissionGenerated?: () => void;
}

function getDefaultExpandedChapterId(
	chapters: SkillPathwayChapterView[],
	initialExpandedChapterId?: string | null,
): string | null {
	if (
		initialExpandedChapterId &&
		chapters.some((c) => c.chapterNodeId === initialExpandedChapterId)
	) {
		return initialExpandedChapterId;
	}
	const inProgress = chapters.find(
		(c) =>
			c.missions.some((m) => m.status === "in_progress") ||
			c.checkpoint?.status === "in_progress",
	);
	if (inProgress) return inProgress.chapterNodeId;
	const firstIncomplete = chapters.find(
		(c) =>
			!c.isLocked &&
			(c.completedMissions < c.totalMissions ||
				(c.isCheckpointRequired && !c.checkpointPassed)),
	);
	if (firstIncomplete) return firstIncomplete.chapterNodeId;
	return chapters[0]?.chapterNodeId ?? null;
}

export default function SkillPathwayChapterList({
	enrollmentId,
	skillNodeId,
	chapters,
	isPassExpired,
	initialExpandedChapterId,
	onMissionGenerated,
}: SkillPathwayChapterListProps) {
	const [expandedId, setExpandedId] = useState<string | null>(() =>
		getDefaultExpandedChapterId(chapters, initialExpandedChapterId),
	);
	const generateMission = useGenerateMission();
	const [activeGeneration, setActiveGeneration] = useState<{
		generationId: string;
		chapterNodeId: string;
		label: string;
		input: GenerateMissionInput;
	} | null>(null);

	const triggerGeneration = (
		chapterNodeId: string,
		label: string,
		input: Omit<GenerateMissionInput, "idempotencyKey" | "async">,
	) => {
		const fullInput: GenerateMissionInput = {
			...input,
			async: true,
			idempotencyKey: `gen_${chapterNodeId}_${input.missionType ?? "standard"}_${Date.now().toString(36)}`,
		};
		generateMission.mutate(
			{ enrollmentId, input: fullInput },
			{
				onSuccess: (res) => {
					setActiveGeneration({
						generationId: res.generation.id,
						chapterNodeId,
						label,
						input: fullInput,
					});
					if (res.generation.status === "completed") {
						onMissionGenerated?.();
					}
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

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

			{chapters.length === 0 ? (
				<div className="border border-border bg-card px-5 py-8 text-sm text-muted-foreground">
					No chapters are published for this skill yet.
				</div>
			) : (
				<div className="flex flex-col gap-3">
					{chapters.map((ch, idx) => {
						const chapterNumber = String(ch.sortOrder || idx + 1).padStart(
							2,
							"0",
						);
						const isExpanded = expandedId === ch.chapterNodeId;
						const allMissionsComplete =
							ch.totalMissions > 0 && ch.completedMissions >= ch.totalMissions;
						const isChapterDone =
							allMissionsComplete &&
							(!ch.isCheckpointRequired || ch.checkpointPassed);

						const hasCheckpointRow =
							Boolean(ch.checkpoint) || ch.isCheckpointRequired;
						const timelineCount =
							ch.missions.length + (hasCheckpointRow ? 1 : 0);

						const chapterGeneration =
							activeGeneration?.chapterNodeId === ch.chapterNodeId
								? activeGeneration
								: null;

						return (
							<div
								key={ch.chapterNodeId}
								className={cn(
									"border bg-card transition-colors",
									isExpanded ? "border-primary" : "border-border",
								)}
							>
								<button
									type="button"
									aria-expanded={isExpanded}
									aria-controls={`chapter-panel-${ch.chapterNodeId}`}
									onClick={() =>
										setExpandedId((prev) =>
											prev === ch.chapterNodeId ? null : ch.chapterNodeId,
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
											{ch.name}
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
									<div
										id={`chapter-panel-${ch.chapterNodeId}`}
										className="py-1.5"
									>
										{ch.isLocked && ch.lockedReason ? (
											<div
												role="status"
												className="mx-5 my-3 flex items-start gap-2.5 border border-border bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground"
											>
												<LockIcon
													className="mt-0.5 size-3.5 shrink-0 text-primary"
													aria-hidden="true"
												/>
												<p>{ch.lockedReason}</p>
											</div>
										) : null}

										{chapterGeneration ? (
											<div className="mx-5 my-3">
												<MissionGenerationBanner
													enrollmentId={enrollmentId}
													generationId={chapterGeneration.generationId}
													title={chapterGeneration.label}
													onCompleted={() => onMissionGenerated?.()}
													onRetry={() =>
														triggerGeneration(
															ch.chapterNodeId,
															chapterGeneration.label,
															{
																skillNodeId,
																chapterNodeId: ch.chapterNodeId,
																conceptNodeId:
																	chapterGeneration.input.conceptNodeId,
																missionType:
																	chapterGeneration.input.missionType,
															},
														)
													}
													onDismiss={() => setActiveGeneration(null)}
													isRetrying={generateMission.isPending}
												/>
											</div>
										) : null}

										{ch.missions.length === 0 ? (
											<div className="mx-5 my-3 flex flex-col gap-3 border border-dashed border-border bg-surface/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
												<div>
													<p className="text-sm font-medium text-foreground">
														No practice missions generated for this chapter yet
													</p>
													<p className="mt-0.5 text-xs text-muted-foreground">
														{ch.conceptCount > 0
															? `Covers ${ch.conceptCount} concept${ch.conceptCount === 1 ? "" : "s"} from your Role Knowledge Pack.`
															: "Generate an RKP-grounded mission to start practicing this chapter."}
													</p>
												</div>
												{!ch.isLocked && !isPassExpired ? (
													<Button
														type="button"
														size="sm"
														disabled={generateMission.isPending}
														onClick={() =>
															triggerGeneration(
																ch.chapterNodeId,
																`Generating mission for ${ch.name}`,
																{
																	skillNodeId,
																	chapterNodeId: ch.chapterNodeId,
																	conceptNodeId: ch.concepts[0]?.conceptNodeId,
																	missionType: "standard",
																},
															)
														}
														className="w-fit shrink-0"
													>
														<SparklesIcon
															data-icon="inline-start"
															aria-hidden="true"
														/>
														Generate mission
													</Button>
												) : null}
											</div>
										) : null}

										<ol className="flex flex-col">
											{ch.missions.map((mission, mIdx) => {
												const isPassed = mission.status === "passed";
												const isCompletedAttempt =
													mission.status === "completed";
												const isInProgress = mission.status === "in_progress";
												const isFailed = mission.status === "failed";
												const isLocked = mission.status === "locked";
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
															{isPassed ? (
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
															) : isCompletedAttempt || isFailed ? (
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
																		In progress · {mission.estimatedMinutes} min
																	</p>
																) : isCompletedAttempt || isFailed ? (
																	<p className="mt-0.5 text-xs text-warning">
																		{mission.latestScore !== null
																			? `Latest ${Math.round(mission.latestScore)}% · Retry independently for Mastery`
																			: "Retry recommended"}
																	</p>
																) : isPassed ? (
																	<p className="mt-0.5 text-xs text-muted-foreground">
																		{mission.bestScore !== null
																			? `Best score ${Math.round(mission.bestScore)}%`
																			: "Completed"}
																	</p>
																) : (
																	<p className="mt-0.5 text-xs text-muted-foreground">
																		{mission.estimatedMinutes} min ·{" "}
																		{mission.challengeCount} challenge
																		{mission.challengeCount === 1 ? "" : "s"}
																	</p>
																)}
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
															) : isPassed ? (
																<AppLink
																	href={`${LEARNER_ROUTES.careerQuestMission(mission.id)}?mode=review`}
																	className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
																>
																	Review
																</AppLink>
															) : isCompletedAttempt || isFailed ? (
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
											})}

											{/* Chapter Checkpoint Row */}
											{hasCheckpointRow ? (
												<li className="relative flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
													{ch.missions.length > 0 ? (
														<span
															aria-hidden="true"
															className="pointer-events-none absolute top-0 left-[1.8125rem] h-4 w-px bg-border"
														/>
													) : null}

													<div className="flex min-w-0 items-center gap-3.5">
														{ch.checkpointPassed ||
														ch.checkpoint?.status === "passed" ? (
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
																{ch.checkpoint?.title ?? "Chapter checkpoint"}
															</p>
															{ch.isLocked ? (
																<p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
																	<LockIcon
																		className="size-3 shrink-0"
																		aria-hidden="true"
																	/>
																	<span>
																		{ch.lockedReason ??
																			"Chapter prerequisite locked"}
																	</span>
																</p>
															) : ch.checkpoint?.status === "locked" ? (
																<p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
																	<LockIcon
																		className="size-3 shrink-0"
																		aria-hidden="true"
																	/>
																	<span>
																		{ch.checkpoint.lockedReason ??
																			"Complete at least one mission in this chapter first."}
																	</span>
																</p>
															) : ch.checkpointPassed ||
																ch.checkpoint?.status === "passed" ? (
																<p className="mt-0.5 text-xs text-success">
																	Passed independently
																	{ch.checkpoint?.bestScore !== null &&
																	ch.checkpoint?.bestScore !== undefined
																		? ` · ${Math.round(ch.checkpoint.bestScore)}%`
																		: ""}
																</p>
															) : ch.checkpoint ? (
																<p className="mt-0.5 text-xs text-muted-foreground">
																	Independent assessment ·{" "}
																	{ch.checkpoint.estimatedMinutes} min ·{" "}
																	{ch.checkpoint.passThreshold}% pass
																</p>
															) : (
																<p className="mt-0.5 text-xs text-muted-foreground">
																	Required independent assessment · not
																	generated yet
																</p>
															)}
														</div>
													</div>

													<div className="flex shrink-0 items-center pl-8 sm:pl-0">
														{ch.isLocked ||
														ch.checkpoint?.status ===
															"locked" ? null : ch.checkpoint &&
															(ch.checkpointPassed ||
																ch.checkpoint.status === "passed") ? (
															<AppLink
																href={`${LEARNER_ROUTES.careerQuestMission(ch.checkpoint.id)}?mode=review`}
																className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
															>
																Review
															</AppLink>
														) : ch.checkpoint ? (
															<Button
																asChild
																size="lg"
																variant={
																	ch.checkpoint.attemptsCount > 0
																		? "outline"
																		: "default"
																}
																className="h-9 px-4"
															>
																<AppLink
																	href={LEARNER_ROUTES.careerQuestMission(
																		ch.checkpoint.id,
																	)}
																>
																	{isPassExpired
																		? "Inspect"
																		: ch.checkpoint.status === "in_progress"
																			? "Resume checkpoint"
																			: ch.checkpoint.attemptsCount > 0
																				? "Retry checkpoint"
																				: "Start checkpoint"}
																	<ArrowRightIcon
																		data-icon="inline-end"
																		aria-hidden="true"
																	/>
																</AppLink>
															</Button>
														) : !isPassExpired ? (
															<Button
																type="button"
																variant="outline"
																size="sm"
																disabled={generateMission.isPending}
																onClick={() =>
																	triggerGeneration(
																		ch.chapterNodeId,
																		`Generating checkpoint for ${ch.name}`,
																		{
																			skillNodeId,
																			chapterNodeId: ch.chapterNodeId,
																			missionType: "chapter_checkpoint",
																		},
																	)
																}
															>
																<SparklesIcon
																	data-icon="inline-start"
																	aria-hidden="true"
																/>
																Generate checkpoint
															</Button>
														) : null}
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
			)}
		</section>
	);
}

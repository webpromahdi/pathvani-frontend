"use client";

import {
	ArrowRightIcon,
	AwardIcon,
	BookOpenIcon,
	CalendarCheck2Icon,
	CheckIcon,
	Code2Icon,
	CompassIcon,
	DatabaseIcon,
	InfoIcon,
	MessagesSquareIcon,
	ShieldIcon,
	UserRoundCheckIcon,
	UsersIcon,
	ZapIcon,
} from "lucide-react";
import { useState } from "react";
import type {
	PlannedTaskItem,
	SprintInterviewEligibilitySummary,
} from "@/api/contracts/learner/sprint";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	getActivityActionLabel,
	getTaskTypeLabel,
} from "@/features/learner/sprint/lib/sprint-labels";
import { resolveRecommendedActivityId } from "@/features/learner/sprint/lib/sprint-schedule";
import { cn } from "@/lib/utils";

interface SprintActivityListProps {
	tasks: PlannedTaskItem[];
	isReadOnly: boolean;
	interviewEligibility: SprintInterviewEligibilitySummary;
	recommendedNextActivityId?: string | null;
}

function getActivityIcon(task: PlannedTaskItem) {
	switch (task.taskType) {
		case "daily_quest":
			return ZapIcon;
		case "targeted_review":
			return ShieldIcon;
		case "chapter_checkpoint":
			return AwardIcon;
		case "independent_challenge":
			return Code2Icon;
		case "peer_interview":
			return MessagesSquareIcon;
		case "peer_interviewer":
			return UsersIcon;
		case "mentor_interview":
			return UserRoundCheckIcon;
		case "diagnostic_review":
			return CompassIcon;
		case "quest_mission": {
			const lower = `${task.title} ${task.skillName}`.toLowerCase();
			if (
				lower.includes("sql") ||
				lower.includes("database") ||
				lower.includes("transaction") ||
				lower.includes("data")
			) {
				return DatabaseIcon;
			}
			return BookOpenIcon;
		}
	}
}

function isSafeInternalPath(path: string | null | undefined): path is string {
	if (!path) return false;
	return path.startsWith("/") && !path.startsWith("//");
}

function getActivityHref(task: PlannedTaskItem): string | null {
	if (!task.availableInCurrentPhase) return null;
	if (isSafeInternalPath(task.destinationRef)) {
		return task.destinationRef;
	}
	if (task.taskType === "diagnostic_review") {
		return LEARNER_ROUTES.reportSection("skill-map");
	}
	if (task.referenceId) {
		const params = new URLSearchParams({ sprintTaskId: task.id });
		if (task.completed) {
			params.set("mode", "review");
		}
		return `${LEARNER_ROUTES.careerQuestMission(task.referenceId)}?${params.toString()}`;
	}
	if (task.taskType === "targeted_review") {
		return LEARNER_ROUTES.careerQuestReview;
	}
	return LEARNER_ROUTES.careerQuest;
}

function getContextualStatusNote(task: PlannedTaskItem): string | null {
	if (task.completed) return null;
	if (task.appointment?.confirmed) {
		return `Confirmed · ${task.appointment.scheduledTimeLabel}`;
	}
	if (task.status === "unmatched") {
		return "Not yet scheduled";
	}
	if (task.status === "conditional") {
		return "Unlocked after practice";
	}
	if (task.status === "missed") {
		return "Unfinished";
	}
	return null;
}

/**
 * Displays a day's scheduled preparation activities matching 03-My-Weekly-Sprint.png.
 * - No manual completion checkboxes.
 * - Clicking Start / Resume navigates to the owning module and never auto-completes.
 * - Highlights one next recommended activity and keeps completed rows quiet.
 */
export default function SprintActivityList({
	tasks,
	isReadOnly,
	interviewEligibility,
	recommendedNextActivityId,
}: SprintActivityListProps) {
	const [inspectTask, setInspectTask] = useState<PlannedTaskItem | null>(null);
	const serverRecommendedInDay =
		recommendedNextActivityId &&
		tasks.some((t) => t.id === recommendedNextActivityId && !t.completed)
			? recommendedNextActivityId
			: null;
	const recommendedId = isReadOnly
		? null
		: (serverRecommendedInDay ?? resolveRecommendedActivityId(tasks));

	return (
		<>
			<ul className="divide-y divide-border border border-border bg-card">
				{tasks.map((task) => {
					const Icon = getActivityIcon(task);
					const typeLabel = getTaskTypeLabel(task.taskType);
					const actionLabel = getActivityActionLabel(task);
					const href = getActivityHref(task);
					const isRecommended = !task.completed && task.id === recommendedId;
					const statusNote = getContextualStatusNote(task);

					return (
						<li
							key={task.id}
							className={cn(
								"flex flex-col gap-3.5 px-4 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5",
								isRecommended && "bg-secondary/65 dark:bg-surface-strong/70",
							)}
						>
							<div className="flex min-w-0 items-start gap-3.5 sm:items-center">
								<span
									aria-hidden="true"
									className={cn(
										"mt-0.5 flex size-9 shrink-0 items-center justify-center sm:mt-0",
										task.completed
											? "text-primary/70"
											: isRecommended
												? "text-primary"
												: "text-primary/85",
									)}
								>
									<Icon className="size-5 stroke-[1.75]" />
								</span>

								<div className="min-w-0 flex-1">
									<p
										className={cn(
											"text-[15px] font-bold tracking-tight sm:text-base",
											task.completed ? "text-foreground/85" : "text-foreground",
										)}
									>
										{task.title}
									</p>
									<p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground sm:text-[13px]">
										<span>{typeLabel}</span>
										<span aria-hidden="true">·</span>
										<span className="tabular-nums">
											{task.estimatedMinutes} min
										</span>
										{statusNote ? (
											<>
												<span aria-hidden="true">·</span>
												<span
													className={cn(
														task.appointment?.confirmed
															? "font-medium text-primary"
															: "text-muted-foreground",
													)}
												>
													{statusNote}
												</span>
											</>
										) : null}
									</p>
								</div>
							</div>

							<div className="flex shrink-0 items-center justify-end gap-3 pl-12 sm:pl-0">
								{task.completed ? (
									<div className="flex items-center gap-3">
										<span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
											<CheckIcon
												className="size-4 stroke-[2.5]"
												aria-hidden="true"
											/>
											<span>Done</span>
										</span>
										{!isReadOnly && href ? (
											<AppLink
												href={href}
												className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
											>
												View Results
											</AppLink>
										) : null}
									</div>
								) : isReadOnly ? (
									<span className="font-mono text-xs text-muted-foreground">
										Read-only
									</span>
								) : href ? (
									<Button
										asChild
										variant={isRecommended ? "default" : "outline"}
										size="lg"
										className={cn(
											"h-10 min-w-28 px-4 text-sm font-semibold",
											!isRecommended &&
												"border-primary/40 text-primary hover:bg-secondary",
										)}
									>
										<AppLink href={href}>
											<span>{actionLabel}</span>
											<ArrowRightIcon
												className="size-4"
												data-icon="inline-end"
												aria-hidden="true"
											/>
										</AppLink>
									</Button>
								) : (
									<Button
										type="button"
										variant={isRecommended ? "default" : "outline"}
										size="lg"
										onClick={() => setInspectTask(task)}
										className={cn(
											"h-10 min-w-28 px-4 text-sm font-semibold",
											!isRecommended &&
												"border-primary/40 text-primary hover:bg-secondary",
										)}
									>
										<span>{actionLabel}</span>
										<ArrowRightIcon
											className="size-4"
											data-icon="inline-end"
											aria-hidden="true"
										/>
									</Button>
								)}
							</div>
						</li>
					);
				})}
			</ul>

			<Dialog
				open={Boolean(inspectTask)}
				onOpenChange={(open) => {
					if (!open) setInspectTask(null);
				}}
			>
				<DialogContent className="sm:max-w-md">
					{inspectTask ? (
						<>
							<DialogHeader>
								<DialogTitle className="text-base font-bold">
									{inspectTask.title}
								</DialogTitle>
								<DialogDescription className="text-xs">
									{getTaskTypeLabel(inspectTask.taskType)} ·{" "}
									{inspectTask.estimatedMinutes} min
									{inspectTask.appointment?.confirmed
										? ` · Confirmed for ${inspectTask.appointment.scheduledTimeLabel}`
										: " · Recommended activity (not yet booked)"}
								</DialogDescription>
							</DialogHeader>

							<div className="flex flex-col gap-3 text-sm/relaxed text-muted-foreground">
								<p>
									{inspectTask.availabilityNote ??
										"This activity module launches in an upcoming Pathvani release."}
								</p>

								{inspectTask.prerequisiteNote ? (
									<p className="text-xs text-foreground">
										Prerequisite: {inspectTask.prerequisiteNote}
									</p>
								) : null}

								{inspectTask.taskType === "mentor_interview" ? (
									<div className="flex items-start gap-2.5 border border-border bg-surface p-3 text-xs text-foreground">
										<CalendarCheck2Icon
											className="mt-0.5 size-4 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<p>
											Professional Mock Interviews require an active 3-Month
											Pass, Pre-Mentor Score of at least{" "}
											{interviewEligibility.requiredPreMentorScore}/60, and all{" "}
											{interviewEligibility.requiredCheckpointsTotal} required
											Chapter Checkpoints passed (max 1 per eligible week).
										</p>
									</div>
								) : null}

								<div className="flex items-start gap-2.5 border-l-2 border-primary bg-surface px-3 py-2 text-xs text-foreground">
									<InfoIcon
										className="mt-0.5 size-3.5 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<p>
										Opening a recommended interview slot does not create a
										confirmed booking or mark this activity complete.
									</p>
								</div>
							</div>

							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									size="lg"
									onClick={() => setInspectTask(null)}
								>
									Close
								</Button>
							</DialogFooter>
						</>
					) : null}
				</DialogContent>
			</Dialog>
		</>
	);
}

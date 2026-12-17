"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	CircleIcon,
	ClockIcon,
	LockIcon,
} from "lucide-react";
import { useState } from "react";
import type { PlannedTaskItem } from "@/api/contracts/learner/sprint";
import AppLink from "@/components/shared/AppLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { LEARNER_ROUTES } from "@/config/routes";
import { getTaskTypeLabel } from "@/features/learner/sprint/lib/sprint-labels";
import { cn } from "@/lib/utils";

type SprintTaskListProps = {
	tasks: PlannedTaskItem[];
	isReadOnly: boolean;
};

function getSprintTaskHref(task: PlannedTaskItem): string | null {
	if (!task.availableInCurrentPhase) return null;
	if (task.referenceId) {
		return `${LEARNER_ROUTES.careerQuestMission(task.referenceId)}?sprintTaskId=${encodeURIComponent(task.id)}`;
	}
	if (task.taskType === "targeted_review") {
		return LEARNER_ROUTES.careerQuestReview;
	}
	return LEARNER_ROUTES.careerQuest;
}

function getSprintTaskActionLabel(task: PlannedTaskItem): string {
	switch (task.taskType) {
		case "chapter_checkpoint":
			return "Start Checkpoint";
		case "daily_quest":
			return "Start Daily Quest";
		case "targeted_review":
			return "Start Review";
		default:
			return "Start Mission";
	}
}

/**
 * Clean vertical task list separated by subtle dividers (never card-per-task).
 * Active Career Quest activities launch directly into the shared Quest Mission
 * player; future-phase interview modules show an explicit unavailable state.
 */
export default function SprintTaskList({
	tasks,
	isReadOnly,
}: SprintTaskListProps) {
	const [inspectTask, setInspectTask] = useState<PlannedTaskItem | null>(null);

	return (
		<>
			<ul className="divide-y border-y">
				{tasks.map((task) => {
					const typeLabel = getTaskTypeLabel(task.taskType);
					const taskHref = getSprintTaskHref(task);
					const revisitHref =
						task.availableInCurrentPhase && task.referenceId
							? LEARNER_ROUTES.careerQuestMission(task.referenceId)
							: null;
					return (
						<li
							key={task.id}
							className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
						>
							<div className="flex min-w-0 items-start gap-3">
								{task.completed ? (
									<CheckCircle2Icon
										className="mt-0.5 size-4 shrink-0 text-success"
										aria-label="Completed"
									/>
								) : (
									<CircleIcon
										className="mt-0.5 size-4 shrink-0 text-muted-foreground"
										aria-label="Not started"
									/>
								)}
								<div className="min-w-0 flex-1">
									<div className="flex flex-wrap items-center gap-2">
										<p
											className={cn(
												"text-sm font-medium",
												task.completed
													? "text-muted-foreground line-through"
													: "text-foreground",
											)}
										>
											{task.title}
										</p>
										<Badge
											variant="outline"
											className="h-5 px-1.5 font-mono text-[10px] font-normal text-muted-foreground"
										>
											{typeLabel}
										</Badge>
									</div>
									<p className="mt-1 text-xs text-muted-foreground">
										<span>{task.skillName}</span>
										{task.conceptLabel ? (
											<span> · {task.conceptLabel}</span>
										) : null}
									</p>
								</div>
							</div>

							<div className="flex shrink-0 items-center justify-between gap-4 pl-7 sm:justify-end sm:pl-0">
								<span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
									<ClockIcon className="size-3.5" aria-hidden="true" />
									{task.estimatedMinutes} min
								</span>

								{task.completed ? (
									<div className="flex items-center gap-3">
										<span className="font-mono text-xs font-medium text-success">
											Completed
										</span>
										{!isReadOnly && revisitHref ? (
											<AppLink
												href={revisitHref}
												className="text-xs font-medium text-primary underline-offset-4 hover:underline"
											>
												Review
											</AppLink>
										) : null}
									</div>
								) : isReadOnly ? (
									<span className="font-mono text-xs text-muted-foreground">
										Read-only
									</span>
								) : taskHref ? (
									<Button
										asChild
										variant={
											task.taskType === "chapter_checkpoint"
												? "default"
												: "outline"
										}
										size="sm"
										className="gap-1.5 text-xs"
									>
										<AppLink href={taskHref}>
											{getSprintTaskActionLabel(task)}
											<ArrowRightIcon className="size-3" aria-hidden="true" />
										</AppLink>
									</Button>
								) : (
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => setInspectTask(task)}
										className="gap-1.5 text-xs text-muted-foreground"
									>
										<LockIcon className="size-3" aria-hidden="true" />
										Upcoming module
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
								<DialogTitle className="text-base">
									{inspectTask.title}
								</DialogTitle>
								<DialogDescription className="font-mono text-xs">
									{getTaskTypeLabel(inspectTask.taskType)} ·{" "}
									{inspectTask.skillName} · {inspectTask.estimatedMinutes} min
								</DialogDescription>
							</DialogHeader>
							<div className="flex flex-col gap-3 text-sm/relaxed text-muted-foreground">
								<p>
									{inspectTask.availabilityNote ??
										"This activity opens in an upcoming Pathvani phase."}
								</p>
								<p className="border-l-2 border-primary bg-surface px-3 py-2 text-xs text-foreground">
									Completion, Mastery, XP, and Readiness Score points are never
									awarded for opening an unavailable or unfinished activity.
								</p>
							</div>
							<div className="flex justify-end">
								<Button
									type="button"
									variant="outline"
									size="lg"
									onClick={() => setInspectTask(null)}
								>
									Close
								</Button>
							</div>
						</>
					) : null}
				</DialogContent>
			</Dialog>
		</>
	);
}

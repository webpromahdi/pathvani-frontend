import {
	ArrowRightIcon,
	AwardIcon,
	CalendarClockIcon,
	CheckIcon,
	ClockIcon,
	FlameIcon,
	ListTodoIcon,
	PlayIcon,
	SparklesIcon,
	TargetIcon,
	ZapIcon,
} from "lucide-react";
import type {
	LearnerJourney,
	LearnerProgress,
} from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import DashboardMetricStrip, {
	type DashboardMetricItem,
} from "./DashboardMetricStrip";
import DashboardRightRail from "./DashboardRightRail";
import OverviewGreeting from "./OverviewGreeting";
import PreparationJourneyStepper from "./PreparationJourneyStepper";
import PrimaryActionPanel, {
	onPrimaryButton,
	onPrimaryOutlineButton,
} from "./PrimaryActionPanel";

const kindLabels: Record<
	LearnerProgress["todaysSprint"][number]["kind"],
	string
> = {
	quest_mission: "Quest Mission",
	independent_challenge: "Independent Challenge",
	targeted_review: "Targeted Review",
	daily_quest: "Daily Quest",
	chapter_checkpoint: "Chapter Checkpoint",
	peer_interview: "Peer Mock Interview",
	peer_interviewer: "Interviewer Activity",
	mentor_interview: "Professional Mock Interview",
	diagnostic_review: "Diagnostic Review",
};

function getOverviewTaskHref(
	task: LearnerProgress["todaysSprint"][number],
): string | null {
	if (!task.availableInCurrentPhase) return null;
	if (task.kind === "diagnostic_review") {
		return LEARNER_ROUTES.reportSection("skill-map");
	}
	if (task.referenceId) {
		return `${LEARNER_ROUTES.careerQuestMission(task.referenceId)}?sprintTaskId=${encodeURIComponent(task.id)}`;
	}
	if (task.kind === "targeted_review") {
		return LEARNER_ROUTES.careerQuestReview;
	}
	return LEARNER_ROUTES.careerQuest;
}

/** State D2: active 3-Month Pass learner with a generated Weekly Sprint. */
export default function PaidLearnerOverview({
	journey,
	progress,
}: {
	journey: LearnerJourney;
	progress: LearnerProgress;
}) {
	const nextTask = progress.todaysSprint.find((task) => !task.completed);
	const nextTaskHref = nextTask ? getOverviewTaskHref(nextTask) : null;
	const primaryContinueHref = progress.todayStatusLabel
		? LEARNER_ROUTES.sprint
		: (nextTaskHref ?? LEARNER_ROUTES.careerQuest);
	const completedToday = progress.todaysSprint.filter(
		(task) => task.completed,
	).length;
	const weekly = progress.weeklyMetrics;
	const subscription = journey.subscription;
	const batch = journey.batch;

	const overallPct = weekly
		? Math.round(weekly.taskCompletionRatePercent)
		: progress.todaysSprint.length > 0
			? Math.round((completedToday / progress.todaysSprint.length) * 100)
			: 0;

	const metrics: DashboardMetricItem[] = [
		{
			label: "Weekly Progress",
			value: `${overallPct}%`,
			icon: TargetIcon,
			href: LEARNER_ROUTES.sprint,
			accent: "primary",
		},
		{
			label: "Sprint Week",
			value: `Wk ${progress.sprintWeek}`,
			icon: ZapIcon,
			href: LEARNER_ROUTES.sprint,
			accent: "highlight",
		},
		{
			label: "Earned XP",
			value: `${progress.xp}`,
			icon: SparklesIcon,
			href: LEARNER_ROUTES.achievements,
			accent: "primary",
		},
		{
			label: "Checkpoints",
			value:
				progress.requiredCheckpointsTotal &&
				progress.requiredCheckpointsTotal > 0
					? `${progress.requiredCheckpointsPassed ?? 0}/${progress.requiredCheckpointsTotal}`
					: progress.mockInterviewUnlocked
						? "Unlocked"
						: "In Progress",
			icon: AwardIcon,
			href: LEARNER_ROUTES.careerQuest,
			accent: "success",
		},
	];

	return (
		<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
			{/* Main Left Dashboard Column */}
			<div className="flex min-w-0 flex-col gap-6">
				<OverviewGreeting
					name={journey.learner.fullName}
					description={`Week ${progress.sprintWeek} of your ${journey.careerTrack?.title ?? ""} preparation. Keep building your skills and move closer to your career goal.`}
					meta={
						subscription ? (
							<span className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
								<span className="size-1.5 bg-success" aria-hidden="true" />
								3-Month Pass · {subscription.daysRemaining}d remaining
								{batch ? ` · ${batch.code}` : ""}
							</span>
						) : null
					}
				/>

				<DashboardMetricStrip items={metrics} />

				<PrimaryActionPanel
					eyebrow="Next Step"
					title={
						progress.todayStatusLabel
							? `Today is marked as a ${progress.todayStatusLabel.toLowerCase()}`
							: nextTask
								? nextTask.title
								: progress.todaysSprint.length > 0
									? "Today's Sprint tasks are complete"
									: "Continue your preparation"
					}
					description={
						progress.todayStatusLabel ? (
							"Your rest and approved pause days protect your Consistency and Streak without requiring study activity."
						) : nextTask ? (
							<>
								{kindLabels[nextTask.kind]} · {nextTask.skill} · about{" "}
								{nextTask.estimatedMinutes} min
							</>
						) : (
							"Continue with your next Career Quest mission, review weak concepts, or adjust your weekly Sprint."
						)
					}
					actions={
						<>
							<Button asChild size="xl" className={onPrimaryButton}>
								<AppLink href={primaryContinueHref}>
									Continue Preparation
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
							<Button
								asChild
								variant="outline"
								size="xl"
								className={onPrimaryOutlineButton}
							>
								<AppLink href={LEARNER_ROUTES.sprint}>
									{primaryContinueHref === LEARNER_ROUTES.sprint
										? "Manage Sprint"
										: "Weekly Sprint"}
								</AppLink>
							</Button>
						</>
					}
				/>

				<PreparationJourneyStepper journey={journey} />

				{/* Bottom 2-Column Lyra Cards: Upcoming Tasks + Recent Activity */}
				<div className="grid gap-6 lg:grid-cols-2">
					{/* Upcoming Tasks / Today's Sprint Card */}
					<section
						aria-labelledby="sprint-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
							<h2
								id="sprint-title"
								className="flex items-center gap-2 text-sm font-semibold text-foreground"
							>
								<ListTodoIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								Upcoming Tasks
							</h2>
							<AppLink
								href={LEARNER_ROUTES.sprint}
								className="text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								View All
							</AppLink>
						</div>

						{weekly ? (
							<div className="flex flex-col gap-2 border-b border-border bg-surface/60 px-5 py-3">
								<div className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
									<span>
										Week {progress.sprintWeek}: {weekly.completedTasksCount}/
										{weekly.totalTasksCount} tasks
									</span>
									<span>{weekly.totalFocusedMinutes} min focused</span>
								</div>
								<Progress
									value={weekly.taskCompletionRatePercent}
									aria-label="Weekly Sprint task completion"
									className="h-1.5"
								/>
							</div>
						) : null}

						<div className="flex flex-1 flex-col">
							{progress.todayStatusLabel ? (
								<div className="flex items-start gap-3 p-5 text-sm/relaxed text-muted-foreground">
									<CalendarClockIcon
										className="mt-0.5 size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<div>
										<p className="font-medium text-foreground">
											{progress.todayStatusLabel}
										</p>
										<p className="mt-0.5 text-xs/relaxed">
											No preparation tasks are required today. Open the weekly
											planner to inspect upcoming days.
										</p>
									</div>
								</div>
							) : progress.todaysSprint.length > 0 ? (
								<ul className="divide-y divide-border">
									{progress.todaysSprint.map((task) => {
										const href = getOverviewTaskHref(task);
										return (
											<li
												key={task.id}
												className="flex items-center gap-3 px-5 py-3.5"
											>
												<span
													aria-hidden="true"
													className={cn(
														"flex size-8 shrink-0 items-center justify-center border",
														task.completed
															? "border-primary bg-primary text-primary-foreground"
															: "border-primary/15 bg-secondary text-primary",
													)}
												>
													{task.completed ? (
														<CheckIcon className="size-3.5" />
													) : (
														<PlayIcon className="size-3.5" />
													)}
												</span>
												<div className="min-w-0 flex-1">
													<p
														className={cn(
															"truncate text-sm",
															task.completed
																? "text-muted-foreground line-through"
																: "font-medium text-foreground",
														)}
													>
														{task.title}
													</p>
													<p className="truncate text-xs text-muted-foreground">
														{kindLabels[task.kind]} · ~{task.estimatedMinutes}{" "}
														min
													</p>
												</div>
												{!task.completed && href ? (
													<Button
														asChild
														variant="secondary"
														size="sm"
														className="shrink-0"
													>
														<AppLink href={href}>Continue</AppLink>
													</Button>
												) : task.completed ? (
													<span className="shrink-0 font-mono text-[11px] text-success uppercase">
														Done
													</span>
												) : null}
											</li>
										);
									})}
								</ul>
							) : (
								<p className="p-5 text-sm text-muted-foreground">
									No tasks scheduled for today. Check your weekly Sprint planner
									or continue directly in Career Quest.
								</p>
							)}
						</div>
					</section>

					{/* Recent Activity / Upcoming Milestones Card */}
					<section
						aria-labelledby="activity-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
							<h2
								id="activity-title"
								className="flex items-center gap-2 text-sm font-semibold text-foreground"
							>
								<ClockIcon className="size-4 text-primary" aria-hidden="true" />
								Activity &amp; Upcoming
							</h2>
							<AppLink
								href={LEARNER_ROUTES.readinessLedger}
								className="text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								View All
							</AppLink>
						</div>

						<div className="flex flex-1 flex-col divide-y divide-border">
							{progress.nextMilestone ? (
								<div className="flex items-start gap-3 bg-surface/60 px-5 py-3.5">
									<span
										aria-hidden="true"
										className="mt-1.5 size-2 shrink-0 bg-highlight"
									/>
									<div className="min-w-0 flex-1">
										<p className="text-sm font-medium text-foreground">
											{progress.nextMilestone.label}
										</p>
										<p className="mt-0.5 text-xs/relaxed text-muted-foreground">
											{progress.nextMilestone.detail}
										</p>
										<AppLink
											href={progress.nextMilestone.href}
											className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
										>
											Inspect milestone
											<ArrowRightIcon className="size-3" aria-hidden="true" />
										</AppLink>
									</div>
								</div>
							) : null}

							{progress.upcoming.length > 0 ? (
								<ul className="divide-y divide-border">
									{progress.upcoming.map((item) => (
										<li
											key={item.id}
											className="flex items-start gap-3 px-5 py-3.5"
										>
											<span
												aria-hidden="true"
												className="mt-1.5 size-2 shrink-0 bg-primary"
											/>
											<div className="min-w-0 flex-1">
												<p className="text-sm font-medium text-foreground">
													{item.title}
												</p>
												<p className="mt-0.5 text-xs text-muted-foreground">
													{item.detail}
												</p>
												<p className="mt-1 font-mono text-[11px] text-muted-foreground">
													{item.when}
												</p>
											</div>
										</li>
									))}
								</ul>
							) : (
								<div className="flex items-start gap-3 px-5 py-4 text-xs/relaxed text-muted-foreground">
									<FlameIcon
										className="mt-0.5 size-4 shrink-0 text-highlight-strong"
										aria-hidden="true"
									/>
									<p>
										Completed Sprint tasks, checkpoints, and Score Ledger
										evidence appear here as you progress.
									</p>
								</div>
							)}
						</div>

						<div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border bg-surface/50 px-5 py-3 text-xs">
							<AppLink
								href={LEARNER_ROUTES.careerQuest}
								className="font-medium text-primary underline-offset-4 hover:underline"
							>
								Career Quest
							</AppLink>
							<AppLink
								href={LEARNER_ROUTES.skillMap}
								className="font-medium text-primary underline-offset-4 hover:underline"
							>
								Skill Map
							</AppLink>
							<AppLink
								href={LEARNER_ROUTES.report}
								className="font-medium text-primary underline-offset-4 hover:underline"
							>
								Skill Test Results
							</AppLink>
							<AppLink
								href={LEARNER_ROUTES.subscription}
								className="font-medium text-primary underline-offset-4 hover:underline"
							>
								Manage Pass
								{subscription?.passExpiresAt
									? ` (${formatIsoTimestampInDhaka(subscription.passExpiresAt)})`
									: ""}
							</AppLink>
						</div>
					</section>
				</div>
			</div>

			{/* Right Insights Rail */}
			<DashboardRightRail journey={journey} />
		</div>
	);
}

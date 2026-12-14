import {
	ArrowRightIcon,
	CalendarClockIcon,
	CheckIcon,
	CircleIcon,
	FlameIcon,
	SparklesIcon,
} from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { LEARNER_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { LearnerJourney, LearnerProgress } from "@/types/learner";
import OverviewGreeting from "./OverviewGreeting";
import PrimaryActionPanel, {
	onPrimaryButton,
	onPrimaryOutlineButton,
} from "./PrimaryActionPanel";

const kindLabels: Record<
	LearnerProgress["todaysSprint"][number]["kind"],
	string
> = {
	quest_mission: "Quest Mission",
	targeted_review: "Targeted Review",
	daily_quest: "Daily Quest",
	chapter_checkpoint: "Chapter Checkpoint",
	peer_interview: "Peer Mock Interview",
	mentor_interview: "Professional Mock Interview",
};

/** State D2: active 3-Month Pass learner with a generated Weekly Sprint. */
export default function PaidLearnerOverview({
	journey,
	progress,
}: {
	journey: LearnerJourney;
	progress: LearnerProgress;
}) {
	const nextTask = progress.todaysSprint.find((task) => !task.completed);
	const completedToday = progress.todaysSprint.filter(
		(task) => task.completed,
	).length;
	const weekly = progress.weeklyMetrics;
	const hasStreakEvidence =
		progress.currentStreakDays > 0 || progress.longestStreakDays > 0;
	const subscription = journey.subscription;
	const batch = journey.batch;

	return (
		<div className="flex flex-col gap-10">
			<OverviewGreeting
				name={journey.learner.fullName}
				description={`Week ${progress.sprintWeek} of your ${journey.careerTrack?.title ?? ""} preparation.`}
				meta={
					<>
						{hasStreakEvidence ? (
							<span className="inline-flex items-center gap-1.5 font-mono text-[13px] text-foreground">
								<FlameIcon
									className="size-4 text-highlight-strong"
									aria-hidden="true"
								/>
								{progress.currentStreakDays}-day streak
								{progress.longestStreakDays > progress.currentStreakDays
									? ` (best ${progress.longestStreakDays})`
									: ""}
							</span>
						) : null}
						{progress.xp > 0 ? (
							<span className="inline-flex items-center gap-1.5 font-mono text-[13px] text-foreground">
								<SparklesIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								{progress.xp} XP
							</span>
						) : null}
						{subscription ? (
							<span className="font-mono text-xs text-muted-foreground">
								Pass active · {subscription.daysRemaining}d left
								{batch ? ` · ${batch.code}` : ""}
							</span>
						) : null}
					</>
				}
			/>

			<PrimaryActionPanel
				eyebrow="Continue preparation"
				title={
					progress.todayStatusLabel
						? `Today is marked as a ${progress.todayStatusLabel.toLowerCase()}`
						: nextTask
							? nextTask.title
							: progress.todaysSprint.length > 0
								? "Today's Sprint tasks are complete"
								: "Open your weekly Sprint"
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
						"Review your Monday–Sunday weekly planner, adjust your pace, or manage rest days."
					)
				}
				actions={
					<>
						<Button asChild size="xl" className={onPrimaryButton}>
							<AppLink href={LEARNER_ROUTES.sprint}>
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
							<AppLink href={LEARNER_ROUTES.sprintSchedule}>
								Manage Schedule
							</AppLink>
						</Button>
					</>
				}
			/>

			<div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
				<div className="flex flex-col gap-8 lg:col-span-7">
					{weekly ? (
						<section
							aria-labelledby="weekly-progress-title"
							className="flex flex-col gap-3 border-b pb-6"
						>
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2
									id="weekly-progress-title"
									className="text-base font-semibold"
								>
									Week {progress.sprintWeek} progress
								</h2>
								<span className="font-mono text-xs text-muted-foreground">
									{weekly.completedTasksCount}/{weekly.totalTasksCount} tasks ·{" "}
									{weekly.activeDaysCount} active day
									{weekly.activeDaysCount === 1 ? "" : "s"} ·{" "}
									{weekly.totalFocusedMinutes} min focused
								</span>
							</div>
							<Progress
								value={weekly.taskCompletionRatePercent}
								aria-label="Weekly Sprint task completion"
								className="h-1.5"
							/>
						</section>
					) : null}

					<section
						aria-labelledby="sprint-title"
						className="flex flex-col gap-4"
					>
						<div className="flex items-baseline justify-between gap-3">
							<h2 id="sprint-title" className="text-base font-semibold">
								Today&apos;s Sprint
							</h2>
							<AppLink
								href={LEARNER_ROUTES.sprint}
								className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
							>
								Open weekly planner
							</AppLink>
						</div>
						{progress.todayStatusLabel ? (
							<div className="flex items-start gap-3 border-y py-5 text-sm/relaxed text-muted-foreground">
								<CalendarClockIcon
									className="mt-0.5 size-4 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<div>
									<p className="font-medium text-foreground">
										{progress.todayStatusLabel}
									</p>
									<p className="mt-0.5">
										No preparation tasks are required today. You can still open
										the weekly planner to review upcoming days.
									</p>
								</div>
							</div>
						) : progress.todaysSprint.length > 0 ? (
							<>
								<ul className="divide-y border-y">
									{progress.todaysSprint.map((task) => (
										<li
											key={task.id}
											className="flex items-center gap-3 py-3.5"
										>
											{task.completed ? (
												<CheckIcon
													className="size-4 shrink-0 text-primary"
													aria-label="Completed"
												/>
											) : (
												<CircleIcon
													className="size-4 shrink-0 text-muted-foreground"
													aria-label="Scheduled"
												/>
											)}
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
												<p className="text-xs text-muted-foreground">
													{kindLabels[task.kind]} · {task.skill}
												</p>
											</div>
											<span className="shrink-0 font-mono text-xs text-muted-foreground">
												{task.estimatedMinutes} min
											</span>
										</li>
									))}
								</ul>
								<p className="font-mono text-xs text-muted-foreground">
									{completedToday} of {progress.todaysSprint.length} tasks
									completed today
								</p>
							</>
						) : (
							<p className="border-y py-5 text-sm text-muted-foreground">
								No tasks scheduled for today. Check your weekly Sprint planner
								for upcoming study days.
							</p>
						)}
					</section>
				</div>

				<div className="flex flex-col gap-10 lg:col-span-5">
					<section
						aria-labelledby="readiness-title"
						className="flex flex-col gap-4"
					>
						<h2 id="readiness-title" className="text-base font-semibold">
							Readiness summary
						</h2>
						<dl className="flex flex-col divide-y border-y">
							<div className="flex flex-col gap-1 py-4">
								<dt className="text-sm text-muted-foreground">
									Pre-Mentor Score
								</dt>
								<dd className="flex items-baseline gap-1.5">
									{progress.preMentorScore ? (
										<>
											<span className="font-mono text-3xl font-semibold text-foreground">
												{progress.preMentorScore.value}
											</span>
											<span className="font-mono text-sm text-muted-foreground">
												/ {progress.preMentorScore.max}
											</span>
										</>
									) : (
										<span className="text-sm text-foreground">
											Not yet assessed
										</span>
									)}
								</dd>
								{progress.preMentorScore ? (
									<p className="text-xs/relaxed text-muted-foreground">
										{progress.preMentorScore.evidence}
									</p>
								) : (
									<p className="text-xs/relaxed text-muted-foreground">
										Updates from eligible independent Career Quest and
										Checkpoint assessments once available.
									</p>
								)}
							</div>
							<div className="flex flex-col gap-1 py-4">
								<dt className="text-sm text-muted-foreground">
									Readiness Score
								</dt>
								<dd className="text-sm font-medium text-foreground">Pending</dd>
								<p className="text-xs/relaxed text-muted-foreground">
									Finalized only after eligible Professional Mock Interviews.
									Sprint completion, Streak, and XP are tracked separately.
								</p>
							</div>
						</dl>
					</section>

					{progress.upcoming.length > 0 ? (
						<section
							aria-labelledby="upcoming-title"
							className="flex flex-col gap-4"
						>
							<h2 id="upcoming-title" className="text-base font-semibold">
								Upcoming in Sprint
							</h2>
							<ul className="divide-y border-y">
								{progress.upcoming.map((item) => (
									<li
										key={item.id}
										className="flex items-start justify-between gap-4 py-3.5"
									>
										<div className="flex flex-col gap-0.5">
											<span className="text-sm font-medium text-foreground">
												{item.title}
											</span>
											<span className="text-xs text-muted-foreground">
												{item.detail}
											</span>
										</div>
										<span className="shrink-0 font-mono text-xs text-muted-foreground">
											{item.when}
										</span>
									</li>
								))}
							</ul>
						</section>
					) : null}

					<div className="flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
						<AppLink
							href={LEARNER_ROUTES.report}
							className="font-medium text-primary underline-offset-4 hover:underline"
						>
							Skill-Gap Report
						</AppLink>
						<AppLink
							href={LEARNER_ROUTES.account}
							className="font-medium text-primary underline-offset-4 hover:underline"
						>
							Manage Pass
							{subscription?.passExpiresAt
								? ` (ends ${formatIsoTimestampInDhaka(subscription.passExpiresAt)})`
								: ""}
						</AppLink>
						<AppLink
							href={LEARNER_ROUTES.accountBatch}
							className="font-medium text-primary underline-offset-4 hover:underline"
						>
							My Batch
						</AppLink>
					</div>
				</div>
			</div>
		</div>
	);
}

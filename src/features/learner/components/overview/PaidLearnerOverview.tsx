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

function getOverviewTaskHref(
	task: LearnerProgress["todaysSprint"][number],
): string | null {
	if (!task.availableInCurrentPhase) return null;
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
							<AppLink
								href={LEARNER_ROUTES.achievements}
								className="inline-flex items-center gap-1.5 font-mono text-[13px] text-foreground underline-offset-4 hover:text-primary hover:underline"
							>
								<SparklesIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								{progress.xp} XP
							</AppLink>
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
								: "Continue your Career Quest"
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
							<AppLink
								href={
									primaryContinueHref === LEARNER_ROUTES.sprint
										? LEARNER_ROUTES.sprintSchedule
										: LEARNER_ROUTES.sprint
								}
							>
								{primaryContinueHref === LEARNER_ROUTES.sprint
									? "Manage Schedule"
									: "Weekly Sprint"}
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
									{progress.todaysSprint.map((task) => {
										const href = getOverviewTaskHref(task);
										return (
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
												{!task.completed && href ? (
													<AppLink
														href={href}
														className="shrink-0 text-xs font-medium text-primary underline-offset-4 hover:underline"
													>
														Start
													</AppLink>
												) : null}
											</li>
										);
									})}
								</ul>
								<p className="font-mono text-xs text-muted-foreground">
									{completedToday} of {progress.todaysSprint.length} tasks
									completed today
								</p>
							</>
						) : (
							<p className="border-y py-5 text-sm text-muted-foreground">
								No tasks scheduled for today. Check your weekly Sprint planner
								or continue directly in Career Quest.
							</p>
						)}
					</section>
				</div>

				<div className="flex flex-col gap-10 lg:col-span-5">
					<section
						aria-labelledby="readiness-title"
						className="flex flex-col gap-4"
					>
						<div className="flex items-baseline justify-between gap-3">
							<h2 id="readiness-title" className="text-base font-semibold">
								Readiness summary
							</h2>
							<AppLink
								href={LEARNER_ROUTES.readiness}
								className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
							>
								Full breakdown
							</AppLink>
						</div>
						<dl className="flex flex-col divide-y border-y">
							<div className="flex flex-col gap-1 py-4">
								<dt className="text-sm text-muted-foreground">
									Pre-Mentor Score
								</dt>
								<dd className="flex items-baseline gap-1.5">
									{progress.preMentorScore ? (
										<>
											<span className="font-mono text-3xl font-semibold text-foreground">
												{progress.preMentorScore.value.toFixed(1)}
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
										Updates from eligible independent Career Quest and Chapter
										Checkpoint assessments.
									</p>
								)}
							</div>
							<div className="flex flex-col gap-1 py-4">
								<dt className="text-sm text-muted-foreground">
									Readiness Score
								</dt>
								<dd className="flex items-baseline gap-1.5">
									{progress.readinessScore !== null ? (
										<>
											<span className="font-mono text-2xl font-semibold text-foreground">
												{progress.readinessScore.toFixed(1)}
											</span>
											<span className="font-mono text-xs text-muted-foreground">
												/ 100
											</span>
										</>
									) : (
										<span className="text-sm font-medium text-foreground">
											Pending
										</span>
									)}
								</dd>
								<p className="text-xs/relaxed text-muted-foreground">
									{progress.readinessScore !== null
										? "Finalized with qualifying Professional Mock Interview evidence."
										: "Finalized only after eligible Professional Mock Interviews. Sprint completion, Streak, and XP are tracked separately."}
								</p>
							</div>
						</dl>
					</section>

					{progress.nextMilestone ? (
						<section
							aria-labelledby="next-milestone-title"
							className="flex flex-col gap-2 border-l-2 border-primary bg-surface px-4 py-3.5"
						>
							<p
								id="next-milestone-title"
								className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground"
							>
								Next milestone
							</p>
							<p className="text-sm font-medium text-foreground">
								{progress.nextMilestone.label}
							</p>
							<p className="text-xs/relaxed text-muted-foreground">
								{progress.nextMilestone.detail}
							</p>
							<AppLink
								href={progress.nextMilestone.href}
								className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								Inspect milestone
								<ArrowRightIcon className="size-3" aria-hidden="true" />
							</AppLink>
						</section>
					) : null}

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

					<div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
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
							href={LEARNER_ROUTES.achievements}
							className="font-medium text-primary underline-offset-4 hover:underline"
						>
							Achievements
						</AppLink>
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
					</div>
				</div>
			</div>
		</div>
	);
}

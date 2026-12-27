"use client";

import {
	ArrowRightIcon,
	CalendarCheck2Icon,
	CalendarClockIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ChevronUpIcon,
	ClockIcon,
	InfoIcon,
	MoonIcon,
	PauseCircleIcon,
	PlayIcon,
	SlidersHorizontalIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type {
	SprintDayView,
	SprintWeekResponse,
} from "@/api/contracts/learner/sprint";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import EditScheduleDialog from "@/features/learner/sprint/components/EditScheduleDialog";
import PausePreparationDialog from "@/features/learner/sprint/components/PausePreparationDialog";
import SprintActivityList from "@/features/learner/sprint/components/SprintActivityList";
import {
	SprintMobileDayBar,
	SprintWeekSchedule,
} from "@/features/learner/sprint/components/SprintWeekSchedule";
import { useResumePreparation } from "@/features/learner/sprint/hooks/use-sprint";
import { getPauseLifecycleLabel } from "@/features/learner/sprint/lib/sprint-labels";
import {
	formatDayHeadingDate,
	formatDurationCompact,
	formatPauseDisplayDate,
	formatSprintWeekRange,
} from "@/features/learner/sprint/lib/sprint-schedule";

interface WeeklySprintViewProps {
	sprint: SprintWeekResponse;
	selectedWeekNumber?: number | null;
	onSelectWeek?: (weekNumber: number | null) => void;
	isSwitchingWeek?: boolean;
}

/**
 * Main recurring Weekly Sprint dashboard closely matching 03-My-Weekly-Sprint.png.
 * Consolidates weekly progress, today's/selected day's activities, 7-day schedule,
 * week rollover navigation, Why this Sprint explanation, Edit Schedule dialog,
 * Pause Preparation dialog, and all compact dynamic states within `/learner/sprint`.
 */
export default function WeeklySprintView({
	sprint,
	selectedWeekNumber = null,
	onSelectWeek,
	isSwitchingWeek = false,
}: WeeklySprintViewProps) {
	const [selectedDateOverride, setSelectedDateOverride] = useState<
		string | null
	>(null);
	const [whyOpen, setWhyOpen] = useState(true);
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [pauseDialogOpen, setPauseDialogOpen] = useState(false);
	const resumePrep = useResumePreparation();

	const isActivePaid = sprint.accessState.hasActivePaidPass;
	const isExpired = sprint.accessState.isPassExpired;

	const weekDates = sprint.days.map((d) => d.calendarDate);
	const selectedDate =
		selectedDateOverride && weekDates.includes(selectedDateOverride)
			? selectedDateOverride
			: weekDates.includes(sprint.todayDate)
				? sprint.todayDate
				: (sprint.days.find((d) => d.dayType === "planned")?.calendarDate ??
					sprint.days[0]?.calendarDate ??
					sprint.todayDate);

	const selectedDay: SprintDayView | undefined =
		sprint.days.find((d) => d.calendarDate === selectedDate) ?? sprint.days[0];
	if (!selectedDay) return null;

	const isViewingToday = selectedDay.calendarDate === sprint.todayDate;
	const todayInWeek = weekDates.includes(sprint.todayDate);

	const totalActivities = sprint.metrics.totalTasksCount;
	const completedActivities = sprint.metrics.completedTasksCount;
	const completionPercent =
		totalActivities > 0
			? Math.round((completedActivities / totalActivities) * 100)
			: 0;

	const isWeekFullyCompleted =
		totalActivities > 0 && completedActivities === totalActivities;
	const isSelectedDayAllDone =
		selectedDay.totalTasksCount > 0 &&
		selectedDay.completedTasksCount === selectedDay.totalTasksCount;
	const isSelectedDayMissed =
		selectedDay.calendarDate < sprint.todayDate &&
		selectedDay.dayType === "planned" &&
		selectedDay.completedTasksCount < selectedDay.totalTasksCount;
	const isSelectedDayRest = selectedDay.dayVisualState === "rest";
	const isSelectedDayPaused = selectedDay.dayVisualState === "paused";
	const isSelectedDayPendingPause =
		selectedDay.dayVisualState === "pending_pause";
	const isSelectedDayBeforeSetup =
		selectedDay.dayVisualState === "past_unenrolled";

	const sortedAvailableWeeks = [...sprint.availableWeekNumbers].sort(
		(a, b) => a - b,
	);
	const currentDisplayedWeek = sprint.week.sprintWeekNumber;
	const currentWeekIndex = sortedAvailableWeeks.indexOf(currentDisplayedWeek);
	const previousWeekNumber =
		currentWeekIndex > 0 ? sortedAvailableWeeks[currentWeekIndex - 1] : null;
	const nextWeekNumber =
		currentWeekIndex >= 0 && currentWeekIndex < sortedAvailableWeeks.length - 1
			? sortedAvailableWeeks[currentWeekIndex + 1]
			: null;
	const showWeekNavigation =
		Boolean(onSelectWeek) &&
		(sortedAvailableWeeks.length > 1 ||
			selectedWeekNumber !== null ||
			!sprint.week.isCurrentWeek);

	const noRemainingPrepDaysThisWeek =
		sprint.week.isCurrentWeek &&
		!sprint.days.some(
			(d) =>
				d.calendarDate >= sprint.todayDate &&
				d.dayType === "planned" &&
				d.plannedTasks.length > 0,
		);

	const { activePause, scheduledPauses, pendingApprovalPauses, recentPauses } =
		sprint.pauseOverview;
	const firstScheduledPause = scheduledPauses[0] ?? null;
	const firstPendingPause = pendingApprovalPauses[0] ?? null;
	const latestResumedToday = recentPauses.find(
		(p) =>
			p.lifecycleState === "resumed_early" &&
			(selectedDay.resumedEarly || p.endDate >= sprint.todayDate),
	);
	const latestDeclinedPause = recentPauses.find(
		(p) => p.lifecycleState === "declined",
	);

	const handleResumePreparation = (pauseId?: string) => {
		if (resumePrep.isPending) return;
		resumePrep.mutate(
			{ enrollmentId: sprint.enrollmentId, pauseId },
			{
				onSuccess: (result) => {
					const wasCancelled =
						result.pauseRecord?.lifecycleState === "cancelled";
					toast.success(
						wasCancelled
							? "Pause request cancelled and schedule restored."
							: "Preparation resumed. Today's schedule is ready.",
					);
					setSelectedDateOverride(sprint.todayDate);
				},
				onError: (error) => {
					toast.error(getErrorMessage(error));
				},
			},
		);
	};

	const weekRangeLabel = formatSprintWeekRange(
		sprint.week.weekStartDate,
		sprint.week.weekEndDate,
	);

	const daySectionHeading = isViewingToday
		? "Today's preparation"
		: `${selectedDay.dayName}'s preparation`;

	const daySectionMeta = isSelectedDayBeforeSetup
		? `${formatDayHeadingDate(selectedDay.calendarDate)} · Before Sprint setup`
		: isSelectedDayRest
			? `${formatDayHeadingDate(selectedDay.calendarDate)} · Rest day`
			: isSelectedDayPaused
				? `${formatDayHeadingDate(selectedDay.calendarDate)} · ${selectedDay.daySummary}`
				: selectedDay.plannedMinutes > 0
					? `${formatDayHeadingDate(selectedDay.calendarDate)} · ${selectedDay.plannedMinutes} min planned`
					: `${formatDayHeadingDate(selectedDay.calendarDate)} · No activities scheduled`;

	const nextPlannedDayThisWeek = sprint.days.find(
		(d) =>
			d.calendarDate > selectedDay.calendarDate &&
			d.dayType === "planned" &&
			d.plannedTasks.length > 0,
	);

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-1 sm:py-2">
			{/* A. PAGE HEADER */}
			<header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div className="min-w-0">
					<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
						My Weekly Sprint
					</h1>
					<p className="mt-1 text-sm text-muted-foreground sm:text-base">
						Week {sprint.week.sprintWeekNumber} · {weekRangeLabel} ·{" "}
						{sprint.careerTrackName}
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					{showWeekNavigation && onSelectWeek ? (
						<nav
							aria-label="Sprint week navigation"
							className="inline-flex items-center border border-input bg-card"
						>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								disabled={previousWeekNumber === null || isSwitchingWeek}
								aria-label="Previous Sprint week"
								onClick={() => {
									if (previousWeekNumber !== null) {
										setSelectedDateOverride(null);
										onSelectWeek(previousWeekNumber);
									}
								}}
								className="h-10 px-2.5"
							>
								<ChevronLeftIcon className="size-4" aria-hidden="true" />
							</Button>
							<span className="border-x border-border px-3 font-mono text-xs font-medium text-foreground tabular-nums">
								Week {currentDisplayedWeek}
							</span>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								disabled={nextWeekNumber === null || isSwitchingWeek}
								aria-label="Next Sprint week"
								onClick={() => {
									if (nextWeekNumber !== null) {
										setSelectedDateOverride(null);
										onSelectWeek(nextWeekNumber);
									}
								}}
								className="h-10 px-2.5"
							>
								<ChevronRightIcon className="size-4" aria-hidden="true" />
							</Button>
							{!sprint.week.isCurrentWeek ? (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									disabled={isSwitchingWeek}
									onClick={() => {
										setSelectedDateOverride(null);
										onSelectWeek(null);
									}}
									className="h-10 border-l border-border px-3 text-xs font-semibold text-primary"
								>
									Current
								</Button>
							) : null}
						</nav>
					) : null}

					{isActivePaid ? (
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									type="button"
									variant="outline"
									size="lg"
									className="h-10 w-full justify-between border-input bg-card px-4 text-sm font-medium text-foreground sm:w-auto sm:justify-center"
								>
									<span className="inline-flex items-center gap-2">
										<SlidersHorizontalIcon
											className="size-4 text-primary"
											aria-hidden="true"
										/>
										<span>Manage Schedule</span>
									</span>
									<ChevronDownIcon
										className="size-4 text-muted-foreground"
										aria-hidden="true"
									/>
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-52 p-1">
								<DropdownMenuItem
									onSelect={() => setEditDialogOpen(true)}
									className="cursor-pointer py-2.5 text-sm"
								>
									<SlidersHorizontalIcon className="size-4 text-primary" />
									<span>Edit schedule</span>
								</DropdownMenuItem>
								<DropdownMenuItem
									onSelect={() => setPauseDialogOpen(true)}
									className="cursor-pointer py-2.5 text-sm"
								>
									<PauseCircleIcon className="size-4 text-primary" />
									<span>Pause preparation</span>
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					) : null}
				</div>
			</header>

			{/* Compact contextual banners (only rendered when applicable) */}
			{isExpired ? (
				<div
					role="status"
					className="flex flex-col gap-3 border border-warning/40 bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
				>
					<div className="text-sm/relaxed">
						<p className="font-semibold text-foreground">
							Read-only Sprint history · Your 3-Month Pass expired
							{sprint.accessState.passExpiresAt
								? ` on ${formatPauseDisplayDate(sprint.pauseQuotas.passWindow.passExpiryDate ?? "")}`
								: ""}
						</p>
						<p className="text-xs text-muted-foreground sm:text-[13px]">
							Your completed activities, progress, and scores remain preserved.
							Renew your pass to continue weekly preparation.
						</p>
					</div>
					<Button asChild size="lg" className="w-full shrink-0 sm:w-auto">
						<AppLink href={LEARNER_ROUTES.subscription}>
							Purchase Again
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
				</div>
			) : null}

			{isActivePaid && activePause ? (
				<div
					role="status"
					className="flex flex-col gap-3 border border-primary/30 bg-secondary/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:bg-surface-strong/70"
				>
					<div className="flex items-start gap-3">
						<PauseCircleIcon
							className="mt-0.5 size-5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<div className="text-sm/relaxed">
							<p className="font-semibold text-foreground">
								Preparation paused ({activePause.reasonLabel}) ·{" "}
								{getPauseLifecycleLabel(activePause.lifecycleState)}
							</p>
							<p className="text-xs text-muted-foreground sm:text-[13px]">
								{formatPauseDisplayDate(activePause.startDate)} –{" "}
								{formatPauseDisplayDate(activePause.endDate)} · Resumes
								automatically on{" "}
								{formatPauseDisplayDate(activePause.resumeDate)}. Paused days
								are excluded from consistency and freshness decay is suspended.
								{sprint.pauseQuotas.passWindow.passExpiryDate
									? ` Pass still expires on ${formatPauseDisplayDate(sprint.pauseQuotas.passWindow.passExpiryDate)}.`
									: ""}
							</p>
						</div>
					</div>
					{activePause.canResumeEarly ? (
						<Button
							type="button"
							size="lg"
							disabled={resumePrep.isPending}
							onClick={() => handleResumePreparation(activePause.id)}
							className="w-full shrink-0 sm:w-auto"
						>
							<PlayIcon data-icon="inline-start" aria-hidden="true" />
							{resumePrep.isPending ? "Resuming…" : "Resume Preparation"}
						</Button>
					) : null}
				</div>
			) : null}

			{isActivePaid && !activePause && firstScheduledPause ? (
				<div
					role="status"
					className="flex flex-col gap-2 border border-border bg-surface px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:text-[13px]"
				>
					<div className="flex items-start gap-2.5">
						<CalendarClockIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<p className="text-foreground">
							<strong className="font-semibold">
								{getPauseLifecycleLabel(firstScheduledPause.lifecycleState)}{" "}
								pause ({firstScheduledPause.reasonLabel}):
							</strong>{" "}
							{formatPauseDisplayDate(firstScheduledPause.startDate)} –{" "}
							{formatPauseDisplayDate(firstScheduledPause.endDate)} (resumes{" "}
							{formatPauseDisplayDate(firstScheduledPause.resumeDate)}).
						</p>
					</div>
					{firstScheduledPause.canCancel ? (
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={resumePrep.isPending}
							onClick={() => handleResumePreparation(firstScheduledPause.id)}
							className="w-fit shrink-0 text-xs"
						>
							{resumePrep.isPending ? "Cancelling…" : "Cancel Pause"}
						</Button>
					) : null}
				</div>
			) : null}

			{isActivePaid && firstPendingPause ? (
				<div
					role="status"
					className="flex flex-col gap-2 border border-warning/40 bg-surface px-4 py-3 text-xs/relaxed text-foreground sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:text-[13px]"
				>
					<div className="flex items-start gap-2.5">
						<ClockIcon
							className="mt-0.5 size-4 shrink-0 text-warning"
							aria-hidden="true"
						/>
						<p>
							<strong className="font-semibold">
								Pause approval pending ({firstPendingPause.reasonLabel}):
							</strong>{" "}
							{formatPauseDisplayDate(firstPendingPause.startDate)} –{" "}
							{formatPauseDisplayDate(firstPendingPause.endDate)} (
							{firstPendingPause.calendarDays} days). Your regular preparation
							and scoring stay active until approved.
						</p>
					</div>
					{firstPendingPause.canCancel ? (
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={resumePrep.isPending}
							onClick={() => handleResumePreparation(firstPendingPause.id)}
							className="w-fit shrink-0 text-xs"
						>
							{resumePrep.isPending ? "Cancelling…" : "Cancel Request"}
						</Button>
					) : null}
				</div>
			) : null}

			{isActivePaid && latestResumedToday && !activePause ? (
				<div
					role="status"
					className="flex items-start gap-2.5 border border-success/35 bg-surface px-4 py-3 text-xs/relaxed text-foreground sm:px-5 sm:text-[13px]"
				>
					<CheckCircle2Icon
						className="mt-0.5 size-4 shrink-0 text-success"
						aria-hidden="true"
					/>
					<p>
						<strong className="font-semibold">
							Preparation resumed early.
						</strong>{" "}
						Your remaining schedule for this week has been restored within your
						daily time limits while keeping your previous paused days protected.
					</p>
				</div>
			) : null}

			{isActivePaid &&
			!activePause &&
			pendingApprovalPauses.length === 0 &&
			latestDeclinedPause ? (
				<div
					role="status"
					className="flex items-start gap-2.5 border border-border bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground sm:px-5"
				>
					<InfoIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<p>
						Your extended pause request for{" "}
						{formatPauseDisplayDate(latestDeclinedPause.startDate)} –{" "}
						{formatPauseDisplayDate(latestDeclinedPause.endDate)} was declined.
						{latestDeclinedPause.resolutionNote
							? ` ${latestDeclinedPause.resolutionNote}`
							: ""}
					</p>
				</div>
			) : null}

			{isActivePaid && sprint.pendingNextWeekSchedule ? (
				<div
					role="status"
					className="flex flex-col gap-2 border border-border bg-surface px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:text-[13px]"
				>
					<div className="flex items-start gap-2.5">
						<CalendarCheck2Icon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<p className="text-foreground">
							<strong className="font-semibold">
								Updated schedule starts{" "}
								{formatPauseDisplayDate(
									sprint.pendingNextWeekSchedule.effectiveWeekStartDate,
								)}
								:
							</strong>{" "}
							{sprint.pendingNextWeekSchedule.preferredStudyDays.length} days ·{" "}
							{formatDurationCompact(
								sprint.pendingNextWeekSchedule.totalWeeklyMinutes,
							)}{" "}
							per week. This week&apos;s plan stays unchanged.
						</p>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => setEditDialogOpen(true)}
						className="w-fit shrink-0 text-xs text-primary"
					>
						Edit
					</Button>
				</div>
			) : null}

			{/* B. WEEKLY PROGRESS */}
			<section
				aria-label="Weekly Sprint progress"
				className="flex flex-col gap-2.5 bg-surface px-5 py-4 dark:bg-surface-strong/65"
			>
				{totalActivities > 0 ? (
					<>
						<div className="flex items-baseline justify-between gap-4">
							<p className="text-sm font-bold text-foreground sm:text-[15px]">
								{completedActivities} of {totalActivities} activities completed
							</p>
							<span className="text-base font-bold text-primary tabular-nums sm:text-lg">
								{completionPercent}%
							</span>
						</div>
						<Progress
							value={completionPercent}
							aria-label={`${completedActivities} of ${totalActivities} activities completed (${completionPercent}%)`}
							className="h-2 bg-primary/15"
						/>
					</>
				) : (
					<div className="flex flex-wrap items-center justify-between gap-2 text-sm">
						<p className="font-semibold text-foreground">
							{activePause
								? "Weekly Sprint paused"
								: "No activities scheduled for this week"}
						</p>
						{sprint.nextAvailablePreparationDate ? (
							<span className="text-xs text-muted-foreground">
								Next preparation day:{" "}
								{formatPauseDisplayDate(sprint.nextAvailablePreparationDate)}
							</span>
						) : null}
					</div>
				)}
			</section>

			{/* Mobile compact day switcher right above the agenda */}
			<SprintMobileDayBar
				days={sprint.days}
				selectedDate={selectedDay.calendarDate}
				todayDate={sprint.todayDate}
				onSelectDate={setSelectedDateOverride}
			/>

			{/* MAIN TWO-COLUMN LAYOUT */}
			<div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_22.5rem]">
				{/* C. LEFT COLUMN: TODAY'S / SELECTED DAY'S PREPARATION + WHY THIS SPRINT */}
				<div className="flex min-w-0 flex-col gap-5">
					<section
						aria-labelledby="day-preparation-heading"
						className="flex flex-col gap-3"
					>
						<div className="flex flex-wrap items-end justify-between gap-3">
							<div>
								<h2
									id="day-preparation-heading"
									className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
								>
									{daySectionHeading}
								</h2>
								<p className="mt-0.5 text-sm text-muted-foreground">
									{daySectionMeta}
								</p>
							</div>

							{!isViewingToday && todayInWeek ? (
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={() => setSelectedDateOverride(sprint.todayDate)}
									className="h-8 border-primary/40 px-3 text-xs font-semibold text-primary"
								>
									Today
								</Button>
							) : null}
						</div>

						{/* Compact dynamic state banners inside the agenda */}
						{isWeekFullyCompleted ? (
							<div
								role="status"
								className="flex flex-col gap-2 border border-success/35 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
							>
								<div className="flex items-start gap-2.5">
									<CheckCircle2Icon
										className="mt-0.5 size-5 shrink-0 text-success"
										aria-hidden="true"
									/>
									<div className="text-sm">
										<p className="font-semibold text-foreground">
											Weekly Sprint completed
										</p>
										<p className="text-xs text-muted-foreground">
											You finished every planned activity for this week. Next
											week&apos;s plan will generate automatically from your
											progress.
										</p>
									</div>
								</div>
								<Button
									asChild
									variant="outline"
									size="sm"
									className="w-fit shrink-0 text-xs"
								>
									<AppLink href={LEARNER_ROUTES.skillMap}>
										View My Skill Progress
									</AppLink>
								</Button>
							</div>
						) : isSelectedDayAllDone && isViewingToday ? (
							<div
								role="status"
								className="flex flex-col gap-2 border border-success/35 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
							>
								<div className="flex items-start gap-2.5">
									<CheckCircle2Icon
										className="mt-0.5 size-5 shrink-0 text-success"
										aria-hidden="true"
									/>
									<div className="text-sm">
										<p className="font-semibold text-foreground">
											All activities completed today
										</p>
										<p className="text-xs text-muted-foreground">
											Nice work staying on pace.
											{nextPlannedDayThisWeek
												? ` Your next session is on ${nextPlannedDayThisWeek.dayName}.`
												: ""}
										</p>
									</div>
								</div>
								{nextPlannedDayThisWeek ? (
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() =>
											setSelectedDateOverride(
												nextPlannedDayThisWeek.calendarDate,
											)
										}
										className="w-fit shrink-0 text-xs"
									>
										Preview {nextPlannedDayThisWeek.dayName}
									</Button>
								) : null}
							</div>
						) : null}

						{isSelectedDayMissed ? (
							<div className="flex items-start gap-2.5 border border-border bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
								<InfoIcon
									className="mt-0.5 size-4 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<p>
									Some activities from this day weren&apos;t completed.
									High-priority concepts rebalance into future sessions
									automatically without building up missed Daily Quest backlogs.
								</p>
							</div>
						) : null}

						{isSelectedDayPendingPause ? (
							<div className="flex items-start gap-2.5 border border-warning/40 bg-surface px-4 py-3 text-xs/relaxed text-foreground">
								<ClockIcon
									className="mt-0.5 size-4 shrink-0 text-warning"
									aria-hidden="true"
								/>
								<p>
									Extended pause approval is pending for this date. Regular
									preparation tasks remain available until approved.
								</p>
							</div>
						) : null}

						{/* Day content: Before setup / Paused / Rest / Activity list */}
						{isSelectedDayBeforeSetup ? (
							<div className="flex flex-col gap-3 border border-border bg-card p-5">
								<div className="flex items-start gap-3">
									<InfoIcon
										className="mt-0.5 size-5 shrink-0 text-muted-foreground"
										aria-hidden="true"
									/>
									<div className="flex flex-col gap-1">
										<p className="text-sm font-semibold text-foreground">
											Before Sprint setup
										</p>
										<p className="text-sm/relaxed text-muted-foreground">
											This date occurred before your weekly Sprint was set up.
											No activities were scheduled and it does not count as
											missed.
										</p>
									</div>
								</div>
							</div>
						) : isSelectedDayPaused ? (
							<div className="flex flex-col gap-4 border border-border bg-card p-5">
								<div className="flex items-start gap-3">
									<PauseCircleIcon
										className="mt-0.5 size-5 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<div className="flex flex-col gap-1">
										<p className="text-sm font-semibold text-foreground">
											{selectedDay.daySummary}
										</p>
										<p className="text-sm/relaxed text-muted-foreground">
											No mandatory activities are scheduled during this pause.
											Paused days won&apos;t count toward consistency and your
											skill freshness is protected.
										</p>
										{selectedDay.note ? (
											<p className="text-xs text-muted-foreground">
												Note: {selectedDay.note}
											</p>
										) : null}
									</div>
								</div>
								{isActivePaid && activePause?.canResumeEarly ? (
									<Button
										type="button"
										variant="outline"
										size="lg"
										disabled={resumePrep.isPending}
										onClick={() => handleResumePreparation(activePause.id)}
										className="w-fit"
									>
										<PlayIcon data-icon="inline-start" aria-hidden="true" />
										{resumePrep.isPending ? "Resuming…" : "Resume Preparation"}
									</Button>
								) : null}
							</div>
						) : isSelectedDayRest ? (
							<div className="flex flex-col gap-3 border border-border bg-card p-5">
								<div className="flex items-start gap-3">
									<MoonIcon
										className="mt-0.5 size-5 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<div className="flex flex-col gap-1">
										<p className="text-sm font-semibold text-foreground">
											Rest day
										</p>
										<p className="text-sm/relaxed text-muted-foreground">
											Planned recovery keeps preparation sustainable. Rest days
											are excluded from consistency without requiring study
											activity.
										</p>
									</div>
								</div>
								{nextPlannedDayThisWeek ? (
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() =>
											setSelectedDateOverride(
												nextPlannedDayThisWeek.calendarDate,
											)
										}
										className="w-fit text-xs"
									>
										View {nextPlannedDayThisWeek.dayName}&apos;s plan
										<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
									</Button>
								) : sprint.nextAvailablePreparationDate ? (
									<p className="text-xs text-muted-foreground">
										Next preparation day:{" "}
										<strong className="font-medium text-foreground">
											{formatPauseDisplayDate(
												sprint.nextAvailablePreparationDate,
											)}
										</strong>
									</p>
								) : null}
							</div>
						) : selectedDay.plannedTasks.length > 0 ? (
							<SprintActivityList
								tasks={selectedDay.plannedTasks}
								isReadOnly={!isActivePaid}
								interviewEligibility={sprint.interviewEligibility}
								recommendedNextActivityId={
									sprint.recommendedNextActivity?.id ?? null
								}
							/>
						) : (
							<div className="flex flex-col gap-3 border border-border bg-card p-5">
								<p className="text-sm font-semibold text-foreground">
									{noRemainingPrepDaysThisWeek
										? "No preparation days left this week"
										: "No activities scheduled for this day"}
								</p>
								<p className="text-sm/relaxed text-muted-foreground">
									{sprint.nextAvailablePreparationDate
										? `Your next preparation day is ${formatPauseDisplayDate(sprint.nextAvailablePreparationDate)}.`
										: "Update your schedule anytime to add preparation days."}
								</p>
								{isActivePaid ? (
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => setEditDialogOpen(true)}
										className="w-fit text-xs"
									>
										Edit schedule
									</Button>
								) : null}
							</div>
						)}

						{/* If paused day still holds a preserved confirmed appointment, surface it clearly */}
						{isSelectedDayPaused && selectedDay.plannedTasks.length > 0 ? (
							<div className="flex flex-col gap-2 pt-1">
								<p className="text-xs font-medium text-muted-foreground">
									Confirmed appointments preserved during pause
								</p>
								<SprintActivityList
									tasks={selectedDay.plannedTasks}
									isReadOnly={!isActivePaid}
									interviewEligibility={sprint.interviewEligibility}
								/>
							</div>
						) : null}
					</section>

					{/* E. WHY THIS SPRINT */}
					{sprint.whyThisSprint ? (
						<Collapsible
							open={whyOpen}
							onOpenChange={setWhyOpen}
							className="border border-border bg-card"
						>
							<CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-surface/60">
								<span className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-foreground">
									<span
										aria-hidden="true"
										className="size-2 shrink-0 bg-highlight"
									/>
									<span>Why this Sprint?</span>
								</span>
								{whyOpen ? (
									<ChevronUpIcon
										className="size-4 text-muted-foreground"
										aria-hidden="true"
									/>
								) : (
									<ChevronDownIcon
										className="size-4 text-muted-foreground"
										aria-hidden="true"
									/>
								)}
							</CollapsibleTrigger>

							<CollapsibleContent className="border-t border-border px-5 py-4">
								<p className="text-sm/relaxed text-foreground">
									{sprint.whyThisSprint.summary}
								</p>
								{sprint.whyThisSprint.reasons.length > 1 ? (
									<ul className="mt-2 flex flex-col gap-1 text-xs/relaxed text-muted-foreground">
										{sprint.whyThisSprint.reasons.slice(1, 3).map((reason) => (
											<li key={reason}>· {reason}</li>
										))}
									</ul>
								) : null}
								<div className="mt-3">
									<AppLink
										href={LEARNER_ROUTES.skillMap}
										className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
									>
										<span>View My Skill Progress</span>
										<ArrowRightIcon className="size-4" aria-hidden="true" />
									</AppLink>
								</div>
							</CollapsibleContent>
						</Collapsible>
					) : null}
				</div>

				{/* D. RIGHT COLUMN: THIS WEEK (desktop sticky + stacked below agenda on mobile) */}
				<div className="min-w-0 lg:sticky lg:top-24">
					<SprintWeekSchedule
						days={sprint.days}
						selectedDate={selectedDay.calendarDate}
						todayDate={sprint.todayDate}
						plannedDaysCount={sprint.metrics.plannedDaysCount}
						totalPlannedMinutes={sprint.metrics.totalPlannedMinutes}
						onSelectDate={setSelectedDateOverride}
					/>
				</div>
			</div>

			{/* Modals for Edit Schedule (04) and Pause Preparation (05) */}
			{isActivePaid ? (
				<>
					<EditScheduleDialog
						open={editDialogOpen}
						onOpenChange={setEditDialogOpen}
						sprint={sprint}
					/>
					<PausePreparationDialog
						open={pauseDialogOpen}
						onOpenChange={setPauseDialogOpen}
						sprint={sprint}
					/>
				</>
			) : null}
		</div>
	);
}

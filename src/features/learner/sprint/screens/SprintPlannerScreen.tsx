"use client";

import {
	ArrowRightIcon,
	CalendarClockIcon,
	CalendarRangeIcon,
	CheckCircle2Icon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ClockIcon,
	FlameIcon,
	InfoIcon,
	LockIcon,
	MoonIcon,
	PauseCircleIcon,
	SlidersHorizontalIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { SprintDayView } from "@/api/contracts/learner/sprint";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import FocusedStudyLogDialog from "@/features/learner/sprint/components/FocusedStudyLogDialog";
import SprintDayStrip from "@/features/learner/sprint/components/SprintDayStrip";
import SprintSetupPanel from "@/features/learner/sprint/components/SprintSetupPanel";
import SprintTaskList from "@/features/learner/sprint/components/SprintTaskList";
import {
	useGenerateSprint,
	useSprintWeek,
} from "@/features/learner/sprint/hooks/use-sprint";
import { getDayTypeLabel } from "@/features/learner/sprint/lib/sprint-labels";
import {
	formatCalendarDate,
	formatIsoTimestampInDhaka,
	formatWeekDateRange,
} from "@/lib/dhaka-date";

function PauseDayNotice({ day }: { day: SprintDayView }) {
	const isPendingExtended =
		day.dayType === "extended_pause" && day.pauseStatus === "pending_approval";
	const isRejectedExtended =
		day.dayType === "extended_pause" && day.pauseStatus === "rejected";
	const isApprovedOrSelfPause =
		day.dayType === "exam_pause" ||
		day.dayType === "holiday_pause" ||
		(day.dayType === "extended_pause" && day.pauseStatus === "approved");

	return (
		<div className="flex flex-col gap-3 border bg-surface p-5 sm:p-6">
			<div className="flex items-start gap-3">
				{isPendingExtended ? (
					<ClockIcon
						className="mt-0.5 size-4 shrink-0 text-warning"
						aria-hidden="true"
					/>
				) : isApprovedOrSelfPause ? (
					<PauseCircleIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
				) : (
					<MoonIcon
						className="mt-0.5 size-4 shrink-0 text-muted-foreground"
						aria-hidden="true"
					/>
				)}
				<div className="flex flex-col gap-1">
					<p className="text-sm font-semibold text-foreground">
						{getDayTypeLabel(day.dayType, day.pauseStatus)}
					</p>
					{isPendingExtended ? (
						<p className="text-sm/relaxed text-muted-foreground">
							Your extended pause request for this date is awaiting Platform
							Admin review. Pending requests do not exclude days from
							Consistency or suspend skill freshness decay until approved.
						</p>
					) : isRejectedExtended ? (
						<p className="text-sm/relaxed text-muted-foreground">
							The extended pause request covering this date was not approved.
							This day does not receive approved-pause protection.
						</p>
					) : isApprovedOrSelfPause ? (
						<p className="text-sm/relaxed text-muted-foreground">
							Take the time you need. This pause day is excluded from
							Consistency calculations, suspends Skill Freshness decay, and
							preserves your Streak. Pass expiry remains unchanged.
						</p>
					) : (
						<p className="text-sm/relaxed text-muted-foreground">
							Recovery is built into sustainable preparation. This rest day is
							excluded from Consistency and keeps your Streak intact without
							requiring study activity.
						</p>
					)}
					{day.note ? (
						<p className="pt-1 text-xs text-muted-foreground">
							Note: {day.note}
						</p>
					) : null}
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-3 font-mono text-[11px] text-muted-foreground">
				<span>
					Consistency:{" "}
					<strong className="font-medium text-foreground">
						{day.excludedFromConsistency ? "Excluded" : "Standard"}
					</strong>
				</span>
				<span>
					Freshness decay:{" "}
					<strong className="font-medium text-foreground">
						{day.suspendsFreshnessDecay ? "Suspended" : "Active"}
					</strong>
				</span>
				<span>
					Pass expiry:{" "}
					<strong className="font-medium text-foreground">Unchanged</strong>
				</span>
			</div>
		</div>
	);
}

export default function SprintPlannerView() {
	const journey = useLearnerJourney();
	const [requestedWeek, setRequestedWeek] = useState<number | null>(null);
	const [selectedDateOverride, setSelectedDateOverride] = useState<
		string | null
	>(null);

	const enrollment = journey.data?.enrollment ?? null;
	const hasEnrollment = Boolean(enrollment);
	const sprintQuery = useSprintWeek(requestedWeek, hasEnrollment);
	const generateWeek = useGenerateSprint();

	if (journey.isPending || (hasEnrollment && sprintQuery.isPending)) {
		return <LoadingState label="Loading your weekly Sprint" />;
	}
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	if (!enrollment) {
		return (
			<div className="flex max-w-xl flex-col gap-5 py-4">
				<WorkspacePageHeader
					eyebrow="Preparation"
					title="Weekly Sprint"
					description="Select a Career Track and complete your free Skill Test first to build a personalized weekly Sprint."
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

	if (sprintQuery.isError || !sprintQuery.data) {
		return <ErrorState onRetry={() => sprintQuery.refetch()} />;
	}

	const sprint = sprintQuery.data;
	const isFree = sprint.accessState.accessTier === "free";
	const isExpired = sprint.accessState.isPassExpired;
	const isActivePaid = sprint.accessState.hasActivePaidPass;

	// Free learner gate — cannot initiate paid preparation activities
	if (isFree) {
		const pendingPayment = journey.data.subscription?.pendingPayment ?? null;
		return (
			<div className="flex flex-col gap-10">
				<WorkspacePageHeader
					eyebrow={`Preparation · ${sprint.careerTrackName}`}
					title="Personalized Weekly Sprint"
					description="Weekly Sprints turn your Skill-Gap Report into a structured Monday–Sunday preparation plan with built-in rest days and pause management."
				/>

				<div className="flex max-w-2xl flex-col gap-6 border bg-surface p-6 sm:p-8">
					<div className="flex items-start gap-3">
						<LockIcon
							className="mt-1 size-5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-1.5">
							<h2 className="text-lg font-semibold text-foreground">
								{pendingPayment
									? "Weekly Sprints unlock once payment is verified"
									: "Available with the 3-Month Pass"}
							</h2>
							<p className="text-sm/relaxed text-muted-foreground">
								{pendingPayment
									? `Your transaction ${pendingPayment.providerRef} is still pending verification. Paid preparation activates only after verification succeeds.`
									: "Free learners retain full access to Career Track selection, CV upload, one Skill Test, and their Skill-Gap Report. Upgrade to the 3-Month Pass to generate personalized weekly Sprints."}
							</p>
						</div>
					</div>

					<div className="flex flex-wrap gap-3">
						{pendingPayment ? (
							<Button asChild size="xl">
								<AppLink
									href={`${LEARNER_ROUTES.checkoutStatus}?paymentId=${encodeURIComponent(pendingPayment.id)}`}
								>
									Check Payment Status
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
						) : (
							<Button asChild size="xl">
								<AppLink href={LEARNER_ROUTES.checkout}>
									Select 3-Month Pass
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
						)}
						<Button asChild variant="outline" size="xl">
							<AppLink href={LEARNER_ROUTES.report}>
								View Skill-Gap Report
							</AppLink>
						</Button>
					</div>
				</div>
			</div>
		);
	}

	// Newly activated paid learner before first Sprint generation
	if (isActivePaid && !sprint.hasGeneratedPlan) {
		return (
			<div className="flex flex-col gap-10">
				<WorkspacePageHeader
					eyebrow={`Sprint setup · ${sprint.careerTrackName}`}
					title="Set up your personalized weekly Sprint"
					description="Confirm your study days, available time, and pace. We will generate Week 1 using your Skill-Gap Report without overwriting completed progress later."
				/>
				<SprintSetupPanel
					sprint={sprint}
					onGenerated={() => {
						setRequestedWeek(null);
						setSelectedDateOverride(null);
					}}
				/>
			</div>
		);
	}

	// Resolve selected day within the currently displayed Monday–Sunday week
	const weekDates = sprint.days.map((d) => d.calendarDate);
	const selectedDate =
		selectedDateOverride && weekDates.includes(selectedDateOverride)
			? selectedDateOverride
			: weekDates.includes(sprint.todayDate)
				? sprint.todayDate
				: (sprint.days.find((d) => d.dayType === "planned")?.calendarDate ??
					sprint.days[0]?.calendarDate ??
					sprint.todayDate);

	const selectedDay =
		sprint.days.find((d) => d.calendarDate === selectedDate) ?? sprint.days[0]!;

	const canGoPrev = sprint.week.sprintWeekNumber > 1;
	const canGoNext = sprint.week.sprintWeekNumber < sprint.maxNavigableWeek;
	const isTodaySelected = selectedDay.calendarDate === sprint.todayDate;
	const isWeekInPast = sprint.week.weekEndDate < sprint.todayDate;

	const handleWeekChange = (nextWeek: number | null) => {
		setRequestedWeek(nextWeek);
		setSelectedDateOverride(null);
	};

	const handleGenerateVisibleWeek = () => {
		if (generateWeek.isPending) return;
		generateWeek.mutate(
			{ weekNumber: sprint.week.sprintWeekNumber, regenerate: false },
			{
				onSuccess: () => {
					toast.success(
						`Week ${sprint.week.sprintWeekNumber} Sprint generated.`,
					);
				},
				onError: (error) => {
					toast.error(getErrorMessage(error));
				},
			},
		);
	};

	return (
		<div className="flex flex-col gap-8">
			<WorkspacePageHeader
				eyebrow={`Weekly Sprint · ${sprint.careerTrackName}`}
				title={
					<span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
						<span>Week {sprint.week.sprintWeekNumber}</span>
						<span className="font-mono text-base font-normal text-muted-foreground">
							{formatWeekDateRange(
								sprint.week.weekStartDate,
								sprint.week.weekEndDate,
							)}
						</span>
					</span>
				}
				description="Monday–Sunday preparation plan in Asia/Dhaka time, built from your Skill-Gap Report and saved pace."
				actions={
					<div className="flex flex-wrap gap-2.5">
						{isActivePaid ? (
							<Button asChild variant="outline" size="lg">
								<AppLink href={LEARNER_ROUTES.sprintSchedule}>
									<SlidersHorizontalIcon data-icon="inline-start" />
									Manage Schedule
								</AppLink>
							</Button>
						) : null}
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.sprintPauses}>
								<CalendarClockIcon data-icon="inline-start" />
								Rest Days &amp; Pauses
							</AppLink>
						</Button>
					</div>
				}
			/>

			{isExpired ? (
				<div
					role="status"
					className="flex flex-col gap-3 border border-warning/40 bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
				>
					<div className="text-sm/relaxed">
						<p className="font-medium text-foreground">
							Read-only Sprint history · 3-Month Pass expired
							{sprint.accessState.passExpiresAt
								? ` on ${formatIsoTimestampInDhaka(sprint.accessState.passExpiresAt)}`
								: ""}
						</p>
						<p className="text-muted-foreground">
							Your completed weekly plans, active days, and scores remain
							preserved. Renew your pass to plan new weeks.
						</p>
					</div>
					<Button asChild size="lg" className="shrink-0">
						<AppLink href={LEARNER_ROUTES.checkout}>
							Renew Preparation Access
						</AppLink>
					</Button>
				</div>
			) : null}

			{/* Week navigation bar */}
			<div className="flex flex-wrap items-center justify-between gap-3 border-y py-3">
				<div className="flex items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={!canGoPrev}
						onClick={() => handleWeekChange(sprint.week.sprintWeekNumber - 1)}
					>
						<ChevronLeftIcon data-icon="inline-start" />
						Previous Week
					</Button>
					<Button
						type="button"
						variant={sprint.week.isCurrentWeek ? "secondary" : "outline"}
						size="sm"
						disabled={sprint.week.isCurrentWeek && requestedWeek === null}
						onClick={() => handleWeekChange(null)}
					>
						This Week
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={!canGoNext}
						onClick={() => handleWeekChange(sprint.week.sprintWeekNumber + 1)}
					>
						Next Week
						<ChevronRightIcon data-icon="inline-end" />
					</Button>
				</div>
				<span className="font-mono text-xs text-muted-foreground">
					Timezone: {sprint.timezone} (Mon–Sun)
				</span>
			</div>

			{/* Compact single weekly completion summary strip */}
			<section
				aria-label="Weekly completion summary"
				className="flex flex-col gap-3 border bg-surface px-5 py-4"
			>
				<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
					<div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
						<span>
							<span className="text-muted-foreground">Sprint completion: </span>
							<strong className="font-mono font-semibold text-foreground">
								{sprint.metrics.completedTasksCount}/
								{sprint.metrics.totalTasksCount} tasks (
								{Math.round(sprint.metrics.taskCompletionRatePercent)}%)
							</strong>
						</span>
						<span>
							<span className="text-muted-foreground">Active days: </span>
							<strong className="font-mono font-semibold text-foreground">
								{sprint.metrics.activeDaysCount}
							</strong>
						</span>
						<span>
							<span className="text-muted-foreground">Duration: </span>
							<strong className="font-mono font-semibold text-foreground">
								{sprint.metrics.totalFocusedMinutes} /{" "}
								{sprint.metrics.totalPlannedMinutes} min
							</strong>
						</span>
					</div>

					<div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
						{sprint.streak.currentStreak > 0 ||
						sprint.streak.longestStreak > 0 ? (
							<span className="inline-flex items-center gap-1 font-mono text-foreground">
								<FlameIcon
									className="size-3.5 text-highlight-strong"
									aria-hidden="true"
								/>
								{sprint.streak.currentStreak}d streak
								<span className="text-muted-foreground">
									(best {sprint.streak.longestStreak}d)
								</span>
							</span>
						) : null}
						{sprint.scoringSummary.consistencyPercent !== null ? (
							<span>
								<span className="text-muted-foreground">Consistency: </span>
								<strong className="font-mono font-semibold text-foreground">
									{Math.round(sprint.scoringSummary.consistencyPercent)}%
								</strong>
							</span>
						) : null}
					</div>
				</div>
				<Progress
					value={sprint.metrics.taskCompletionRatePercent}
					aria-label="Weekly task completion progress"
					className="h-1.5"
				/>
			</section>

			{/* Monday–Sunday Day Selector */}
			<SprintDayStrip
				days={sprint.days}
				selectedDate={selectedDay.calendarDate}
				todayDate={sprint.todayDate}
				onSelect={setSelectedDateOverride}
			/>

			{/* Selected Day Task View */}
			<section
				aria-labelledby="selected-day-title"
				className="flex flex-col gap-5"
			>
				<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div className="flex flex-col gap-1">
						<div className="flex flex-wrap items-center gap-2">
							<h2
								id="selected-day-title"
								className="text-xl font-semibold text-foreground"
							>
								{selectedDay.dayName},{" "}
								{formatCalendarDate(selectedDay.calendarDate, {
									month: "short",
									day: "numeric",
								})}
							</h2>
							{isTodaySelected ? (
								<Badge className="h-5 px-2 font-mono text-[10px] uppercase">
									Today
								</Badge>
							) : null}
							{selectedDay.isActiveDay ? (
								<span className="inline-flex items-center gap-1 border border-success/35 bg-success/5 px-2 py-0.5 font-mono text-[11px] font-medium text-success">
									<CheckCircle2Icon className="size-3" aria-hidden="true" />
									Active day
								</span>
							) : (
								<span className="border bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
									{getDayTypeLabel(
										selectedDay.dayType,
										selectedDay.pauseStatus,
									)}
								</span>
							)}
						</div>
						<p className="font-mono text-xs text-muted-foreground">
							{selectedDay.plannedMinutes > 0
								? `${selectedDay.plannedMinutes} min planned`
								: "No planned duration"}
							{selectedDay.focusedMinutes > 0
								? ` · ${selectedDay.focusedMinutes} min focused`
								: ""}
							{" · "}
							Active day threshold: {sprint.activeDayMinMinutes} min
						</p>
					</div>

					{isActivePaid && isTodaySelected ? (
						<FocusedStudyLogDialog
							todayDate={sprint.todayDate}
							activeDayMinMinutes={sprint.activeDayMinMinutes}
						/>
					) : null}
				</div>

				{/* Show ungenerated week callout if active learner navigated to an upcoming ungenerated week */}
				{!sprint.hasPersistedDaysInWeek ? (
					<div className="flex flex-col gap-4 border bg-surface p-6">
						<div className="flex items-start gap-3">
							<CalendarRangeIcon
								className="mt-0.5 size-5 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<div className="flex flex-col gap-1">
								<p className="text-base font-semibold text-foreground">
									Week {sprint.week.sprintWeekNumber} has not been generated yet
								</p>
								<p className="text-sm/relaxed text-muted-foreground">
									{isExpired || isWeekInPast
										? "No preparation plan was recorded for this week."
										: "Generate this week's personalized Sprint using your saved study days, pace, and Skill Test priorities."}
								</p>
							</div>
						</div>
						{isActivePaid && !isWeekInPast ? (
							<Button
								type="button"
								size="xl"
								disabled={generateWeek.isPending}
								onClick={handleGenerateVisibleWeek}
								className="w-fit"
							>
								{generateWeek.isPending
									? "Generating…"
									: `Generate Week ${sprint.week.sprintWeekNumber} Sprint`}
							</Button>
						) : null}
					</div>
				) : (
					<>
						{selectedDay.dayType !== "planned" ? (
							<PauseDayNotice day={selectedDay} />
						) : null}

						{selectedDay.plannedTasks.length > 0 ? (
							<SprintTaskList
								tasks={selectedDay.plannedTasks}
								isReadOnly={!isActivePaid}
							/>
						) : selectedDay.dayType === "planned" ? (
							<p className="border-y py-6 text-sm text-muted-foreground">
								No tasks are scheduled for this day.
							</p>
						) : null}
					</>
				)}
			</section>

			{/* Personalization context & metric separation note */}
			<footer className="flex flex-col gap-3 border-t pt-6 text-xs/relaxed text-muted-foreground">
				<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
					<span className="font-mono uppercase tracking-wider text-foreground">
						Personalization
					</span>
					<span>
						Pace:{" "}
						<strong className="font-medium capitalize text-foreground">
							{sprint.schedulePreferences.preferredPace}
						</strong>
					</span>
					<span>
						Study days:{" "}
						<strong className="font-mono font-medium text-foreground">
							{sprint.schedulePreferences.weeklyStudyDays}/wk
						</strong>
					</span>
					{sprint.personalization.priorityWeakSkills.length > 0 ? (
						<span>
							Focus:{" "}
							<strong className="font-medium text-foreground">
								{sprint.personalization.priorityWeakSkills
									.slice(0, 3)
									.map((s) => s.name)
									.join(", ")}
							</strong>
						</span>
					) : null}
				</div>
				<p className="flex items-start gap-2">
					<InfoIcon
						className="mt-0.5 size-3.5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					Sprint completion, Active preparation days, Streak, Consistency,
					Mastery, XP, and Readiness Score are tracked separately. Career Quest
					missions, Chapter Checkpoints, Daily Quests, and Targeted Reviews sync
					directly with your Sprint; Peer and Professional Mock Interviews open
					in upcoming phases.
				</p>
			</footer>
		</div>
	);
}

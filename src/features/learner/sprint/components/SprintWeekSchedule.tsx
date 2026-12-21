"use client";

import {
	AlertCircleIcon,
	CheckIcon,
	CircleDotIcon,
	ClockIcon,
	MinusIcon,
	MoonIcon,
	PauseCircleIcon,
} from "lucide-react";
import type { SprintDayView } from "@/api/contracts/learner/sprint";
import {
	formatDurationCompact,
	ISO_WEEKDAY_ITEMS,
} from "@/features/learner/sprint/lib/sprint-schedule";
import { cn } from "@/lib/utils";

interface SprintWeekScheduleProps {
	days: SprintDayView[];
	selectedDate: string;
	todayDate: string;
	plannedDaysCount: number;
	totalPlannedMinutes: number;
	onSelectDate: (calendarDate: string) => void;
}

function DayStatusGlyph({
	day,
	isToday,
}: {
	day: SprintDayView;
	isToday: boolean;
}) {
	if (day.dayVisualState === "completed") {
		return (
			<CheckIcon
				className="size-4 stroke-[2.4] text-success"
				aria-label="Completed"
			/>
		);
	}
	if (day.dayVisualState === "rest") {
		return (
			<MoonIcon
				className="size-4 stroke-[1.8] text-primary/80"
				aria-label="Rest day"
			/>
		);
	}
	if (day.dayVisualState === "paused") {
		return (
			<PauseCircleIcon
				className="size-4 stroke-[1.8] text-primary"
				aria-label="Paused"
			/>
		);
	}
	if (day.dayVisualState === "pending_pause") {
		return (
			<ClockIcon
				className="size-4 stroke-[1.8] text-warning"
				aria-label="Pause pending approval"
			/>
		);
	}
	if (day.dayVisualState === "partial" && !isToday) {
		return (
			<CircleDotIcon
				className="size-4 stroke-[1.8] text-primary"
				aria-label="Partially completed"
			/>
		);
	}
	if (day.dayVisualState === "missed") {
		return (
			<AlertCircleIcon
				className="size-4 stroke-[1.75] text-muted-foreground"
				aria-label="Missed activities"
			/>
		);
	}
	if (day.dayVisualState === "past_unenrolled") {
		return (
			<MinusIcon
				className="size-4 stroke-[1.75] text-muted-foreground/50"
				aria-label="Before setup"
			/>
		);
	}
	return <span className="size-4" aria-hidden="true" />;
}

function getRowSummaryText(day: SprintDayView, isToday: boolean): string {
	if (isToday) {
		if (day.dayVisualState === "rest") return "Today · Rest day";
		if (day.dayVisualState === "paused") return `Today · ${day.daySummary}`;
		if (day.dayVisualState === "pending_pause") return "Today · Pause pending";
		return "Today";
	}
	if (day.dayVisualState === "past_unenrolled") {
		return day.daySummary || "Before setup";
	}
	return day.daySummary;
}

/**
 * Right-column "This week" interactive 7-day schedule matching 03-My-Weekly-Sprint.png.
 */
export function SprintWeekSchedule({
	days,
	selectedDate,
	todayDate,
	plannedDaysCount,
	totalPlannedMinutes,
	onSelectDate,
}: SprintWeekScheduleProps) {
	const dayWord = plannedDaysCount === 1 ? "day" : "days";

	return (
		<section
			aria-labelledby="this-week-heading"
			className="flex flex-col gap-3"
		>
			<div>
				<h2
					id="this-week-heading"
					className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
				>
					This week
				</h2>
				<p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
					{plannedDaysCount > 0
						? `${plannedDaysCount} ${dayWord} · ${formatDurationCompact(totalPlannedMinutes)}`
						: "No preparation days scheduled"}
				</p>
			</div>

			<div
				role="listbox"
				aria-label="Days in this weekly Sprint"
				className="divide-y divide-border border border-border bg-card"
			>
				{days.map((day) => {
					const shortDay =
						ISO_WEEKDAY_ITEMS.find((item) => item.value === day.dayOfWeek)
							?.short ?? day.dayName.slice(0, 3);
					const isSelected = day.calendarDate === selectedDate;
					const isToday = day.calendarDate === todayDate;
					const summaryText = getRowSummaryText(day, isToday);
					const showDuration =
						day.plannedMinutes > 0 &&
						day.dayVisualState !== "rest" &&
						day.dayVisualState !== "paused" &&
						day.dayVisualState !== "past_unenrolled";

					return (
						<button
							key={day.calendarDate}
							type="button"
							role="option"
							aria-selected={isSelected}
							aria-current={isToday ? "date" : undefined}
							onClick={() => onSelectDate(day.calendarDate)}
							className={cn(
								"flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm transition-colors outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
								isSelected
									? "border-l-[3px] border-l-primary bg-secondary/70 pl-[13px] dark:bg-surface-strong/75"
									: "hover:bg-surface/80",
							)}
						>
							<span className="flex w-5 shrink-0 items-center justify-center">
								<DayStatusGlyph day={day} isToday={isToday} />
							</span>

							<span className="w-9 shrink-0 font-bold text-foreground">
								{shortDay}
							</span>

							<span
								className={cn(
									"min-w-0 flex-1 truncate",
									isToday || isSelected
										? "font-medium text-foreground"
										: day.dayVisualState === "rest" ||
												day.dayVisualState === "paused" ||
												day.dayVisualState === "past_unenrolled"
											? "text-muted-foreground"
											: "text-foreground/90",
								)}
							>
								{summaryText}
							</span>

							{showDuration ? (
								<span className="shrink-0 text-sm text-muted-foreground tabular-nums">
									{formatDurationCompact(day.plannedMinutes)}
								</span>
							) : null}
						</button>
					);
				})}
			</div>
		</section>
	);
}

/**
 * Compact mobile day switcher placed directly above Today's preparation on small screens
 * so learners can switch days easily without scrolling past the agenda first.
 */
export function SprintMobileDayBar({
	days,
	selectedDate,
	todayDate,
	onSelectDate,
}: {
	days: SprintDayView[];
	selectedDate: string;
	todayDate: string;
	onSelectDate: (calendarDate: string) => void;
}) {
	return (
		<nav
			aria-label="Quick day selector"
			className="grid grid-cols-7 gap-1 border border-border bg-card p-1 lg:hidden"
		>
			{days.map((day) => {
				const shortDay =
					ISO_WEEKDAY_ITEMS.find((item) => item.value === day.dayOfWeek)
						?.short ?? day.dayName.slice(0, 3);
				const isSelected = day.calendarDate === selectedDate;
				const isToday = day.calendarDate === todayDate;

				return (
					<button
						key={day.calendarDate}
						type="button"
						aria-pressed={isSelected}
						aria-current={isToday ? "date" : undefined}
						aria-label={`${day.dayName}, ${day.daySummary}`}
						onClick={() => onSelectDate(day.calendarDate)}
						className={cn(
							"flex min-h-12 flex-col items-center justify-center gap-1 px-1 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
							isSelected
								? "bg-primary text-primary-foreground"
								: isToday
									? "bg-secondary/80 text-primary"
									: "text-foreground hover:bg-surface",
						)}
					>
						<span className="font-semibold">{shortDay}</span>
						<span
							aria-hidden="true"
							className={cn(
								"size-1.5 rounded-full",
								isSelected
									? "bg-primary-foreground"
									: day.dayVisualState === "completed"
										? "bg-success"
										: day.dayVisualState === "paused" ||
												day.dayVisualState === "pending_pause"
											? "bg-warning"
											: day.dayVisualState === "rest" ||
													day.dayVisualState === "past_unenrolled"
												? "bg-muted-foreground/35"
												: isToday
													? "bg-highlight"
													: "bg-primary/45",
							)}
						/>
					</button>
				);
			})}
		</nav>
	);
}

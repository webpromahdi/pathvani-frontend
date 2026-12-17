"use client";

import {
	CalendarOffIcon,
	CheckCircle2Icon,
	ClockIcon,
	MoonIcon,
	PauseCircleIcon,
} from "lucide-react";
import type { SprintDayView } from "@/api/contracts/learner/sprint";
import { getShortDayNameFromIsoWeekday } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

type SprintDayStripProps = {
	days: SprintDayView[];
	selectedDate: string;
	todayDate: string;
	onSelect: (calendarDate: string) => void;
};

function DayStatusMarker({ day }: { day: SprintDayView }) {
	if (day.isActiveDay) {
		return (
			<CheckCircle2Icon
				className="size-3.5 text-success"
				aria-label="Active day"
			/>
		);
	}
	if (
		day.dayType === "extended_pause" &&
		day.pauseStatus === "pending_approval"
	) {
		return (
			<ClockIcon
				className="size-3.5 text-warning"
				aria-label="Extended pause pending review"
			/>
		);
	}
	if (
		day.dayType === "exam_pause" ||
		day.dayType === "holiday_pause" ||
		(day.dayType === "extended_pause" && day.pauseStatus === "approved")
	) {
		return (
			<PauseCircleIcon
				className="size-3.5 text-primary"
				aria-label="Paused day"
			/>
		);
	}
	if (day.dayType === "rest") {
		return (
			<MoonIcon
				className="size-3.5 text-muted-foreground"
				aria-label="Rest day"
			/>
		);
	}
	if (day.totalTasksCount > 0) {
		return (
			<span className="font-mono text-[10px] text-muted-foreground">
				<span aria-hidden="true">
					{day.completedTasksCount}/{day.totalTasksCount}
				</span>
				<span className="sr-only">
					{day.completedTasksCount} of {day.totalTasksCount} tasks completed
				</span>
			</span>
		);
	}
	return (
		<CalendarOffIcon
			className="size-3.5 text-muted-foreground/50"
			aria-label="Unplanned"
		/>
	);
}

/** Responsive Monday–Sunday day selector adapting cleanly from 320px to desktop. */
export default function SprintDayStrip({
	days,
	selectedDate,
	todayDate,
	onSelect,
}: SprintDayStripProps) {
	return (
		<div
			role="tablist"
			aria-label="Select a day in this Sprint week"
			className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
		>
			<div className="grid min-w-[20.5rem] grid-cols-7 gap-px border bg-border">
				{days.map((day) => {
					const isSelected = day.calendarDate === selectedDate;
					const isToday = day.calendarDate === todayDate;
					const dateNumber = day.calendarDate.slice(8, 10);
					const shortName = getShortDayNameFromIsoWeekday(day.dayOfWeek);

					return (
						<button
							key={day.calendarDate}
							type="button"
							role="tab"
							aria-selected={isSelected}
							aria-label={`${day.dayName}, ${day.calendarDate}${isToday ? " (Today)" : ""}`}
							onClick={() => onSelect(day.calendarDate)}
							className={cn(
								"relative flex min-h-18 flex-col items-center justify-between gap-1.5 px-1.5 py-2.5 text-center transition-colors outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring sm:px-3 sm:py-3",
								isSelected
									? "bg-primary text-primary-foreground"
									: "bg-background text-foreground hover:bg-surface",
							)}
						>
							{isToday ? (
								<span
									aria-hidden="true"
									className={cn(
										"absolute top-0 inset-x-0 h-0.5",
										isSelected ? "bg-highlight" : "bg-primary",
									)}
								/>
							) : null}

							<span
								className={cn(
									"font-mono text-[10px] tracking-wider uppercase",
									isSelected
										? "text-primary-foreground/80"
										: "text-muted-foreground",
								)}
							>
								{shortName}
							</span>

							<span className="font-mono text-base font-semibold leading-none sm:text-lg">
								{dateNumber}
							</span>

							<span
								className={cn(
									"flex h-4 items-center justify-center",
									isSelected &&
										"[&_svg]:text-primary-foreground [&_span]:text-primary-foreground/85",
								)}
							>
								<DayStatusMarker day={day} />
							</span>
						</button>
					);
				})}
			</div>
		</div>
	);
}

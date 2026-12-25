"use client";

import type { WeeklyBarDayItem } from "@/features/learner/sprint/lib/sprint-schedule";
import { cn } from "@/lib/utils";

interface WeeklyCommitmentChartProps {
	days: readonly WeeklyBarDayItem[];
	maxDayMinutes: number;
}

/**
 * Dynamic 7-day weekly commitment bar chart reflecting actual selected daily
 * durations (including custom durations and per-day overrides) with visually
 * distinct rest days.
 */
export default function WeeklyCommitmentChart({
	days,
	maxDayMinutes,
}: WeeklyCommitmentChartProps) {
	const scaleMax = Math.max(75, maxDayMinutes);

	return (
		<div className="flex flex-col gap-3">
			<h3 className="text-sm font-bold tracking-tight text-foreground">
				Weekly schedule
			</h3>

			<ul
				aria-label="Weekly schedule by day"
				className="grid grid-cols-7 items-end gap-1.5 sm:gap-2"
			>
				{days.map((day) => {
					const heightPercent = day.isRest
						? 0
						: Math.min(
								100,
								Math.max(16, Math.round((day.minutes / scaleMax) * 100)),
							);

					return (
						<li
							key={day.day}
							aria-label={`${day.full}: ${day.isRest ? "Rest day" : `${day.minutes} minutes`}`}
							className="flex min-w-0 flex-col items-center gap-1.5"
						>
							<span
								aria-hidden="true"
								className={cn(
									"w-full truncate text-center text-[11px] leading-none tabular-nums",
									day.isRest
										? "font-medium text-muted-foreground"
										: "font-semibold text-foreground",
								)}
							>
								{day.durationLabel}
							</span>

							<div
								aria-hidden="true"
								className="flex h-16 w-full items-end justify-center"
							>
								{day.isRest ? (
									<div className="h-[3px] w-full bg-border dark:bg-input" />
								) : (
									<div
										className="w-full bg-primary transition-[height] duration-200 motion-reduce:transition-none"
										style={{ height: `${heightPercent}%` }}
									/>
								)}
							</div>

							<span
								aria-hidden="true"
								className={cn(
									"text-[11px] leading-none",
									day.isRest
										? "font-normal text-muted-foreground"
										: "font-medium text-foreground",
								)}
							>
								{day.short}
							</span>
						</li>
					);
				})}
			</ul>
		</div>
	);
}

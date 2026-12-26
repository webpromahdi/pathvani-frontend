"use client";

import { FlameIcon, RefreshCwIcon } from "lucide-react";
import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import type {
	DashboardWeeklyActivityModel,
	WeeklyActivityDayDatum,
} from "@/features/learner/overview/lib/dashboard-selectors";

const weeklyActivityChartConfig = {
	completedCount: {
		label: "Completed activities",
		color: "var(--primary)",
	},
} satisfies ChartConfig;

interface ChartBarDatum extends WeeklyActivityDayDatum {
	/** Visual bar value: real completed count, or a subtle marker height for rest/pause days with 0 completions. */
	barValue: number;
}

interface WeeklyActivityCardProps {
	model: DashboardWeeklyActivityModel | null;
	isLoading?: boolean;
	isError?: boolean;
	onRetry?: () => void;
}

function getBarFillColor(day: WeeklyActivityDayDatum): string {
	if (day.isToday && day.completedCount > 0) {
		return "var(--primary)";
	}
	if (day.completedCount > 0) {
		return "color-mix(in oklab, var(--primary) 32%, var(--card))";
	}
	if (day.kind === "paused") {
		return "color-mix(in oklab, var(--warning) 48%, var(--card))";
	}
	if (day.kind === "pending_pause") {
		return "color-mix(in oklab, var(--warning) 28%, var(--card))";
	}
	if (day.kind === "rest") {
		return "var(--border)";
	}
	return "transparent";
}

function WeeklyActivityTooltip({
	active,
	payload,
}: {
	active?: boolean;
	payload?: Array<{ payload?: ChartBarDatum }>;
}) {
	if (!active || !payload?.length) return null;
	const day = payload[0]?.payload;
	if (!day) return null;

	const activitySummary =
		day.kind === "rest"
			? day.completedCount > 0
				? `${day.completedCount} optional activit${day.completedCount === 1 ? "y" : "ies"} completed`
				: "No study activities required (excluded from Consistency)"
			: day.kind === "paused"
				? day.completedCount > 0
					? `${day.completedCount} optional activit${day.completedCount === 1 ? "y" : "ies"} completed`
					: "Paused · Streak and skill freshness protected"
				: day.kind === "future"
					? day.totalTasksCount > 0
						? `${day.totalTasksCount} activit${day.totalTasksCount === 1 ? "y" : "ies"} scheduled`
						: "Upcoming day"
					: day.kind === "before_setup"
						? "Before Sprint setup"
						: day.totalTasksCount > 0
							? `${day.completedCount} of ${day.totalTasksCount} activities completed`
							: `${day.completedCount} activit${day.completedCount === 1 ? "y" : "ies"} completed`;

	return (
		<div className="min-w-44 border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
			<div className="flex items-center justify-between gap-3">
				<span className="font-semibold text-foreground">
					{day.fullDateLabel}
				</span>
			</div>
			<p className="mt-0.5 text-[11px] font-medium text-primary">
				{day.statusLabel}
			</p>
			<p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
				{activitySummary}
			</p>
			{day.focusedMinutes > 0 ? (
				<p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
					{day.focusedMinutes} min focused
				</p>
			) : null}
		</div>
	);
}

/**
 * Weekly Activity bar chart (Monday–Sunday in Asia/Dhaka) showing completed
 * activities, study streak, and distinct visual treatment for today, rest days,
 * approved pauses, and upcoming dates.
 */
export default function WeeklyActivityCard({
	model,
	isLoading = false,
	isError = false,
	onRetry,
}: WeeklyActivityCardProps) {
	if (isLoading) {
		return (
			<section
				aria-label="Loading Weekly activity"
				className="flex flex-col border border-border bg-card p-5 sm:p-6"
			>
				<div className="flex items-start justify-between gap-3">
					<div className="flex flex-col gap-1.5">
						<Skeleton className="h-5 w-36" />
						<Skeleton className="h-3.5 w-28" />
					</div>
					<Skeleton className="h-6 w-24" />
				</div>
				<div className="mt-6 grid h-36 grid-cols-7 items-end gap-2">
					<Skeleton className="h-14 w-full" />
					<Skeleton className="h-24 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-32 w-full" />
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-2 w-full" />
				</div>
			</section>
		);
	}

	if (isError || !model) {
		return (
			<section
				aria-labelledby="weekly-activity-error-title"
				className="flex flex-col gap-3 border border-border bg-card p-5 sm:p-6"
			>
				<h2
					id="weekly-activity-error-title"
					className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
				>
					Weekly activity
				</h2>
				<p className="text-sm text-muted-foreground">
					Could not load your weekly Sprint activity right now.
				</p>
				{onRetry ? (
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={onRetry}
						className="w-fit"
					>
						<RefreshCwIcon className="size-3.5" aria-hidden="true" />
						Retry
					</Button>
				) : null}
			</section>
		);
	}

	const maxCompleted = Math.max(1, ...model.days.map((d) => d.completedCount));
	const markerHeight = Math.max(0.14, maxCompleted * 0.08);
	const yDomainMax = Math.max(4, Math.ceil(maxCompleted * 1.18));

	const chartData: ChartBarDatum[] = model.days.map((day) => ({
		...day,
		barValue:
			day.completedCount > 0
				? day.completedCount
				: day.kind === "rest" ||
						day.kind === "paused" ||
						day.kind === "pending_pause"
					? markerHeight
					: 0,
	}));

	const todayShortDay = model.days.find((d) => d.isToday)?.shortDay ?? null;

	const streakLabel = model.isReadOnly
		? `Best: ${model.longestStreak}d streak`
		: `${model.currentStreak}-day streak`;

	return (
		<section
			aria-labelledby="weekly-activity-heading"
			className="flex flex-col border border-border bg-card"
		>
			<div className="flex items-start justify-between gap-3 px-5 pt-5 pb-1 sm:px-6">
				<div className="min-w-0">
					<h2
						id="weekly-activity-heading"
						className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
					>
						Weekly activity
					</h2>
					<p className="mt-0.5 text-xs text-muted-foreground sm:text-[13px]">
						{model.isReadOnly
							? `Week ${model.weekNumber} · Historical activities`
							: "Completed activities"}
					</p>
				</div>

				<span className="inline-flex shrink-0 items-center gap-1.5 border border-warning/25 bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning tabular-nums">
					<FlameIcon className="size-3.5 shrink-0" aria-hidden="true" />
					<span className="sr-only">
						{model.isReadOnly
							? "Longest study streak: "
							: "Current study streak: "}
					</span>
					<span>{streakLabel}</span>
				</span>
			</div>

			<div className="px-3 pt-2 pb-4 sm:px-4">
				<ChartContainer
					config={weeklyActivityChartConfig}
					initialDimension={{ width: 340, height: 184 }}
					className="aspect-auto h-[184px] w-full"
				>
					<BarChart
						data={chartData}
						margin={{ top: 22, right: 6, left: 6, bottom: 4 }}
						barCategoryGap="20%"
						accessibilityLayer
					>
						<XAxis
							dataKey="shortDay"
							tickLine={false}
							axisLine={{ stroke: "var(--border)" }}
							tickMargin={8}
							tick={(props) => {
								const x = Number(props.x ?? 0);
								const y = Number(props.y ?? 0);
								const value = String(props.payload?.value ?? "");
								const isTodayTick = value === todayShortDay;
								return (
									<text
										x={x}
										y={y + 12}
										textAnchor="middle"
										fontSize={12}
										fontWeight={isTodayTick ? 700 : 500}
										fill={
											isTodayTick ? "var(--primary)" : "var(--muted-foreground)"
										}
									>
										{value}
									</text>
								);
							}}
						/>
						<YAxis hide domain={[0, yDomainMax]} />
						<ChartTooltip
							cursor={{ fill: "var(--surface)", opacity: 0.7 }}
							content={<WeeklyActivityTooltip />}
						/>
						<Bar
							dataKey="barValue"
							maxBarSize={42}
							radius={0}
							isAnimationActive={false}
						>
							{chartData.map((day) => (
								<Cell key={day.calendarDate} fill={getBarFillColor(day)} />
							))}
							<LabelList
								dataKey="completedCount"
								position="top"
								offset={7}
								formatter={(value) =>
									typeof value === "number" && value > 0 ? String(value) : ""
								}
								className="fill-foreground text-xs font-semibold tabular-nums"
							/>
						</Bar>
					</BarChart>
				</ChartContainer>

				{model.hasRestDays || model.hasPausedDays ? (
					<div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/70 px-2 pt-3 text-[11px] text-muted-foreground">
						<span className="inline-flex items-center gap-1.5">
							<span aria-hidden="true" className="size-2 shrink-0 bg-primary" />
							Today
						</span>
						<span className="inline-flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="size-2 shrink-0"
								style={{
									backgroundColor:
										"color-mix(in oklab, var(--primary) 32%, var(--card))",
								}}
							/>
							Completed
						</span>
						{model.hasRestDays ? (
							<span className="inline-flex items-center gap-1.5">
								<span
									aria-hidden="true"
									className="size-2 shrink-0 bg-border"
								/>
								Rest day
							</span>
						) : null}
						{model.hasPausedDays ? (
							<span className="inline-flex items-center gap-1.5">
								<span
									aria-hidden="true"
									className="size-2 shrink-0"
									style={{
										backgroundColor:
											"color-mix(in oklab, var(--warning) 48%, var(--card))",
									}}
								/>
								Approved pause
							</span>
						) : null}
					</div>
				) : null}
			</div>

			{/* Accessible data table for screen readers */}
			<table className="sr-only">
				<caption>
					Weekly completed activities (Monday to Sunday, Bangladesh time)
				</caption>
				<thead>
					<tr>
						<th scope="col">Day</th>
						<th scope="col">Status</th>
						<th scope="col">Completed activities</th>
						<th scope="col">Focused minutes</th>
					</tr>
				</thead>
				<tbody>
					{model.days.map((day) => (
						<tr key={day.calendarDate}>
							<th scope="row">{day.fullDateLabel}</th>
							<td>{day.statusLabel}</td>
							<td>
								{day.completedCount} of {day.totalTasksCount}
							</td>
							<td>{day.focusedMinutes} min</td>
						</tr>
					))}
				</tbody>
			</table>
		</section>
	);
}

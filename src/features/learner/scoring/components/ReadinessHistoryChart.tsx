"use client";

import { useState } from "react";
import {
	Area,
	AreaChart,
	CartesianGrid,
	Line,
	LineChart,
	ReferenceLine,
	XAxis,
	YAxis,
} from "recharts";
import type { DailyScoreSnapshot } from "@/api/contracts/learner/scoring";
import {
	type ChartConfig,
	ChartContainer,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { formatShortMonthDay } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

const scoreChartConfig = {
	preMentorScore: {
		label: "Pre-Mentor Score (/60)",
		color: "var(--chart-1)",
	},
	readinessScore: {
		label: "Readiness Score (/100)",
		color: "var(--chart-3)",
	},
} satisfies ChartConfig;

const componentChartConfig = {
	mastery: {
		label: "Mastery (0–100)",
		color: "var(--chart-1)",
	},
	consistency: {
		label: "Consistency (0–100)",
		color: "var(--chart-2)",
	},
} satisfies ChartConfig;

export default function ReadinessHistoryChart({
	history,
	isCompleteReadiness,
	mockThreshold,
}: {
	history: DailyScoreSnapshot[];
	isCompleteReadiness: boolean;
	mockThreshold: number;
}) {
	const [view, setView] = useState<"score" | "components">("score");

	if (history.length === 0) {
		return (
			<div className="border-y bg-surface/60 px-5 py-10 text-center">
				<p className="text-sm font-medium text-foreground">
					No daily score history recorded yet
				</p>
				<p className="mx-auto mt-1 max-w-md text-xs/relaxed text-muted-foreground">
					Score trends appear once you complete independent Career Quest
					assessments and active preparation days. Historical data is never
					fabricated for new learners.
				</p>
			</div>
		);
	}

	const data = history.map((entry) => ({
		date: formatShortMonthDay(entry.calendarDate),
		calendarDate: entry.calendarDate,
		preMentorScore: Number(entry.preMentorScore.toFixed(2)),
		readinessScore:
			entry.readinessScore !== null
				? Number(entry.readinessScore.toFixed(2))
				: null,
		mastery: Number(entry.mastery.toFixed(1)),
		consistency: Number(entry.consistency.toFixed(1)),
	}));

	return (
		<figure className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="text-sm font-semibold text-foreground">
						{view === "score"
							? isCompleteReadiness
								? "Readiness & Pre-Mentor Score Trend"
								: "Pre-Mentor Score History (out of 60)"
							: "Practice Component Trends (0–100 scale)"}
					</p>
					<p className="text-xs text-muted-foreground">
						{view === "score"
							? "Separate chart scale for weighted score points."
							: "Raw Mastery (75% internal) and Consistency (25% internal) on 0–100 scale."}
					</p>
				</div>

				<fieldset
					aria-label="Chart metric scale"
					className="inline-flex border bg-surface p-0.5 font-mono text-xs"
				>
					<button
						type="button"
						onClick={() => setView("score")}
						className={cn(
							"px-2.5 py-1 transition-colors",
							view === "score"
								? "bg-primary text-primary-foreground"
								: "text-muted-foreground hover:text-foreground",
						)}
					>
						Score Points
					</button>
					<button
						type="button"
						onClick={() => setView("components")}
						className={cn(
							"px-2.5 py-1 transition-colors",
							view === "components"
								? "bg-primary text-primary-foreground"
								: "text-muted-foreground hover:text-foreground",
						)}
					>
						Mastery &amp; Consistency
					</button>
				</fieldset>
			</div>

			{view === "score" ? (
				<ChartContainer config={scoreChartConfig} className="h-[240px] w-full">
					<AreaChart
						data={data}
						margin={{ left: 0, right: 12, top: 10, bottom: 0 }}
						accessibilityLayer
					>
						<CartesianGrid vertical={false} strokeDasharray="2 4" />
						<XAxis
							dataKey="date"
							tickLine={false}
							axisLine={false}
							fontSize={11}
						/>
						<YAxis
							domain={[0, isCompleteReadiness ? 100 : 60]}
							ticks={
								isCompleteReadiness ? [0, 25, 50, 75, 100] : [0, 15, 30, 45, 60]
							}
							tickLine={false}
							axisLine={false}
							fontSize={11}
							width={36}
						/>
						<ChartTooltip content={<ChartTooltipContent />} />
						<ChartLegend content={<ChartLegendContent />} />
						<ReferenceLine
							y={mockThreshold}
							stroke="var(--highlight)"
							strokeDasharray="4 4"
						/>
						<Area
							type="monotone"
							dataKey="preMentorScore"
							stroke="var(--color-preMentorScore)"
							fill="var(--color-preMentorScore)"
							fillOpacity={0.12}
							strokeWidth={2}
						/>
						{isCompleteReadiness ? (
							<Area
								type="monotone"
								dataKey="readinessScore"
								stroke="var(--color-readinessScore)"
								fill="var(--color-readinessScore)"
								fillOpacity={0.08}
								strokeWidth={2}
								connectNulls
							/>
						) : null}
					</AreaChart>
				</ChartContainer>
			) : (
				<ChartContainer
					config={componentChartConfig}
					className="h-[240px] w-full"
				>
					<LineChart
						data={data}
						margin={{ left: 0, right: 12, top: 10, bottom: 0 }}
						accessibilityLayer
					>
						<CartesianGrid vertical={false} strokeDasharray="2 4" />
						<XAxis
							dataKey="date"
							tickLine={false}
							axisLine={false}
							fontSize={11}
						/>
						<YAxis
							domain={[0, 100]}
							ticks={[0, 25, 50, 75, 100]}
							tickLine={false}
							axisLine={false}
							fontSize={11}
							width={36}
						/>
						<ChartTooltip content={<ChartTooltipContent />} />
						<ChartLegend content={<ChartLegendContent />} />
						<Line
							type="monotone"
							dataKey="mastery"
							stroke="var(--color-mastery)"
							strokeWidth={2}
							dot={{ r: 3 }}
						/>
						<Line
							type="monotone"
							dataKey="consistency"
							stroke="var(--color-consistency)"
							strokeWidth={2}
							dot={{ r: 3 }}
						/>
					</LineChart>
				</ChartContainer>
			)}

			<table className="sr-only">
				<caption>Daily score snapshot history</caption>
				<thead>
					<tr>
						<th scope="col">Date</th>
						<th scope="col">Pre-Mentor Score</th>
						<th scope="col">Readiness Score</th>
						<th scope="col">Mastery</th>
						<th scope="col">Consistency</th>
					</tr>
				</thead>
				<tbody>
					{data.map((row) => (
						<tr key={row.calendarDate}>
							<th scope="row">{row.calendarDate}</th>
							<td>{row.preMentorScore}</td>
							<td>{row.readinessScore ?? "Pending"}</td>
							<td>{row.mastery}</td>
							<td>{row.consistency}</td>
						</tr>
					))}
				</tbody>
			</table>
		</figure>
	);
}

"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import {
	type ChartConfig,
	ChartContainer,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type { AdminBatchRecord } from "@/features/admin/data/types";

type BatchProgressMetric = "heatmap" | "chapters" | "readiness";

const chapterChartConfig = {
	completionRate: {
		label: "Chapter Completion (%)",
		color: "var(--chart-1)",
	},
	checkpointPassRate: {
		label: "Checkpoint Pass (%)",
		color: "var(--chart-2)",
	},
} satisfies ChartConfig;

const readinessChartConfig = {
	learners: {
		label: "Learners",
		color: "var(--chart-1)",
	},
} satisfies ChartConfig;

function heatCellClass(count: number, max: number) {
	if (max <= 0 || count === 0) return "bg-surface text-muted-foreground";
	const ratio = count / max;
	if (ratio >= 0.75) return "bg-primary text-primary-foreground font-semibold";
	if (ratio >= 0.45) return "bg-primary/65 text-primary-foreground font-medium";
	if (ratio >= 0.22) return "bg-primary/25 text-foreground font-medium";
	return "bg-secondary text-foreground";
}

export default function BatchProgressCharts({
	batch,
}: {
	batch: AdminBatchRecord;
}) {
	const [metric, setMetric] = useState<BatchProgressMetric>("heatmap");

	const maxHeat = Math.max(
		1,
		...batch.skillGapHeatmap.flatMap((r) => [
			r.needsImprovement,
			r.developing,
			r.proficient,
			r.mastered,
		]),
	);

	return (
		<div className="border border-border bg-card p-5">
			<div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="text-base font-bold text-foreground">
						{metric === "heatmap"
							? "Skill-Gap Heatmap"
							: metric === "chapters"
								? "Career Quest Chapter Completion"
								: "Readiness Score Distribution"}
					</h2>
					<p className="mt-0.5 text-xs text-muted-foreground">
						{metric === "heatmap"
							? "Learner counts across skill proficiency tiers for this batch."
							: metric === "chapters"
								? "Mission completion vs independent Chapter Checkpoint pass rates."
								: "Pre-Mentor and verified Readiness bands (51/60 unlocks Pro Interviews)."}
					</p>
				</div>

				<Select
					value={metric}
					onValueChange={(v) => setMetric(v as BatchProgressMetric)}
				>
					<SelectTrigger
						aria-label="Select batch progress visualization"
						className="h-9 w-full text-xs sm:w-64"
					>
						<SelectValue />
					</SelectTrigger>
					<SelectContent position="popper" align="end">
						<SelectItem value="heatmap">Skill-Gap Heatmap</SelectItem>
						<SelectItem value="chapters">
							Career Quest Chapter Completion
						</SelectItem>
						<SelectItem value="readiness">Readiness Distribution</SelectItem>
					</SelectContent>
				</Select>
			</div>

			{metric === "heatmap" ? (
				<div className="overflow-x-auto">
					<table className="w-full border-collapse text-xs">
						<thead>
							<tr className="border-b border-border text-left font-mono text-[11px] text-muted-foreground uppercase">
								<th scope="col" className="py-2.5 pr-4 font-medium">
									Skill
								</th>
								<th scope="col" className="px-2 py-2.5 text-center font-medium">
									Needs Improvement
								</th>
								<th scope="col" className="px-2 py-2.5 text-center font-medium">
									Developing
								</th>
								<th scope="col" className="px-2 py-2.5 text-center font-medium">
									Proficient
								</th>
								<th scope="col" className="px-2 py-2.5 text-center font-medium">
									Mastered
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border">
							{batch.skillGapHeatmap.map((row) => (
								<tr key={row.skillName}>
									<th
										scope="row"
										className="py-2.5 pr-4 text-left font-medium text-foreground"
									>
										{row.skillName}
									</th>
									<td className="p-1">
										<div
											className={`flex h-10 items-center justify-center font-mono tabular-nums ${heatCellClass(row.needsImprovement, maxHeat)}`}
										>
											{row.needsImprovement}
										</div>
									</td>
									<td className="p-1">
										<div
											className={`flex h-10 items-center justify-center font-mono tabular-nums ${heatCellClass(row.developing, maxHeat)}`}
										>
											{row.developing}
										</div>
									</td>
									<td className="p-1">
										<div
											className={`flex h-10 items-center justify-center font-mono tabular-nums ${heatCellClass(row.proficient, maxHeat)}`}
										>
											{row.proficient}
										</div>
									</td>
									<td className="p-1">
										<div
											className={`flex h-10 items-center justify-center font-mono tabular-nums ${heatCellClass(row.mastered, maxHeat)}`}
										>
											{row.mastered}
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			) : metric === "chapters" ? (
				<ChartContainer
					config={chapterChartConfig}
					className="h-[260px] w-full"
				>
					<BarChart
						data={batch.chapterCompletion}
						margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
						accessibilityLayer
					>
						<CartesianGrid vertical={false} strokeDasharray="2 4" />
						<XAxis
							dataKey="chapter"
							tickLine={false}
							axisLine={false}
							fontSize={11}
						/>
						<YAxis
							domain={[0, 100]}
							tickLine={false}
							axisLine={false}
							fontSize={11}
							width={40}
						/>
						<ChartTooltip content={<ChartTooltipContent />} />
						<ChartLegend content={<ChartLegendContent />} />
						<Bar
							dataKey="completionRate"
							fill="var(--color-completionRate)"
							radius={0}
						/>
						<Bar
							dataKey="checkpointPassRate"
							fill="var(--color-checkpointPassRate)"
							radius={0}
						/>
					</BarChart>
				</ChartContainer>
			) : (
				<ChartContainer
					config={readinessChartConfig}
					className="h-[260px] w-full"
				>
					<BarChart
						data={batch.readinessDistribution}
						margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
						accessibilityLayer
					>
						<CartesianGrid vertical={false} strokeDasharray="2 4" />
						<XAxis
							dataKey="band"
							tickLine={false}
							axisLine={false}
							fontSize={11}
						/>
						<YAxis
							allowDecimals={false}
							tickLine={false}
							axisLine={false}
							fontSize={11}
							width={40}
						/>
						<ChartTooltip content={<ChartTooltipContent />} />
						<Bar dataKey="learners" radius={0} barSize={36}>
							{batch.readinessDistribution.map((entry) => (
								<Cell
									key={entry.band}
									fill={
										entry.isProEligibleBand
											? "var(--chart-3)"
											: "var(--chart-1)"
									}
								/>
							))}
						</Bar>
					</BarChart>
				</ChartContainer>
			)}
		</div>
	);
}

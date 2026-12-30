"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import {
	useAdminBatchCareerQuest,
	useAdminBatchHeatmap,
	useAdminBatchReadiness,
} from "@/features/admin/shared/hooks/use-admin-queries";

type BatchProgressMetric = "heatmap" | "chapters" | "readiness";

const questChartConfig = {
	passRatePercent: {
		label: "Pass Rate (%)",
		color: "var(--chart-1)",
	},
	averageScore: {
		label: "Average Score (%)",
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

export default function BatchProgressCharts({ batchId }: { batchId: string }) {
	const [metric, setMetric] = useState<BatchProgressMetric>("heatmap");

	const heatmapQuery = useAdminBatchHeatmap(batchId);
	const questQuery = useAdminBatchCareerQuest(batchId);
	const readinessQuery = useAdminBatchReadiness(batchId);

	const heatmapRows = heatmapQuery.data?.skills ?? [];
	const maxHeat = Math.max(
		1,
		...heatmapRows.flatMap((r) => [
			r.statusCounts.needs_improvement,
			r.statusCounts.developing,
			r.statusCounts.proficient,
			r.statusCounts.mastered,
		]),
	);

	const questData = Object.entries(questQuery.data?.byMissionType ?? {}).map(
		([type, stats]) => ({
			missionType: type.replace(/_/g, " "),
			passRatePercent: stats.passRatePercent,
			averageScore: stats.averageScore,
		}),
	);

	const readinessBuckets = (readinessQuery.data?.preMentorBuckets ?? []).map(
		(bucket) => ({
			band: bucket.label,
			learners: bucket.count,
			isProEligibleBand:
				bucket.min >=
				(readinessQuery.data?.thresholds.mockInterviewMinPreMentorScore ?? 51),
		}),
	);

	return (
		<div className="border border-border bg-card p-5">
			<div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="text-base font-bold text-foreground">
						{metric === "heatmap"
							? "Skill-Gap Heatmap"
							: metric === "chapters"
								? "Career Quest Performance by Mission Type"
								: "Pre-Mentor Readiness Score Distribution"}
					</h2>
					<p className="mt-0.5 text-xs text-muted-foreground">
						{metric === "heatmap"
							? "Learner counts across skill proficiency tiers for this batch."
							: metric === "chapters"
								? "Pass rates and average scores across Quest Missions, Checkpoints, Daily Quests, and Reviews."
								: "Pre-Mentor Readiness bands (51/60 unlocks Professional Mock Interviews)."}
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
						<SelectItem value="chapters">Career Quest Performance</SelectItem>
						<SelectItem value="readiness">Readiness Distribution</SelectItem>
					</SelectContent>
				</Select>
			</div>

			{metric === "heatmap" ? (
				heatmapQuery.isLoading ? (
					<LoadingState label="Loading skill-gap heatmap..." />
				) : heatmapQuery.isError ? (
					<ErrorState
						title="Failed to load skill-gap heatmap"
						description={getErrorMessage(heatmapQuery.error)}
						onRetry={() => void heatmapQuery.refetch()}
					/>
				) : heatmapRows.length === 0 ? (
					<p className="py-8 text-center text-xs text-muted-foreground">
						No track skills or assessed learners recorded for this batch yet.
					</p>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full border-collapse text-xs">
							<thead>
								<tr className="border-b border-border text-left font-mono text-[11px] text-muted-foreground uppercase">
									<th scope="col" className="py-2.5 pr-4 font-medium">
										Skill
									</th>
									<th
										scope="col"
										className="px-2 py-2.5 text-center font-medium"
									>
										Needs Improvement
									</th>
									<th
										scope="col"
										className="px-2 py-2.5 text-center font-medium"
									>
										Developing
									</th>
									<th
										scope="col"
										className="px-2 py-2.5 text-center font-medium"
									>
										Proficient
									</th>
									<th
										scope="col"
										className="px-2 py-2.5 text-center font-medium"
									>
										Mastered
									</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border">
								{heatmapRows.map((row) => (
									<tr key={row.skillNodeId}>
										<th
											scope="row"
											className="py-2.5 pr-4 text-left font-medium text-foreground"
										>
											{row.name}
										</th>
										<td className="p-1">
											<div
												className={`flex h-10 items-center justify-center font-mono tabular-nums ${heatCellClass(row.statusCounts.needs_improvement, maxHeat)}`}
											>
												{row.statusCounts.needs_improvement}
											</div>
										</td>
										<td className="p-1">
											<div
												className={`flex h-10 items-center justify-center font-mono tabular-nums ${heatCellClass(row.statusCounts.developing, maxHeat)}`}
											>
												{row.statusCounts.developing}
											</div>
										</td>
										<td className="p-1">
											<div
												className={`flex h-10 items-center justify-center font-mono tabular-nums ${heatCellClass(row.statusCounts.proficient, maxHeat)}`}
											>
												{row.statusCounts.proficient}
											</div>
										</td>
										<td className="p-1">
											<div
												className={`flex h-10 items-center justify-center font-mono tabular-nums ${heatCellClass(row.statusCounts.mastered, maxHeat)}`}
											>
												{row.statusCounts.mastered}
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)
			) : metric === "chapters" ? (
				questQuery.isLoading ? (
					<LoadingState label="Loading Career Quest analytics..." />
				) : questQuery.isError ? (
					<ErrorState
						title="Failed to load Career Quest progress"
						description={getErrorMessage(questQuery.error)}
						onRetry={() => void questQuery.refetch()}
					/>
				) : questData.length === 0 ? (
					<p className="py-8 text-center text-xs text-muted-foreground">
						No evaluated Career Quest attempts recorded for this batch yet.
					</p>
				) : (
					<ChartContainer
						config={questChartConfig}
						className="h-[260px] w-full"
					>
						<BarChart
							data={questData}
							margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
							accessibilityLayer
						>
							<CartesianGrid vertical={false} strokeDasharray="2 4" />
							<XAxis
								dataKey="missionType"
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
								dataKey="passRatePercent"
								fill="var(--color-passRatePercent)"
								radius={0}
							/>
							<Bar
								dataKey="averageScore"
								fill="var(--color-averageScore)"
								radius={0}
							/>
						</BarChart>
					</ChartContainer>
				)
			) : readinessQuery.isLoading ? (
				<LoadingState label="Loading readiness distribution..." />
			) : readinessQuery.isError ? (
				<ErrorState
					title="Failed to load readiness distribution"
					description={getErrorMessage(readinessQuery.error)}
					onRetry={() => void readinessQuery.refetch()}
				/>
			) : (
				<ChartContainer
					config={readinessChartConfig}
					className="h-[260px] w-full"
				>
					<BarChart
						data={readinessBuckets}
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
							{readinessBuckets.map((entry) => (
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

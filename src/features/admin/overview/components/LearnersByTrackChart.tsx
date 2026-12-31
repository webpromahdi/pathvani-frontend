"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, Cell, XAxis, YAxis } from "recharts";
import type { AdminTrackLearnerStats } from "@/api/contracts/admin";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { ADMIN_ROUTES } from "@/config/routes";

const trackChartConfig = {
	learners: {
		label: "Active paid learners",
		color: "var(--chart-1)",
	},
} satisfies ChartConfig;

interface LearnersByTrackChartProps {
	tracks: AdminTrackLearnerStats[];
	selectedTrackId: string;
}

export default function LearnersByTrackChart({
	tracks,
	selectedTrackId,
}: LearnersByTrackChartProps) {
	const router = useRouter();
	const data = tracks
		.filter((t) => t.isActive)
		.map((t) => ({
			id: t.careerTrackId,
			name: t.name,
			learners: t.activePaidLearners,
			learnersLabel: t.activePaidLearners.toLocaleString(),
		}));

	if (data.length === 0) {
		return (
			<div className="flex h-[224px] items-center justify-center border border-dashed border-border text-xs text-muted-foreground">
				No active Career Tracks found.
			</div>
		);
	}

	return (
		<figure className="flex flex-col">
			<ChartContainer config={trackChartConfig} className="h-[224px] w-full">
				<BarChart
					data={data}
					layout="vertical"
					margin={{ top: 4, right: 8, left: 0, bottom: 4 }}
					barCategoryGap="24%"
					accessibilityLayer
				>
					<XAxis type="number" hide domain={[0, "dataMax"]} />
					<YAxis
						yAxisId="left"
						type="category"
						dataKey="name"
						width={136}
						tickLine={false}
						axisLine={false}
						tick={{ fontSize: 12, fill: "var(--foreground)" }}
					/>
					<YAxis
						yAxisId="right"
						orientation="right"
						type="category"
						dataKey="learnersLabel"
						width={44}
						tickLine={false}
						axisLine={false}
						tick={{
							fontSize: 12,
							fontWeight: 700,
							fill: "var(--foreground)",
							fontFamily: "var(--font-mono)",
						}}
					/>
					<ChartTooltip
						cursor={{ fill: "var(--muted)", fillOpacity: 0.45 }}
						content={<ChartTooltipContent hideLabel />}
					/>
					<Bar
						yAxisId="left"
						dataKey="learners"
						radius={0}
						barSize={19}
						className="cursor-pointer"
						onClick={(entry) => {
							const trackId =
								typeof entry?.id === "string"
									? entry.id
									: typeof entry?.payload?.id === "string"
										? entry.payload.id
										: null;
							if (trackId) {
								router.push(
									`${ADMIN_ROUTES.users}?tab=learners&track=${encodeURIComponent(trackId)}`,
								);
							}
						}}
					>
						{data.map((entry) => {
							const isDimmed =
								selectedTrackId !== "all" && selectedTrackId !== entry.id;
							return (
								<Cell
									key={entry.id}
									fill="var(--color-learners)"
									fillOpacity={isDimmed ? 0.28 : 1}
								/>
							);
						})}
					</Bar>
				</BarChart>
			</ChartContainer>
			<table className="sr-only">
				<caption>Active paid learners by Career Track</caption>
				<thead>
					<tr>
						<th scope="col">Career Track</th>
						<th scope="col">Active Paid Learners</th>
					</tr>
				</thead>
				<tbody>
					{data.map((row) => (
						<tr key={row.id}>
							<th scope="row">{row.name}</th>
							<td>{row.learners}</td>
						</tr>
					))}
				</tbody>
			</table>
		</figure>
	);
}

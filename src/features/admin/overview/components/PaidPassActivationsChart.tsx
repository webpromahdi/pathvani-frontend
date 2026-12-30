"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import type { DailyActivationPoint } from "@/features/admin/data/types";

const activationsChartConfig = {
	activations: {
		label: "Paid pass activations",
		color: "var(--chart-2)",
	},
} satisfies ChartConfig;

interface PaidPassActivationsChartProps {
	series: DailyActivationPoint[];
	rangeDays: 7 | 30 | 90;
	selectedTrackId: string;
}

export default function PaidPassActivationsChart({
	series,
	rangeDays,
	selectedTrackId,
}: PaidPassActivationsChartProps) {
	const sliced = series.slice(-rangeDays).map((point) => ({
		date: point.date,
		label: point.label,
		activations:
			selectedTrackId === "all"
				? point.activations
				: (point.byTrack[selectedTrackId] ?? 0),
	}));

	const customTicks =
		rangeDays === 30 && sliced.length >= 30
			? [
					sliced[0]?.label,
					sliced[7]?.label,
					sliced[14]?.label,
					sliced[21]?.label,
					sliced[29]?.label,
				].filter((v): v is string => Boolean(v))
			: rangeDays === 90 && sliced.length >= 90
				? [
						sliced[0]?.label,
						sliced[22]?.label,
						sliced[45]?.label,
						sliced[67]?.label,
						sliced[89]?.label,
					].filter((v): v is string => Boolean(v))
				: undefined;

	return (
		<figure className="flex flex-col">
			<ChartContainer
				config={activationsChartConfig}
				className="h-[224px] w-full"
			>
				<AreaChart
					data={sliced}
					margin={{ top: 10, right: 14, left: -12, bottom: 0 }}
					accessibilityLayer
				>
					<defs>
						<linearGradient
							id="adminActivationsFill"
							x1="0"
							y1="0"
							x2="0"
							y2="1"
						>
							<stop
								offset="0%"
								stopColor="var(--color-activations)"
								stopOpacity={0.26}
							/>
							<stop
								offset="100%"
								stopColor="var(--color-activations)"
								stopOpacity={0.02}
							/>
						</linearGradient>
					</defs>
					<CartesianGrid
						vertical={false}
						stroke="var(--border)"
						strokeOpacity={0.7}
					/>
					<XAxis
						dataKey="label"
						ticks={customTicks}
						tickLine={false}
						axisLine={false}
						fontSize={11}
						tickMargin={8}
					/>
					<YAxis
						domain={selectedTrackId === "all" ? [0, 40] : [0, "auto"]}
						ticks={selectedTrackId === "all" ? [0, 10, 20, 30, 40] : undefined}
						tickLine={false}
						axisLine={false}
						fontSize={11}
						allowDecimals={false}
						width={38}
					/>
					<ChartTooltip content={<ChartTooltipContent />} />
					<Area
						type="linear"
						dataKey="activations"
						stroke="var(--color-activations)"
						strokeWidth={2}
						fill="url(#adminActivationsFill)"
						dot={false}
						activeDot={{
							r: 4,
							strokeWidth: 0,
							fill: "var(--color-activations)",
						}}
					/>
				</AreaChart>
			</ChartContainer>
			<table className="sr-only">
				<caption>Paid pass activations over the last {rangeDays} days</caption>
				<thead>
					<tr>
						<th scope="col">Date</th>
						<th scope="col">Activations</th>
					</tr>
				</thead>
				<tbody>
					{sliced.map((row) => (
						<tr key={row.date}>
							<th scope="row">{row.label}</th>
							<td>{row.activations}</td>
						</tr>
					))}
				</tbody>
			</table>
		</figure>
	);
}

"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { AdminEnrollmentTrendBucket } from "@/api/contracts/admin";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { formatShortMonthDay } from "@/lib/dhaka-date";

const activationsChartConfig = {
	activations: {
		label: "Paid pass activations",
		color: "var(--chart-2)",
	},
} satisfies ChartConfig;

interface PaidPassActivationsChartProps {
	series: AdminEnrollmentTrendBucket[];
	rangeDays: 7 | 30 | 90;
}

export default function PaidPassActivationsChart({
	series,
	rangeDays,
}: PaidPassActivationsChartProps) {
	const mapped = series.map((point) => ({
		date: point.bucketDate,
		label: formatShortMonthDay(point.bucketDate.slice(0, 10)),
		activations: point.paidPassActivations,
	}));

	if (mapped.length === 0) {
		return (
			<div className="flex h-[224px] items-center justify-center border border-dashed border-border text-xs text-muted-foreground">
				No activation activity recorded in the selected window.
			</div>
		);
	}

	const customTicks =
		rangeDays === 30 && mapped.length >= 25
			? [
					mapped[0]?.label,
					mapped[Math.floor(mapped.length * 0.25)]?.label,
					mapped[Math.floor(mapped.length * 0.5)]?.label,
					mapped[Math.floor(mapped.length * 0.75)]?.label,
					mapped[mapped.length - 1]?.label,
				].filter((v): v is string => Boolean(v))
			: rangeDays === 90 && mapped.length >= 60
				? [
						mapped[0]?.label,
						mapped[Math.floor(mapped.length * 0.25)]?.label,
						mapped[Math.floor(mapped.length * 0.5)]?.label,
						mapped[Math.floor(mapped.length * 0.75)]?.label,
						mapped[mapped.length - 1]?.label,
					].filter((v): v is string => Boolean(v))
				: undefined;

	return (
		<figure className="flex flex-col">
			<ChartContainer
				config={activationsChartConfig}
				className="h-[224px] w-full"
			>
				<AreaChart
					data={mapped}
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
						domain={[0, "auto"]}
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
					{mapped.map((row) => (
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

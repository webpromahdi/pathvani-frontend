"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import type { DailyActivationPoint } from "@/features/admin/data/types";

const revenueChartConfig = {
	settledBdt: {
		label: "Settled Payments (BDT)",
		color: "var(--chart-1)",
	},
	refundsBdt: {
		label: "Refunds (BDT)",
		color: "var(--chart-3)",
	},
} satisfies ChartConfig;

export default function RevenueTrendChart({
	series,
	rangeDays,
}: {
	series: DailyActivationPoint[];
	rangeDays: 7 | 30 | 90;
}) {
	const sliced = series.slice(-rangeDays).map((point) => ({
		date: point.date,
		label: point.label,
		settledBdt: point.settledBdt,
		refundsBdt: point.refundsBdt,
	}));

	const customTicks =
		rangeDays === 30 && sliced.length >= 30
			? [
					sliced[0]?.label,
					sliced[6]?.label,
					sliced[12]?.label,
					sliced[18]?.label,
					sliced[24]?.label,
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
			<ChartContainer config={revenueChartConfig} className="h-[156px] w-full">
				<AreaChart
					data={sliced}
					margin={{ top: 6, right: 12, left: 0, bottom: 0 }}
					accessibilityLayer
				>
					<defs>
						<linearGradient id="settledRevFill" x1="0" y1="0" x2="0" y2="1">
							<stop
								offset="0%"
								stopColor="var(--color-settledBdt)"
								stopOpacity={0.2}
							/>
							<stop
								offset="100%"
								stopColor="var(--color-settledBdt)"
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
						tickMargin={6}
					/>
					<YAxis
						domain={[0, 180000]}
						ticks={[0, 45000, 90000, 135000, 180000]}
						tickLine={false}
						axisLine={false}
						fontSize={11}
						width={52}
						tickFormatter={(val: number) =>
							val >= 1000 ? `৳${Math.round(val / 1000)}k` : `৳${val}`
						}
					/>
					<ChartTooltip content={<ChartTooltipContent />} />
					<Area
						type="monotone"
						dataKey="settledBdt"
						stroke="var(--color-settledBdt)"
						fill="url(#settledRevFill)"
						strokeWidth={2}
					/>
					<Area
						type="monotone"
						dataKey="refundsBdt"
						stroke="var(--color-refundsBdt)"
						fill="var(--color-refundsBdt)"
						fillOpacity={0.08}
						strokeWidth={2}
					/>
				</AreaChart>
			</ChartContainer>
		</figure>
	);
}

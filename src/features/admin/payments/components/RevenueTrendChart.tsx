"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
	type AdminRevenueSeriesBucket,
	poishaToBdt,
} from "@/api/contracts/admin";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { formatShortMonthDay } from "@/lib/dhaka-date";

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
	series: AdminRevenueSeriesBucket[];
	rangeDays: 7 | 30 | 90;
}) {
	const mapped = series.map((point) => ({
		date: point.bucketDate,
		label: formatShortMonthDay(point.bucketDate.slice(0, 10)),
		settledBdt: poishaToBdt(point.grossPassPoisha),
		refundsBdt: poishaToBdt(point.refundedPoisha),
	}));

	if (mapped.length === 0) {
		return (
			<div className="flex h-[156px] items-center justify-center border border-dashed border-border text-xs text-muted-foreground">
				No settled payment activity in the selected window.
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
			<ChartContainer config={revenueChartConfig} className="h-[156px] w-full">
				<AreaChart
					data={mapped}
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
						domain={[0, "auto"]}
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

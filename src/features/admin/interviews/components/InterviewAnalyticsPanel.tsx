"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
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
	useAdminMentorCapacity,
	useAdminPeerAnalytics,
} from "@/features/admin/shared/hooks/use-admin-queries";

const peerAnalyticsConfig = {
	value: {
		label: "Count",
		color: "var(--chart-1)",
	},
} satisfies ChartConfig;

const mentorCapacityConfig = {
	booked: {
		label: "Booked Slots",
		color: "var(--chart-1)",
	},
	available: {
		label: "Open Slots",
		color: "var(--chart-4)",
	},
} satisfies ChartConfig;

export function PeerParticipationChart({
	careerTrackId,
	batchId,
}: {
	careerTrackId?: string;
	batchId?: string;
}) {
	const analyticsQuery = useAdminPeerAnalytics({
		days: 28,
		careerTrackId,
		batchId,
	});

	if (analyticsQuery.isLoading) {
		return <LoadingState label="Loading peer interview analytics..." />;
	}
	if (analyticsQuery.isError) {
		return (
			<ErrorState
				title="Failed to load peer participation analytics"
				description={getErrorMessage(analyticsQuery.error)}
				onRetry={() => void analyticsQuery.refetch()}
			/>
		);
	}

	const stats = analyticsQuery.data;
	if (!stats) return null;

	const chartData = [
		{ metric: "Rooms Total", value: stats.rooms.total },
		{ metric: "Rooms Completed", value: stats.rooms.completed },
		{ metric: "1-on-1 Completed", value: stats.interviews.completed },
		{ metric: "Role Swaps", value: stats.interviews.roleSwapCount },
		{ metric: "No-Shows", value: stats.interviews.noShows },
	];

	return (
		<div className="border border-border bg-card p-5">
			<div className="mb-4 flex flex-wrap items-start justify-between gap-3">
				<div>
					<h2 className="text-base font-bold text-foreground">
						Peer Interview Participation (Last {stats.windowDays} Days)
					</h2>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Room completion: {stats.rooms.completionRatePercent}% · No-show
						rate: {stats.interviews.noShowRatePercent}% · Avg AI contribution
						score: {stats.feedbackQuality.averageAiContributionScore}
					</p>
				</div>
			</div>
			<ChartContainer config={peerAnalyticsConfig} className="h-[240px] w-full">
				<BarChart
					data={chartData}
					margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
					accessibilityLayer
				>
					<CartesianGrid vertical={false} strokeDasharray="2 4" />
					<XAxis
						dataKey="metric"
						tickLine={false}
						axisLine={false}
						fontSize={11}
					/>
					<YAxis
						tickLine={false}
						axisLine={false}
						fontSize={11}
						allowDecimals={false}
						width={40}
					/>
					<ChartTooltip content={<ChartTooltipContent />} />
					<Bar
						dataKey="value"
						fill="var(--color-value)"
						radius={0}
						barSize={40}
					/>
				</BarChart>
			</ChartContainer>
		</div>
	);
}

export function MentorCapacityChart({
	careerTrackId,
}: {
	careerTrackId?: string;
}) {
	const capacityQuery = useAdminMentorCapacity({ careerTrackId });

	if (capacityQuery.isLoading) {
		return <LoadingState label="Loading mentor capacity analytics..." />;
	}
	if (capacityQuery.isError) {
		return (
			<ErrorState
				title="Failed to load mentor capacity analytics"
				description={getErrorMessage(capacityQuery.error)}
				onRetry={() => void capacityQuery.refetch()}
			/>
		);
	}

	const stats = capacityQuery.data;
	if (!stats) return null;

	const data = stats.byTrack.map((row) => ({
		name: row.careerTrackName,
		booked: row.bookedSlotsThisWeek,
		available: row.openSlotsThisWeek,
	}));

	return (
		<div className="border border-border bg-card p-5">
			<div className="mb-4">
				<h2 className="text-base font-bold text-foreground">
					Mentor Capacity &amp; Weekly Utilization (Week of{" "}
					{stats.weekStartDate})
				</h2>
				<p className="mt-0.5 text-xs text-muted-foreground">
					Calibrated mentors: {stats.activeCalibratedMentorsTotal} · Demand:{" "}
					{stats.overall.weeklyDemandSlots} slots vs Supply:{" "}
					{stats.overall.weeklySupplySlots} slots · Status:{" "}
					<span className="font-semibold uppercase text-foreground">
						{stats.overall.status}
					</span>
				</p>
			</div>
			{data.length === 0 ? (
				<p className="py-8 text-center text-xs text-muted-foreground">
					No active Career Tracks with mentor slot data for this week.
				</p>
			) : (
				<ChartContainer
					config={mentorCapacityConfig}
					className="h-[240px] w-full"
				>
					<BarChart
						data={data}
						margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
						accessibilityLayer
					>
						<CartesianGrid vertical={false} strokeDasharray="2 4" />
						<XAxis
							dataKey="name"
							tickLine={false}
							axisLine={false}
							fontSize={11}
						/>
						<YAxis
							tickLine={false}
							axisLine={false}
							fontSize={11}
							allowDecimals={false}
							width={36}
						/>
						<ChartTooltip content={<ChartTooltipContent />} />
						<ChartLegend content={<ChartLegendContent />} />
						<Bar
							dataKey="booked"
							stackId="cap"
							fill="var(--color-booked)"
							radius={0}
						/>
						<Bar
							dataKey="available"
							stackId="cap"
							fill="var(--color-available)"
							radius={0}
						/>
					</BarChart>
				</ChartContainer>
			)}
		</div>
	);
}

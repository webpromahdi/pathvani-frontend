"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
	type ChartConfig,
	ChartContainer,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { SEED_PEER_PARTICIPATION_ANALYTICS } from "@/features/admin/data/seed";
import type { AdminMentorRecord } from "@/features/admin/data/types";

const peerAnalyticsConfig = {
	completed: {
		label: "Completed 1-on-1 Sessions",
		color: "var(--chart-1)",
	},
	roleSwaps: {
		label: "Full Role-Swap Sessions",
		color: "var(--chart-2)",
	},
	noShows: {
		label: "No-Shows",
		color: "var(--chart-3)",
	},
} satisfies ChartConfig;

const mentorCapacityConfig = {
	booked: {
		label: "Booked Weekly Slots",
		color: "var(--chart-1)",
	},
	available: {
		label: "Open Capacity Slots",
		color: "var(--chart-4)",
	},
} satisfies ChartConfig;

export function PeerParticipationChart() {
	return (
		<div className="border border-border bg-card p-5">
			<div className="mb-4">
				<h2 className="text-base font-bold text-foreground">
					Peer Interview Participation
				</h2>
				<p className="mt-0.5 text-xs text-muted-foreground">
					Weekly completed 1-on-1 peer interviews, role-swap completion rate,
					and confirmed no-shows across all Squad Rooms.
				</p>
			</div>
			<ChartContainer config={peerAnalyticsConfig} className="h-[250px] w-full">
				<BarChart
					data={SEED_PEER_PARTICIPATION_ANALYTICS}
					margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
					accessibilityLayer
				>
					<CartesianGrid vertical={false} strokeDasharray="2 4" />
					<XAxis
						dataKey="week"
						tickLine={false}
						axisLine={false}
						fontSize={11}
					/>
					<YAxis tickLine={false} axisLine={false} fontSize={11} width={40} />
					<ChartTooltip content={<ChartTooltipContent />} />
					<ChartLegend content={<ChartLegendContent />} />
					<Bar dataKey="completed" fill="var(--color-completed)" radius={0} />
					<Bar dataKey="roleSwaps" fill="var(--color-roleSwaps)" radius={0} />
					<Bar dataKey="noShows" fill="var(--color-noShows)" radius={0} />
				</BarChart>
			</ChartContainer>
		</div>
	);
}

export function MentorCapacityChart({
	mentors,
}: {
	mentors: AdminMentorRecord[];
}) {
	const data = mentors
		.filter((m) => m.screeningStatus === "approved")
		.map((m) => ({
			name: m.fullName.split(" ").slice(0, 2).join(" "),
			booked: m.weeklyBookedSlots,
			available: Math.max(0, m.weeklyCapacitySlots - m.weeklyBookedSlots),
		}));

	return (
		<div className="border border-border bg-card p-5">
			<div className="mb-4">
				<h2 className="text-base font-bold text-foreground">
					Mentor Capacity &amp; Weekly Utilization
				</h2>
				<p className="mt-0.5 text-xs text-muted-foreground">
					Booked vs remaining 10-minute professional interview slots per
					approved mentor (recalibration-required mentors hold 0 active
					bookings).
				</p>
			</div>
			<ChartContainer
				config={mentorCapacityConfig}
				className="h-[250px] w-full"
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
		</div>
	);
}

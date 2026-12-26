"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	InfoIcon,
	LockIcon,
	RefreshCwIcon,
} from "lucide-react";
import { useState } from "react";
import { Cell, Pie, PieChart } from "recharts";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
} from "@/components/ui/chart";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	type DashboardReadinessModel,
	formatScoreValue,
	type ReadinessChartSegment,
} from "@/features/learner/overview/lib/dashboard-selectors";
import { cn } from "@/lib/utils";

const readinessChartConfig = {
	practice: { label: "Practice", color: "var(--chart-1)" },
	peer: { label: "Peer", color: "var(--chart-3)" },
	mentor: { label: "Mentor", color: "var(--chart-5)" },
	remaining: { label: "Remaining", color: "var(--muted)" },
} satisfies ChartConfig;

interface ReadinessOverviewCardProps {
	model: DashboardReadinessModel | null;
	isLoading?: boolean;
	isError?: boolean;
	onRetry?: () => void;
}

function ReadinessSegmentTooltip({
	active,
	payload,
}: {
	active?: boolean;
	payload?: Array<{ payload?: ReadinessChartSegment }>;
}) {
	if (!active || !payload?.length) return null;
	const seg = payload[0]?.payload;
	if (!seg) return null;

	return (
		<div className="max-w-56 border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
			<div className="flex items-center justify-between gap-3">
				<span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
					<span
						aria-hidden="true"
						className="size-2 shrink-0 rounded-full"
						style={{ backgroundColor: seg.color }}
					/>
					{seg.label}
				</span>
				<span className="font-mono font-semibold text-foreground tabular-nums">
					{formatScoreValue(seg.value)}/{seg.maxPoints}
				</span>
			</div>
			<p className="mt-1 text-[11px]/snug text-muted-foreground">
				{seg.rawDetail}
			</p>
		</div>
	);
}

/**
 * Readiness Overview card with Recharts segmented circular progress chart,
 * authoritative component breakdown (45–15–40 or 60–0–40), and nearest unlock gate.
 */
export default function ReadinessOverviewCard({
	model,
	isLoading = false,
	isError = false,
	onRetry,
}: ReadinessOverviewCardProps) {
	const [infoOpen, setInfoOpen] = useState(false);

	if (isLoading) {
		return (
			<section
				aria-label="Loading Readiness overview"
				className="flex flex-col border border-border bg-card p-5 sm:p-6"
			>
				<div className="flex items-center justify-between gap-2">
					<Skeleton className="h-5 w-40" />
					<Skeleton className="size-5" />
				</div>
				<div className="mt-5 grid grid-cols-1 items-center gap-5 sm:grid-cols-[148px_minmax(0,1fr)]">
					<Skeleton className="mx-auto size-36 rounded-full" />
					<div className="flex flex-col gap-3">
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-full" />
					</div>
				</div>
				<div className="mt-5 border-t border-border pt-4">
					<Skeleton className="h-4 w-48" />
					<Skeleton className="mt-2 h-3.5 w-60" />
				</div>
			</section>
		);
	}

	if (isError || !model) {
		return (
			<section
				aria-labelledby="readiness-overview-error-title"
				className="flex flex-col gap-3 border border-border bg-card p-5 sm:p-6"
			>
				<div className="flex items-center justify-between gap-2">
					<h2
						id="readiness-overview-error-title"
						className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
					>
						Readiness overview
					</h2>
					<AppLink
						href={LEARNER_ROUTES.readiness}
						className="text-xs font-semibold text-primary hover:underline underline-offset-4"
					>
						Open Readiness
					</AppLink>
				</div>
				<p className="text-sm text-muted-foreground">
					Could not load your Readiness breakdown right now.
				</p>
				{onRetry ? (
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={onRetry}
						className="w-fit"
					>
						<RefreshCwIcon className="size-3.5" aria-hidden="true" />
						Retry
					</Button>
				) : null}
			</section>
		);
	}

	const activeEarnedSegmentsCount = model.segments.filter(
		(seg) => !seg.isRemaining,
	).length;

	return (
		<>
			<section
				aria-labelledby="readiness-overview-heading"
				className="@container flex flex-col border border-border bg-card"
			>
				{/* Header */}
				<div className="flex items-center justify-between gap-2 px-5 pt-5 pb-2 sm:px-6">
					<h2
						id="readiness-overview-heading"
						className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
					>
						Readiness overview
					</h2>

					<Tooltip>
						<TooltipTrigger asChild>
							<button
								type="button"
								onClick={() => setInfoOpen(true)}
								aria-label="How Readiness Score is calculated"
								className="inline-flex size-7 items-center justify-center text-muted-foreground transition-colors hover:text-primary"
							>
								<InfoIcon className="size-4" aria-hidden="true" />
							</button>
						</TooltipTrigger>
						<TooltipContent side="left" className="max-w-xs leading-relaxed">
							Active weighting: {model.weightDistributionLabel}. Click for full
							scoring and eligibility rules.
						</TooltipContent>
					</Tooltip>
				</div>

				{/* Segmented Donut + Component Breakdown */}
				<div className="grid grid-cols-1 items-center gap-5 px-5 py-4 @[330px]:grid-cols-[148px_minmax(0,1fr)] @[330px]:gap-5 sm:px-6">
					{/* Donut Chart */}
					<figure className="relative mx-auto size-[148px] shrink-0">
						<ChartContainer
							config={readinessChartConfig}
							initialDimension={{ width: 148, height: 148 }}
							className="aspect-square size-[148px]"
						>
							<PieChart accessibilityLayer>
								<ChartTooltip
									cursor={false}
									content={<ReadinessSegmentTooltip />}
								/>
								<Pie
									data={model.segments}
									dataKey="value"
									nameKey="label"
									cx="50%"
									cy="50%"
									innerRadius={49}
									outerRadius={67}
									startAngle={90}
									endAngle={-270}
									stroke="none"
									paddingAngle={activeEarnedSegmentsCount > 1 ? 1.5 : 0}
									isAnimationActive={false}
								>
									{model.segments.map((segment) => (
										<Cell key={segment.key} fill={segment.color} />
									))}
								</Pie>
							</PieChart>
						</ChartContainer>

						{/* Center score readout */}
						<div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
							<span className="text-[22px] leading-none font-bold tracking-[-0.02em] text-foreground tabular-nums">
								{model.centerScoreDisplay}
							</span>
							<span className="mt-1.5 text-xs font-medium text-muted-foreground">
								{model.centerSubLabel}
							</span>
						</div>

						<figcaption className="sr-only">
							{model.centerSubLabel} score: {model.centerScoreDisplay} under{" "}
							{model.weightDistributionLabel} scoring configuration.
						</figcaption>
					</figure>

					{/* Component Breakdown */}
					<dl className="flex flex-col gap-3 @[330px]:border-l @[330px]:border-border/60 @[330px]:pl-5">
						{model.components.map((row) => (
							<Tooltip key={row.key}>
								<TooltipTrigger asChild>
									<div className="flex items-center justify-between gap-3 text-sm">
										<dt className="inline-flex min-w-0 items-center gap-2.5 text-muted-foreground">
											<span
												aria-hidden="true"
												className="size-2.5 shrink-0 rounded-full"
												style={{ backgroundColor: row.dotColor }}
											/>
											<span className="truncate font-medium text-foreground">
												{row.label}
											</span>
										</dt>
										<dd
											className={cn(
												"shrink-0 tabular-nums",
												row.isPending || row.isUnavailable
													? "font-medium text-muted-foreground"
													: "font-semibold text-foreground",
											)}
										>
											{row.isUnavailable ? "Not active" : row.displayValue}
										</dd>
									</div>
								</TooltipTrigger>
								<TooltipContent side="top">{row.detail}</TooltipContent>
							</Tooltip>
						))}
					</dl>
				</div>

				{/* Nearest Unlock Requirement Footer */}
				<div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border/80 px-5 py-4 sm:px-6">
					<div className="flex min-w-0 items-start gap-2.5">
						{model.nearestUnlock.allUnlocked ? (
							<CheckCircle2Icon
								className="mt-0.5 size-4 shrink-0 text-success"
								aria-hidden="true"
							/>
						) : (
							<LockIcon
								className="mt-0.5 size-4 shrink-0 text-muted-foreground"
								aria-hidden="true"
							/>
						)}
						<div className="min-w-0">
							<p className="text-xs font-semibold text-foreground sm:text-[13px]">
								{model.nearestUnlock.allUnlocked
									? model.nearestUnlock.targetTitle
									: `Next unlock · ${model.nearestUnlock.targetTitle}`}
							</p>
							<p className="mt-0.5 text-xs/snug text-muted-foreground">
								{model.nearestUnlock.remainingSummary}
							</p>
						</div>
					</div>

					<AppLink
						href={model.nearestUnlock.ctaHref}
						className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline sm:text-[13px]"
					>
						<span>{model.nearestUnlock.ctaLabel}</span>
						<ArrowRightIcon className="size-3.5" aria-hidden="true" />
					</AppLink>
				</div>

				{/* Accessible screen-reader data table */}
				<table className="sr-only">
					<caption>Readiness Score breakdown</caption>
					<thead>
						<tr>
							<th scope="col">Component</th>
							<th scope="col">Score</th>
							<th scope="col">Details</th>
						</tr>
					</thead>
					<tbody>
						{model.components.map((row) => (
							<tr key={row.key}>
								<th scope="row">{row.label}</th>
								<td>{row.isUnavailable ? "Not active" : row.displayValue}</td>
								<td>{row.detail}</td>
							</tr>
						))}
					</tbody>
				</table>
			</section>

			<Dialog open={infoOpen} onOpenChange={setInfoOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="text-base font-bold">
							How Readiness Score works
						</DialogTitle>
						<DialogDescription className="text-xs">
							Active configuration: {model.configLabel} (v{model.configVersion})
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-3 text-sm/relaxed text-muted-foreground">
						<p>
							{model.isCompleteReadiness
								? "Your complete Readiness Score out of 100 combines independent Practice, Peer (when enabled), and qualifying Professional Mentor evaluations."
								: "Before completing three qualifying Professional Mock Interviews, Pathvani displays your Pre-Mentor Score out of 60 and marks Mentor as pending."}
						</p>
						<p>
							Eligibility gates for Professional Mock Interviews and Verified
							Jobs are evaluated strictly by the server on unrounded underlying
							scores.
						</p>
						<div className="border-l-2 border-primary bg-surface px-3 py-2 text-xs text-foreground">
							{model.xpSeparationNote}
						</div>
						{model.decaySuspended ? (
							<p className="text-xs text-foreground">
								Skill freshness decay is currently suspended.
							</p>
						) : null}
					</div>
					<DialogFooter>
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.readiness}>
								Full Readiness breakdown
								<ArrowRightIcon className="size-4" aria-hidden="true" />
							</AppLink>
						</Button>
						<Button type="button" size="lg" onClick={() => setInfoOpen(false)}>
							Done
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

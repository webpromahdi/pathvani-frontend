"use client";

import {
	AlertTriangleIcon,
	ArrowRightIcon,
	CalendarIcon,
	ChevronRightIcon,
	ClipboardListIcon,
	CreditCardIcon,
	LayersIcon,
	UsersIcon,
	VideoIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { AdminAttentionItem } from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState } from "@/components/shared/QueryState";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_ROUTES } from "@/config/routes";
import { useAdminFilter } from "@/features/admin/shared/AdminFilterContext";
import {
	useAdminActiveLearnersByTrack,
	useAdminAttentionItems,
	useAdminEnrollmentTrends,
	useAdminOverviewSummary,
	useAdminTodaysInterviews,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { useSession } from "@/features/auth/hooks/use-session";
import { DHAKA_TIMEZONE, toDhakaDateString } from "@/lib/dhaka-date";

const LearnersByTrackChart = dynamic(
	() => import("@/features/admin/overview/components/LearnersByTrackChart"),
	{
		ssr: false,
		loading: () => <Skeleton className="h-[228px] w-full" />,
	},
);

const PaidPassActivationsChart = dynamic(
	() => import("@/features/admin/overview/components/PaidPassActivationsChart"),
	{
		ssr: false,
		loading: () => <Skeleton className="h-[228px] w-full" />,
	},
);

const emptySubscribe = () => () => {};

const dhakaFullWeekdayFormatter = new Intl.DateTimeFormat("en-GB", {
	weekday: "long",
	day: "numeric",
	month: "short",
	timeZone: DHAKA_TIMEZONE,
});

function useClientDhakaHeaderDate(): { label: string; iso: string } {
	const iso = useSyncExternalStore(
		emptySubscribe,
		() => toDhakaDateString(new Date()),
		() => "",
	);
	const label = useSyncExternalStore(
		emptySubscribe,
		() => dhakaFullWeekdayFormatter.format(new Date()),
		() => "",
	);
	return { iso, label };
}

function mapAttentionItemUi(item: AdminAttentionItem) {
	switch (item.category) {
		case "payment_risk":
			return {
				icon: CreditCardIcon,
				cta: "Review payments",
				href: `${ADMIN_ROUTES.payments}?tab=transactions&status=under_review`,
			};
		case "mentor_calibration":
			return {
				icon: UsersIcon,
				cta: "View mentors",
				href: `${ADMIN_ROUTES.users}?tab=mentors&calibration=expired`,
			};
		case "batch_capacity":
			return {
				icon: LayersIcon,
				cta: "View batches",
				href: item.targetId
					? ADMIN_ROUTES.batchDetail(item.targetId)
					: ADMIN_ROUTES.batches,
			};
		case "technical_issue":
			return {
				icon: VideoIcon,
				cta: "View issues",
				href: `${ADMIN_ROUTES.reviews}?tab=open&category=technical_issue`,
			};
		default:
			return {
				icon: AlertTriangleIcon,
				cta: "Open reviews",
				href: `${ADMIN_ROUTES.reviews}?tab=open`,
			};
	}
}

export default function AdminOverviewScreen() {
	const { user } = useSession();
	const { selectedTrackId } = useAdminFilter();
	const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);
	const dhakaDate = useClientDhakaHeaderDate();

	const trackFilterParam =
		selectedTrackId !== "all" ? selectedTrackId : undefined;

	const summaryQuery = useAdminOverviewSummary();
	const tracksStatsQuery = useAdminActiveLearnersByTrack();
	const todaysInterviewsQuery = useAdminTodaysInterviews({
		careerTrackId: trackFilterParam,
	});
	const trendsQuery = useAdminEnrollmentTrends({
		days: rangeDays,
		granularity: "day",
		careerTrackId: trackFilterParam,
	});
	const attentionQuery = useAdminAttentionItems();

	const firstName = user?.fullName?.trim().split(/\s+/)[0] || "Admin";

	const activePaidLearners = useMemo(() => {
		if (selectedTrackId !== "all") {
			const match = (tracksStatsQuery.data ?? []).find(
				(t) => t.careerTrackId === selectedTrackId,
			);
			return match?.activePaidLearners ?? 0;
		}
		return summaryQuery.data?.enrollments.activePaidPasses ?? 0;
	}, [selectedTrackId, summaryQuery.data, tracksStatsQuery.data]);

	const scopedTodayInterviews = useMemo(() => {
		if (todaysInterviewsQuery.data) {
			return (
				todaysInterviewsQuery.data.summary.peerRoomsTotal +
				todaysInterviewsQuery.data.summary.professionalTotal
			);
		}
		if (selectedTrackId === "all" && summaryQuery.data) {
			return (
				summaryQuery.data.interviewsToday.peerRooms +
				summaryQuery.data.interviewsToday.professionalBookings
			);
		}
		return 0;
	}, [selectedTrackId, summaryQuery.data, todaysInterviewsQuery.data]);

	const pendingReviews = summaryQuery.data?.pendingReviews ?? 0;

	const attentionItems = useMemo(
		() => (attentionQuery.data?.items ?? []).slice(0, 5),
		[attentionQuery.data?.items],
	);

	const trackQuerySuffix =
		selectedTrackId !== "all"
			? `&track=${encodeURIComponent(selectedTrackId)}`
			: "";

	const isKpiLoading =
		summaryQuery.isLoading ||
		(selectedTrackId !== "all" &&
			(tracksStatsQuery.isLoading || todaysInterviewsQuery.isLoading));

	if (summaryQuery.isError) {
		return (
			<ErrorState
				title="Unable to load Platform Admin overview"
				description={getErrorMessage(summaryQuery.error)}
				onRetry={() => {
					void summaryQuery.refetch();
					void tracksStatsQuery.refetch();
					void todaysInterviewsQuery.refetch();
					void trendsQuery.refetch();
					void attentionQuery.refetch();
				}}
			/>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Top Welcome & Date Row */}
			<header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<h1 className="text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-[2rem]/tight">
					Welcome back, {firstName}
				</h1>
				{dhakaDate.label ? (
					<time
						dateTime={dhakaDate.iso || undefined}
						className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-muted-foreground"
					>
						<CalendarIcon
							className="size-4 shrink-0 text-muted-foreground/85"
							aria-hidden="true"
						/>
						<span className="sr-only">Today in Bangladesh time: </span>
						<span className="tabular-nums">{dhakaDate.label}</span>
					</time>
				) : null}
			</header>

			{/* Row 1: Three Equal-Width Clickable KPI Cards */}
			<section
				aria-label="Key platform metrics"
				className="grid grid-cols-1 gap-4 md:grid-cols-3"
			>
				<AppLink
					href={`${ADMIN_ROUTES.users}?tab=learners&status=active_pass${trackQuerySuffix}`}
					className="group flex items-center justify-between border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-surface/60"
				>
					<div className="flex min-w-0 items-center gap-4">
						<div className="flex size-12 shrink-0 items-center justify-center bg-secondary text-primary">
							<UsersIcon className="size-5" aria-hidden="true" />
						</div>
						<div className="min-w-0">
							<p className="truncate text-sm font-medium text-muted-foreground">
								Active paid learners
							</p>
							{isKpiLoading ? (
								<Skeleton className="mt-1.5 h-8 w-20" />
							) : (
								<p className="mt-0.5 text-3xl font-bold tracking-tight text-foreground tabular-nums">
									{activePaidLearners.toLocaleString()}
								</p>
							)}
						</div>
					</div>
					<ChevronRightIcon
						className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
						aria-hidden="true"
					/>
				</AppLink>

				<AppLink
					href={`${ADMIN_ROUTES.interviews}?tab=peer&period=today${trackQuerySuffix}`}
					className="group flex items-center justify-between border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-surface/60"
				>
					<div className="flex min-w-0 items-center gap-4">
						<div className="flex size-12 shrink-0 items-center justify-center bg-secondary text-primary">
							<VideoIcon className="size-5" aria-hidden="true" />
						</div>
						<div className="min-w-0">
							<p className="truncate text-sm font-medium text-muted-foreground">
								Today&apos;s interviews
							</p>
							{isKpiLoading ? (
								<Skeleton className="mt-1.5 h-8 w-16" />
							) : (
								<p className="mt-0.5 text-3xl font-bold tracking-tight text-foreground tabular-nums">
									{scopedTodayInterviews.toLocaleString()}
								</p>
							)}
						</div>
					</div>
					<ChevronRightIcon
						className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
						aria-hidden="true"
					/>
				</AppLink>

				<AppLink
					href={`${ADMIN_ROUTES.reviews}?tab=open${trackQuerySuffix}`}
					className="group flex items-center justify-between border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-surface/60"
				>
					<div className="flex min-w-0 items-center gap-4">
						<div className="flex size-12 shrink-0 items-center justify-center bg-secondary text-primary">
							<ClipboardListIcon className="size-5" aria-hidden="true" />
						</div>
						<div className="min-w-0">
							<p className="truncate text-sm font-medium text-muted-foreground">
								Pending reviews
							</p>
							{summaryQuery.isLoading ? (
								<Skeleton className="mt-1.5 h-8 w-16" />
							) : (
								<p className="mt-0.5 text-3xl font-bold tracking-tight text-foreground tabular-nums">
									{pendingReviews.toLocaleString()}
								</p>
							)}
						</div>
					</div>
					<ChevronRightIcon
						className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
						aria-hidden="true"
					/>
				</AppLink>
			</section>

			{/* Row 2: Full-Width Needs Attention Card (Hidden when zero issues) */}
			{attentionQuery.isError ? (
				<ErrorState
					title="Could not load attention alerts"
					description={getErrorMessage(attentionQuery.error)}
					onRetry={() => void attentionQuery.refetch()}
				/>
			) : attentionItems.length > 0 ? (
				<section
					aria-labelledby="needs-attention-heading"
					className="border border-border bg-card"
				>
					<div className="border-b border-border px-5 py-4">
						<h2
							id="needs-attention-heading"
							className="text-base font-bold text-foreground"
						>
							Needs attention
						</h2>
					</div>
					<ul className="divide-y divide-border">
						{attentionItems.map((item) => {
							const ui = mapAttentionItemUi(item);
							const Icon = ui.icon;
							return (
								<li key={item.dedupeKey}>
									<AppLink
										href={ui.href}
										className="group flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-surface/60 sm:flex-row sm:items-center sm:justify-between"
									>
										<div className="flex min-w-0 items-center gap-3">
											<Icon
												className="size-4 shrink-0 text-primary"
												aria-hidden="true"
											/>
											<span className="text-sm text-foreground">
												{item.title}
											</span>
										</div>
										<span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary group-hover:underline">
											{ui.cta}
											<ArrowRightIcon
												className="size-3.5 transition-transform group-hover:translate-x-0.5"
												aria-hidden="true"
											/>
										</span>
									</AppLink>
								</li>
							);
						})}
					</ul>
				</section>
			) : null}

			{/* Row 3: Two-Column Charts */}
			<section
				aria-label="Platform trends"
				className="grid grid-cols-1 gap-6 lg:grid-cols-2"
			>
				{/* Left: Learners by Career Track */}
				<div className="flex flex-col border border-border bg-card p-5">
					<div className="mb-4 flex items-center justify-between gap-3">
						<h2 className="text-base font-bold text-foreground">
							Learners by career track
						</h2>
						<AppLink
							href={ADMIN_ROUTES.tracks}
							className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline"
						>
							View all
							<ArrowRightIcon className="size-3.5" aria-hidden="true" />
						</AppLink>
					</div>
					{tracksStatsQuery.isLoading ? (
						<Skeleton className="h-[224px] w-full" />
					) : tracksStatsQuery.isError ? (
						<ErrorState
							title="Failed to load track metrics"
							description={getErrorMessage(tracksStatsQuery.error)}
							onRetry={() => void tracksStatsQuery.refetch()}
						/>
					) : (
						<LearnersByTrackChart
							tracks={tracksStatsQuery.data ?? []}
							selectedTrackId={selectedTrackId}
						/>
					)}
				</div>

				{/* Right: Paid Pass Activations */}
				<div className="flex flex-col border border-border bg-card p-5">
					<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
						<h2 className="text-base font-bold text-foreground">
							Paid pass activations
						</h2>
						<Select
							value={String(rangeDays)}
							onValueChange={(value) =>
								setRangeDays(Number(value) as 7 | 30 | 90)
							}
						>
							<SelectTrigger
								size="sm"
								aria-label="Activations date range"
								className="h-8 border-border bg-background px-2.5 text-xs"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent position="popper" align="end">
								<SelectItem value="7">Last 7 days</SelectItem>
								<SelectItem value="30">Last 30 days</SelectItem>
								<SelectItem value="90">Last 90 days</SelectItem>
							</SelectContent>
						</Select>
					</div>
					{trendsQuery.isLoading ? (
						<Skeleton className="h-[224px] w-full" />
					) : trendsQuery.isError ? (
						<ErrorState
							title="Failed to load activation trends"
							description={getErrorMessage(trendsQuery.error)}
							onRetry={() => void trendsQuery.refetch()}
						/>
					) : (
						<PaidPassActivationsChart
							series={trendsQuery.data?.series ?? []}
							rangeDays={rangeDays}
						/>
					)}
				</div>
			</section>
		</div>
	);
}

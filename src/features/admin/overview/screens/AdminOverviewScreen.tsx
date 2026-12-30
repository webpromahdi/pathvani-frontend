"use client";

import {
	ArrowRightIcon,
	CalendarIcon,
	ChevronRightIcon,
	ClipboardListIcon,
	CreditCardIcon,
	UsersIcon,
	VideoIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState, useSyncExternalStore } from "react";
import AppLink from "@/components/shared/AppLink";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_ROUTES } from "@/config/routes";
import { useAdminStore } from "@/features/admin/store/admin-store";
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

export default function AdminOverviewScreen() {
	const { user } = useSession();
	const {
		selectedTrackId,
		tracks,
		reviews,
		transactions,
		mentors,
		peerRooms,
		proInterviews,
		dailyActivations,
		pendingReviewCount,
		pendingPaymentsVerificationCount,
		pendingDisputesCount,
		mentorsNeedingRecalibrationCount,
		todayInterviewsTotal,
	} = useAdminStore();

	const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);
	const dhakaDate = useClientDhakaHeaderDate();

	const firstName = user?.fullName?.trim().split(/\s+/)[0] || "Admin";

	// Scoped KPIs react cleanly to the global header Career Track filter
	const activePaidLearners = useMemo(() => {
		if (selectedTrackId === "all") {
			return tracks.reduce((sum, track) => sum + track.activeLearnersCount, 0);
		}
		return (
			tracks.find((track) => track.id === selectedTrackId)
				?.activeLearnersCount ?? 0
		);
	}, [selectedTrackId, tracks]);

	const scopedTodayInterviews = useMemo(() => {
		if (selectedTrackId === "all") return todayInterviewsTotal;
		const peerCount = peerRooms.filter(
			(r) =>
				r.period === "today" &&
				r.status !== "cancelled" &&
				r.trackId === selectedTrackId,
		).length;
		const proCount = proInterviews.filter(
			(i) =>
				i.period === "today" &&
				i.status !== "cancelled" &&
				i.trackId === selectedTrackId,
		).length;
		const shareMap: Record<string, number> = {
			"trk-frontend": 11,
			"trk-backend": 8,
			"trk-ml": 5,
			"trk-data": 4,
			"trk-devops": 3,
		};
		return (shareMap[selectedTrackId] ?? 0) + peerCount + proCount;
	}, [peerRooms, proInterviews, selectedTrackId, todayInterviewsTotal]);

	const scopedPendingReviews = useMemo(() => {
		if (selectedTrackId === "all") return pendingReviewCount;
		return reviews.filter(
			(r) => r.status !== "resolved" && r.trackId === selectedTrackId,
		).length;
	}, [pendingReviewCount, reviews, selectedTrackId]);

	const attentionItems = useMemo(() => {
		const scopedPaymentsCount =
			selectedTrackId === "all"
				? pendingPaymentsVerificationCount
				: transactions.filter(
						(t) => t.status === "under_review" && t.trackId === selectedTrackId,
					).length;

		const scopedDisputesCount =
			selectedTrackId === "all"
				? pendingDisputesCount
				: reviews.filter(
						(r) =>
							r.status !== "resolved" &&
							r.category === "interview_dispute" &&
							r.trackId === selectedTrackId,
					).length;

		const scopedMentorsCount =
			selectedTrackId === "all"
				? mentorsNeedingRecalibrationCount
				: mentors.filter(
						(m) =>
							m.calibrationStatus === "recalibration_required" &&
							m.specializationTrackIds.includes(selectedTrackId),
					).length;

		const items: {
			id: string;
			icon: typeof CreditCardIcon;
			description: string;
			cta: string;
			href: string;
		}[] = [];

		if (scopedPaymentsCount > 0) {
			items.push({
				id: "att-payments",
				icon: CreditCardIcon,
				description: `${scopedPaymentsCount} ${scopedPaymentsCount === 1 ? "payment" : "payments"} awaiting verification`,
				cta: "Review payments",
				href: `${ADMIN_ROUTES.payments}?tab=transactions&status=under_review`,
			});
		}
		if (scopedDisputesCount > 0) {
			items.push({
				id: "att-disputes",
				icon: VideoIcon,
				description: `${scopedDisputesCount} interview ${scopedDisputesCount === 1 ? "dispute" : "disputes"} pending`,
				cta: "View disputes",
				href: `${ADMIN_ROUTES.reviews}?tab=open&category=interview_dispute`,
			});
		}
		if (scopedMentorsCount > 0) {
			items.push({
				id: "att-mentors",
				icon: UsersIcon,
				description: `${scopedMentorsCount} ${scopedMentorsCount === 1 ? "mentor needs" : "mentors need"} recalibration`,
				cta: "View mentors",
				href: `${ADMIN_ROUTES.users}?tab=mentors&calibration=recalibration_required`,
			});
		}

		return items.slice(0, 3);
	}, [
		mentors,
		mentorsNeedingRecalibrationCount,
		pendingDisputesCount,
		pendingPaymentsVerificationCount,
		reviews,
		selectedTrackId,
		transactions,
	]);

	const trackQuerySuffix =
		selectedTrackId !== "all"
			? `&track=${encodeURIComponent(selectedTrackId)}`
			: "";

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
							<p className="mt-0.5 text-3xl font-bold tracking-tight text-foreground tabular-nums">
								{activePaidLearners.toLocaleString()}
							</p>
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
							<p className="mt-0.5 text-3xl font-bold tracking-tight text-foreground tabular-nums">
								{scopedTodayInterviews.toLocaleString()}
							</p>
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
							<p className="mt-0.5 text-3xl font-bold tracking-tight text-foreground tabular-nums">
								{scopedPendingReviews.toLocaleString()}
							</p>
						</div>
					</div>
					<ChevronRightIcon
						className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
						aria-hidden="true"
					/>
				</AppLink>
			</section>

			{/* Row 2: Full-Width Needs Attention Card (Hidden when zero issues) */}
			{attentionItems.length > 0 ? (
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
							const Icon = item.icon;
							return (
								<li key={item.id}>
									<AppLink
										href={item.href}
										className="group flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-surface/60 sm:flex-row sm:items-center sm:justify-between"
									>
										<div className="flex min-w-0 items-center gap-3">
											<Icon
												className="size-4 shrink-0 text-primary"
												aria-hidden="true"
											/>
											<span className="text-sm text-foreground">
												{item.description}
											</span>
										</div>
										<span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary group-hover:underline">
											{item.cta}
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
					<LearnersByTrackChart
						tracks={tracks}
						selectedTrackId={selectedTrackId}
					/>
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
					<PaidPassActivationsChart
						series={dailyActivations}
						rangeDays={rangeDays}
						selectedTrackId={selectedTrackId}
					/>
				</div>
			</section>
		</div>
	);
}

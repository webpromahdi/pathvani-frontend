"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CalendarClockIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	HistoryIcon,
	Loader2Icon,
	RotateCcwIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { TargetedReviewItem } from "@/api/contracts/learner/career-quest";
import { getErrorCode, getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import {
	useReviewItemHistory,
	useReviewQueue,
	useStartReviewMission,
} from "@/features/learner/career-quest/hooks/use-career-quest";
import { reviewSourceLabels } from "@/features/learner/career-quest/lib/quest-labels";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import {
	formatCalendarDate,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

function ReviewHistoryPanel({
	enrollmentId,
	reviewItemId,
}: {
	enrollmentId: string;
	reviewItemId: string;
}) {
	const historyQuery = useReviewItemHistory(enrollmentId, reviewItemId, true);

	if (historyQuery.isPending) {
		return (
			<p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
				<Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
				Loading review history…
			</p>
		);
	}
	if (historyQuery.isError) {
		return (
			<p className="mt-3 text-xs text-destructive">
				{getErrorMessage(historyQuery.error)}
			</p>
		);
	}
	const entries = historyQuery.data?.history ?? [];
	if (entries.length === 0) {
		return (
			<p className="mt-3 text-xs text-muted-foreground">
				No completed reviews logged yet.
			</p>
		);
	}

	return (
		<ul className="mt-3 divide-y divide-border border border-border bg-surface/60 text-xs">
			{entries.map((entry) => (
				<li
					key={entry.id}
					className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
				>
					<span className="font-mono text-foreground tabular-nums">
						{Math.round(entry.score)}% ·{" "}
						{entry.passed ? "Passed" : "Needs review"} ·{" "}
						{entry.isIndependent ? "Independent" : "Assisted"}
					</span>
					<span className="font-mono text-[11px] text-muted-foreground">
						{formatIsoTimestampInDhaka(entry.reviewedAt)} · Next interval{" "}
						{entry.nextIntervalDays}d
					</span>
				</li>
			))}
		</ul>
	);
}

function ReviewItemList({
	enrollmentId,
	items,
	emptyLabel,
	isExpired,
	startingId,
	onStartReview,
}: {
	enrollmentId: string;
	items: TargetedReviewItem[];
	emptyLabel: string;
	isExpired: boolean;
	startingId: string | null;
	onStartReview: (item: TargetedReviewItem) => void;
}) {
	const [expandedHistoryIds, setExpandedHistoryIds] = useState<
		Record<string, boolean>
	>({});

	if (items.length === 0) {
		return (
			<div className="border border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
				{emptyLabel}
			</div>
		);
	}

	return (
		<ul className="divide-y divide-border border border-border bg-card">
			{items.map((item) => {
				const isStarting = startingId === item.id;
				const historyOpen = Boolean(expandedHistoryIds[item.id]);
				const canInspectExpired = !isExpired || Boolean(item.missionId);

				return (
					<li
						key={item.id}
						className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
					>
						<div className="min-w-0 flex-1">
							<div className="flex flex-wrap items-center gap-2">
								<h3 className="text-base font-semibold text-foreground">
									{item.conceptName}
								</h3>
								<Badge
									variant="outline"
									className="h-5 px-2 font-mono text-[10px] font-normal"
								>
									{reviewSourceLabels[item.source]}
								</Badge>
								<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
									Interval {item.intervalDays}d · {item.consecutivePasses}/
									{item.masteryTargetPasses} independent pass
									{item.masteryTargetPasses === 1 ? "" : "es"}
								</span>
							</div>

							<p className="mt-1 text-xs text-muted-foreground">
								{item.skillName}
								{item.chapterName ? ` / ${item.chapterName}` : ""}
							</p>
							<p className="mt-2 text-sm/relaxed text-foreground">
								{item.reason}
							</p>
							<p className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
								<CalendarClockIcon className="size-3.5" aria-hidden="true" />
								{item.status === "completed"
									? `Mastered in review · Next check ${formatCalendarDate(item.scheduledFor)}`
									: item.status === "due"
										? `Due ${formatCalendarDate(item.scheduledFor)}`
										: `Scheduled ${formatCalendarDate(item.scheduledFor)} (early review allowed)`}
							</p>

							{item.historyCount > 0 ? (
								<div className="mt-3 flex flex-col gap-1.5">
									<div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
										<HistoryIcon className="size-3.5" aria-hidden="true" />
										{item.latestHistory ? (
											<span className="border border-border bg-surface px-2 py-0.5 font-mono text-[11px]">
												Latest: {Math.round(item.latestHistory.score)}% (
												{item.latestHistory.isIndependent
													? "Independent"
													: "Assisted"}
												)
											</span>
										) : null}
										<button
											type="button"
											onClick={() =>
												setExpandedHistoryIds((prev) => ({
													...prev,
													[item.id]: !prev[item.id],
												}))
											}
											className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
										>
											<span>
												{historyOpen
													? "Hide history"
													: `View history (${item.historyCount})`}
											</span>
											<ChevronDownIcon
												className={cn(
													"size-3.5 transition-transform",
													historyOpen && "rotate-180",
												)}
												aria-hidden="true"
											/>
										</button>
									</div>

									{historyOpen ? (
										<ReviewHistoryPanel
											enrollmentId={enrollmentId}
											reviewItemId={item.id}
										/>
									) : null}
								</div>
							) : null}
						</div>

						<Button
							type="button"
							variant={item.status === "due" ? "default" : "outline"}
							size="lg"
							disabled={
								!canInspectExpired || (startingId !== null && !isStarting)
							}
							onClick={() => onStartReview(item)}
							className="w-fit shrink-0"
						>
							{isStarting ? (
								<>
									<Loader2Icon
										className="size-4 animate-spin"
										data-icon="inline-start"
										aria-hidden="true"
									/>
									Preparing…
								</>
							) : isExpired ? (
								item.missionId ? (
									"Inspect concept"
								) : (
									"Read-only"
								)
							) : (
								<>
									<RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
									{item.status === "upcoming"
										? "Review early"
										: item.status === "completed"
											? "Revisit"
											: "Start review"}
								</>
							)}
						</Button>
					</li>
				);
			})}
		</ul>
	);
}

export default function ReviewQueueScreen() {
	const router = useRouter();
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const isFreeTier = enrollment?.accessTier === "free";

	const reviewQuery = useReviewQueue(
		enrollmentId,
		{ page: 1, limit: 100, status: "all" },
		Boolean(enrollmentId) && !isFreeTier,
	);
	const startReview = useStartReviewMission();
	const [startingId, setStartingId] = useState<string | null>(null);

	if (
		journey.isPending ||
		(Boolean(enrollmentId) && !isFreeTier && reviewQuery.isPending)
	) {
		return <LoadingState label="Loading Targeted Review Queue" />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	if (!enrollment || !enrollmentId) {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-5 border border-border bg-card p-6 sm:p-8">
				<h1 className="text-xl font-bold tracking-tight text-foreground">
					Targeted Review Queue
				</h1>
				<p className="text-sm/relaxed text-muted-foreground">
					Select a Career Track and complete your Skill Test to receive
					spaced-repetition concept recommendations.
				</p>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	const trackName = journey.data.careerTrack?.title ?? "Career Quest";
	const isPaidPassRequired =
		reviewQuery.isError &&
		getErrorCode(reviewQuery.error) === "PAID_PASS_REQUIRED";

	if (isFreeTier || isPaidPassRequired) {
		const pending = journey.data.subscription?.pendingPayment ?? null;
		return (
			<FreeQuestGate
				trackName={trackName}
				moduleTitle="Targeted Review Queue"
				description="Spaced-repetition review reuses your Career Quest missions and equivalent challenge variations to strengthen weak concepts over time."
				pendingPaymentId={pending?.id}
				pendingPaymentRef={pending?.providerRef}
			/>
		);
	}

	if (reviewQuery.isError || !reviewQuery.data) {
		return (
			<ErrorState
				description={getErrorMessage(reviewQuery.error)}
				onRetry={() => reviewQuery.refetch()}
			/>
		);
	}

	const data = reviewQuery.data;
	const isExpired = Boolean(journey.data.subscription?.isPassExpired);

	const handleStartReview = (item: TargetedReviewItem) => {
		if (isExpired) {
			if (item.missionId) {
				router.push(
					`${LEARNER_ROUTES.careerQuestMission(item.missionId)}?reviewId=${encodeURIComponent(item.id)}`,
				);
			}
			return;
		}

		setStartingId(item.id);
		startReview.mutate(
			{ enrollmentId, reviewItemId: item.id },
			{
				onSuccess: (result) => {
					setStartingId(null);
					router.push(
						`${LEARNER_ROUTES.careerQuestMission(result.missionId)}?reviewId=${encodeURIComponent(item.id)}`,
					);
				},
				onError: (err) => {
					setStartingId(null);
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-1 sm:py-2">
			<div className="flex flex-col gap-3">
				<AppLink
					href={LEARNER_ROUTES.careerQuest}
					className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
				>
					<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
					Back to Career Quest
				</AppLink>

				<header className="flex flex-col gap-1.5">
					<Eyebrow className="font-semibold text-primary">{trackName}</Eyebrow>
					<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
						Targeted Review Queue
					</h1>
					<p className="text-sm text-muted-foreground sm:text-base">
						Spaced-repetition concepts surfaced from your Skill Test, Quest
						Missions, Chapter Checkpoints, and freshness checks.
					</p>
				</header>
			</div>

			{isExpired ? (
				<ExpiredPassBanner
					passExpiresAt={journey.data.subscription?.passExpiresAt}
				/>
			) : null}

			<div className="border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
				<strong className="font-semibold text-foreground">
					Spaced-repetition progression:
				</strong>{" "}
				Independent passing reviews advance the review interval (1d → 3d → 7d →
				14d → 30d). Assisted reviews save history without advancing mastery
				intervals. You can practice upcoming reviews early anytime.
			</div>

			<Tabs defaultValue="due" className="flex flex-col gap-5">
				<TabsList className="w-fit">
					<TabsTrigger value="due" className="font-mono text-xs">
						Due now ({data.summary.dueCount})
					</TabsTrigger>
					<TabsTrigger value="upcoming" className="font-mono text-xs">
						Upcoming ({data.summary.upcomingCount})
					</TabsTrigger>
					<TabsTrigger value="completed" className="font-mono text-xs">
						<CheckCircle2Icon className="mr-1 size-3.5" aria-hidden="true" />
						Completed ({data.summary.completedCount})
					</TabsTrigger>
				</TabsList>

				<TabsContent value="due">
					<ReviewItemList
						enrollmentId={enrollmentId}
						items={data.due}
						emptyLabel="No concepts are due for review today. Check Upcoming to practice ahead of schedule or continue Career Quest."
						isExpired={isExpired}
						startingId={startingId}
						onStartReview={handleStartReview}
					/>
				</TabsContent>

				<TabsContent value="upcoming">
					<ReviewItemList
						enrollmentId={enrollmentId}
						items={data.upcoming}
						emptyLabel="No upcoming scheduled reviews yet."
						isExpired={isExpired}
						startingId={startingId}
						onStartReview={handleStartReview}
					/>
				</TabsContent>

				<TabsContent value="completed">
					<ReviewItemList
						enrollmentId={enrollmentId}
						items={data.completed}
						emptyLabel="No review items have reached mastery completion yet. Pass 3 consecutive independent reviews to complete an item while keeping its full history."
						isExpired={isExpired}
						startingId={startingId}
						onStartReview={handleStartReview}
					/>
				</TabsContent>
			</Tabs>
		</div>
	);
}

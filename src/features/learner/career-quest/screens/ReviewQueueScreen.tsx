"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CalendarClockIcon,
	CheckCircle2Icon,
	HistoryIcon,
	RotateCcwIcon,
} from "lucide-react";
import type {
	ReviewQueueItem,
	ReviewQueueSource,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import { useReviewQueue } from "@/features/learner/career-quest/hooks/use-career-quest";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { formatCalendarDate } from "@/lib/dhaka-date";

const sourceLabels: Record<ReviewQueueSource, string> = {
	diagnostic: "Skill Test",
	quest_mission: "Quest Mission",
	chapter_checkpoint: "Chapter Checkpoint",
	peer_interview: "Peer Interview",
	mentor_interview: "Mentor Interview",
};

function ReviewItemList({
	items,
	emptyLabel,
	isExpired,
}: {
	items: ReviewQueueItem[];
	emptyLabel: string;
	isExpired: boolean;
}) {
	if (items.length === 0) {
		return (
			<p className="border-y py-8 text-sm text-muted-foreground">
				{emptyLabel}
			</p>
		);
	}

	return (
		<ul className="divide-y border-y">
			{items.map((item) => (
				<li
					key={item.id}
					className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between"
				>
					<div className="min-w-0 flex-1">
						<div className="flex flex-wrap items-center gap-2">
							<h3 className="text-base font-medium text-foreground">
								{item.conceptName}
							</h3>
							<Badge
								variant="outline"
								className="h-5 px-1.5 font-mono text-[10px] font-normal"
							>
								{sourceLabels[item.source]}
							</Badge>
							<span className="font-mono text-[11px] text-muted-foreground">
								Interval: {item.intervalDays}d · {item.consecutivePasses}{" "}
								consecutive pass{item.consecutivePasses === 1 ? "" : "es"}
							</span>
						</div>
						<p className="mt-1 text-xs text-muted-foreground">
							{item.skillName} · {item.chapterTitle}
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

						{item.history.length > 0 ? (
							<div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
								<HistoryIcon className="size-3.5" aria-hidden="true" />
								<span>History:</span>
								{item.history.slice(0, 3).map((h) => (
									<span
										key={h.id}
										className="border bg-surface px-2 py-0.5 font-mono text-[11px]"
									>
										{h.score}% ({h.isIndependent ? "Independent" : "Assisted"})
									</span>
								))}
							</div>
						) : null}
					</div>

					<Button
						asChild
						variant={item.status === "due" ? "default" : "outline"}
						size="lg"
						className="w-fit shrink-0"
					>
						<AppLink
							href={`${LEARNER_ROUTES.careerQuestMission(item.missionId)}?reviewId=${encodeURIComponent(item.id)}`}
						>
							{isExpired ? (
								"Inspect Concept"
							) : (
								<>
									<RotateCcwIcon data-icon="inline-start" />
									{item.status === "upcoming"
										? "Review Early"
										: item.status === "completed"
											? "Revisit"
											: "Start Review"}
								</>
							)}
						</AppLink>
					</Button>
				</li>
			))}
		</ul>
	);
}

export default function ReviewQueueView() {
	const journey = useLearnerJourney();
	const reviewQuery = useReviewQueue(Boolean(journey.data?.enrollment));

	if (journey.isPending || reviewQuery.isPending) {
		return <LoadingState label="Loading Targeted Review Queue" />;
	}
	if (journey.isError || reviewQuery.isError) {
		return (
			<ErrorState
				onRetry={() =>
					journey.isError ? journey.refetch() : reviewQuery.refetch()
				}
			/>
		);
	}

	const data = reviewQuery.data;
	if (!data) {
		return (
			<div className="flex max-w-xl flex-col gap-4">
				<WorkspacePageHeader
					eyebrow="Career Quest"
					title="Targeted Review Queue"
					description="Select a Career Track and complete your Skill Test to receive spaced-repetition concept recommendations."
				/>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" />
					</AppLink>
				</Button>
			</div>
		);
	}

	if (data.accessState.accessTier === "free") {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<FreeQuestGate
				trackName={data.careerTrackName}
				moduleTitle="Targeted Review Queue"
				description="Spaced-repetition review reuses your Career Quest missions and equivalent challenge variations to strengthen weak concepts over time."
				pendingPaymentId={pending?.id}
				pendingPaymentRef={pending?.providerRef}
			/>
		);
	}

	const isExpired = data.accessState.isPassExpired;

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-4">
				<AppLink
					href={LEARNER_ROUTES.careerQuest}
					className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
				>
					<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
					Back to Career Quest
				</AppLink>

				<WorkspacePageHeader
					eyebrow={`Career Quest · ${data.careerTrackName}`}
					title="Targeted Review Queue"
					description="Prioritized spaced-repetition queue generated from Skill Test gaps, Quest Mission attempts, and Chapter Checkpoints. Reuses existing mission content with equivalent retry variations."
				/>
			</div>

			{isExpired ? (
				<ExpiredPassBanner passExpiresAt={data.accessState.passExpiresAt} />
			) : null}

			<div className="border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
				<strong className="font-medium text-foreground">
					Spaced-repetition progression:
				</strong>{" "}
				Independent passing reviews advance the next review interval (1d → 3d →
				7d → 14d → 30d). Assisted reviews record history without advancing
				mastery intervals. You may start upcoming reviews early at any time.
			</div>

			<Tabs defaultValue="due" className="flex flex-col gap-6">
				<TabsList className="w-fit">
					<TabsTrigger value="due" className="font-mono text-xs">
						Due Now ({data.due.length})
					</TabsTrigger>
					<TabsTrigger value="upcoming" className="font-mono text-xs">
						Upcoming ({data.upcoming.length})
					</TabsTrigger>
					<TabsTrigger value="completed" className="font-mono text-xs">
						<CheckCircle2Icon className="mr-1 size-3.5" aria-hidden="true" />
						Completed ({data.completed.length})
					</TabsTrigger>
				</TabsList>

				<TabsContent value="due">
					<ReviewItemList
						items={data.due}
						emptyLabel="No concepts are due for review today. Check Upcoming to practice ahead of schedule or continue Career Quest."
						isExpired={isExpired}
					/>
				</TabsContent>

				<TabsContent value="upcoming">
					<ReviewItemList
						items={data.upcoming}
						emptyLabel="No upcoming scheduled reviews yet."
						isExpired={isExpired}
					/>
				</TabsContent>

				<TabsContent value="completed">
					<ReviewItemList
						items={data.completed}
						emptyLabel="No review items have reached mastery completion yet. Pass 3 consecutive independent reviews to complete an item while keeping its full history."
						isExpired={isExpired}
					/>
				</TabsContent>
			</Tabs>
		</div>
	);
}

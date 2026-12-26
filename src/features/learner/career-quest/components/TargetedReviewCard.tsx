"use client";

import { ArrowRightIcon, ChevronRightIcon, RefreshCwIcon } from "lucide-react";
import type { ReviewQueueItem } from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { LEARNER_ROUTES } from "@/config/routes";

interface TargetedReviewCardProps {
	dueReviews: ReviewQueueItem[];
}

export default function TargetedReviewCard({
	dueReviews,
}: TargetedReviewCardProps) {
	const visibleItems = dueReviews.slice(0, 3);

	return (
		<section
			aria-labelledby="targeted-review-card-heading"
			className="flex flex-col gap-3.5 border border-border bg-card p-5"
		>
			<div className="flex items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<RefreshCwIcon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<h2
						id="targeted-review-card-heading"
						className="text-base font-bold text-foreground"
					>
						Targeted review
					</h2>
				</div>
				{dueReviews.length > 0 ? (
					<span className="bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-primary tabular-nums">
						{dueReviews.length} due
					</span>
				) : (
					<span className="bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
						Up to date
					</span>
				)}
			</div>

			{visibleItems.length > 0 ? (
				<ul className="divide-y divide-border">
					{visibleItems.map((item) => (
						<li key={item.id}>
							<AppLink
								href={`${LEARNER_ROUTES.careerQuestMission(item.missionId)}?reviewId=${encodeURIComponent(item.id)}`}
								className="group flex items-center justify-between gap-3 py-2.5 text-sm text-foreground transition-colors hover:text-primary"
							>
								<span className="truncate font-medium">{item.conceptName}</span>
								<ChevronRightIcon
									className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
									aria-hidden="true"
								/>
							</AppLink>
						</li>
					))}
				</ul>
			) : (
				<p className="py-1 text-xs/relaxed text-muted-foreground">
					No concepts are due right now. Weak concepts from missions,
					checkpoints, and diagnostics appear here automatically.
				</p>
			)}

			<AppLink
				href={LEARNER_ROUTES.careerQuestReview}
				className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
			>
				<span>View review queue</span>
				<ArrowRightIcon className="size-3.5" aria-hidden="true" />
			</AppLink>
		</section>
	);
}

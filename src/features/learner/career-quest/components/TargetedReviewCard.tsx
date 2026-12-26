"use client";

import {
	ArrowRightIcon,
	ChevronRightIcon,
	Loader2Icon,
	RefreshCwIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { TargetedReviewItem } from "@/api/contracts/learner/career-quest";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { LEARNER_ROUTES } from "@/config/routes";
import { useStartReviewMission } from "@/features/learner/career-quest/hooks/use-career-quest";

interface TargetedReviewCardProps {
	enrollmentId: string;
	dueReviews: TargetedReviewItem[];
	dueCount?: number;
	isPassExpired: boolean;
}

export default function TargetedReviewCard({
	enrollmentId,
	dueReviews,
	dueCount,
	isPassExpired,
}: TargetedReviewCardProps) {
	const router = useRouter();
	const startReview = useStartReviewMission();
	const [startingId, setStartingId] = useState<string | null>(null);
	const visibleItems = dueReviews.slice(0, 3);
	const totalDue = dueCount ?? dueReviews.length;

	const handleOpenReview = (item: TargetedReviewItem) => {
		if (isPassExpired) {
			if (item.missionId) {
				router.push(
					`${LEARNER_ROUTES.careerQuestMission(item.missionId)}?reviewId=${encodeURIComponent(item.id)}`,
				);
			} else {
				router.push(LEARNER_ROUTES.careerQuestReview);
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
				{totalDue > 0 ? (
					<span className="bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-primary tabular-nums">
						{totalDue} due
					</span>
				) : (
					<span className="bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
						Up to date
					</span>
				)}
			</div>

			{visibleItems.length > 0 ? (
				<ul className="divide-y divide-border">
					{visibleItems.map((item) => {
						const isLoading = startingId === item.id && startReview.isPending;
						return (
							<li key={item.id}>
								<button
									type="button"
									disabled={startReview.isPending}
									onClick={() => handleOpenReview(item)}
									className="group flex w-full items-center justify-between gap-3 py-2.5 text-left text-sm text-foreground transition-colors hover:text-primary disabled:opacity-60"
								>
									<span className="truncate font-medium">
										{item.conceptName}
									</span>
									{isLoading ? (
										<Loader2Icon
											className="size-4 shrink-0 animate-spin text-primary"
											aria-hidden="true"
										/>
									) : (
										<ChevronRightIcon
											className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
											aria-hidden="true"
										/>
									)}
								</button>
							</li>
						);
					})}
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

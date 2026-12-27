"use client";

import {
	ArrowRightIcon,
	ArrowUpRightIcon,
	BarChart2Icon,
	BookOpenIcon,
	Loader2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { SkillDetailResponse } from "@/api/contracts/learner/career-quest";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import { useStartReviewMission } from "@/features/learner/career-quest/hooks/use-career-quest";
import {
	reviewSourceLabels,
	skillStatusLabels,
} from "@/features/learner/career-quest/lib/quest-labels";

interface SkillProgressSidebarProps {
	enrollmentId: string;
	data: SkillDetailResponse;
	isPassExpired: boolean;
}

export default function SkillProgressSidebar({
	enrollmentId,
	data,
	isPassExpired,
}: SkillProgressSidebarProps) {
	const router = useRouter();
	const startReview = useStartReviewMission();

	const percent =
		data.totalMissions > 0
			? Math.round((data.completedMissions / data.totalMissions) * 100)
			: 0;
	const primaryReview = data.dueReviews[0] ?? null;

	const handleReviewConcept = () => {
		if (!primaryReview) return;
		if (isPassExpired) {
			if (primaryReview.missionId) {
				router.push(
					`${LEARNER_ROUTES.careerQuestMission(primaryReview.missionId)}?reviewId=${encodeURIComponent(primaryReview.id)}`,
				);
			} else {
				router.push(LEARNER_ROUTES.careerQuestReview);
			}
			return;
		}
		startReview.mutate(
			{ enrollmentId, reviewItemId: primaryReview.id },
			{
				onSuccess: (res) => {
					router.push(
						`${LEARNER_ROUTES.careerQuestMission(res.missionId)}?reviewId=${encodeURIComponent(primaryReview.id)}`,
					);
				},
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	return (
		<aside
			aria-label="Skill progress and recommended review"
			className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24"
		>
			{/* Skill progress card */}
			<section
				aria-labelledby="skill-progress-heading"
				className="flex flex-col gap-4 border border-border bg-card p-5"
			>
				<div className="flex items-center gap-2">
					<BarChart2Icon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<h2
						id="skill-progress-heading"
						className="text-base font-bold text-foreground"
					>
						Skill progress
					</h2>
				</div>

				<div className="bg-surface px-4 py-3.5">
					<p className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
						{data.completedMissions} of {data.totalMissions}
					</p>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Missions completed
					</p>
				</div>

				<div className="flex items-center gap-3">
					<Progress
						value={percent}
						aria-label={`${percent}% of skill missions completed`}
						className="h-2 flex-1 bg-primary/15"
					/>
					<span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
						{percent}%
					</span>
				</div>

				<dl className="divide-y divide-border border-t border-border text-sm">
					<div className="flex items-center justify-between gap-4 py-3">
						<dt className="text-muted-foreground">Checkpoints passed</dt>
						<dd className="font-semibold text-foreground tabular-nums">
							{data.passedCheckpoints} of {data.totalCheckpoints}
						</dd>
					</div>
					<div className="flex items-center justify-between gap-4 py-3">
						<dt className="text-muted-foreground">Mastery</dt>
						<dd className="font-semibold text-foreground">
							{skillStatusLabels[data.skill.status]}
						</dd>
					</div>
					{data.skill.assessmentsCount > 0 && data.skill.freshnessFactor < 1 ? (
						<div className="flex items-center justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Freshness</dt>
							<dd className="font-mono text-xs font-semibold text-foreground tabular-nums">
								{Math.round(data.skill.freshnessFactor * 100)}%
							</dd>
						</div>
					) : null}
				</dl>

				<AppLink
					href={`${LEARNER_ROUTES.skillMap}?skill=${encodeURIComponent(data.skill.skillNodeId)}`}
					className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
				>
					<span>View My Skill Progress</span>
					<ArrowUpRightIcon className="size-4" aria-hidden="true" />
				</AppLink>
			</section>

			{/* Recommended review card */}
			<section
				aria-labelledby="recommended-review-heading"
				className="flex flex-col gap-4 border border-border bg-card p-5"
			>
				<div className="flex items-center gap-2">
					<BookOpenIcon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<h2
						id="recommended-review-heading"
						className="text-base font-bold text-foreground"
					>
						Recommended review
					</h2>
				</div>

				{primaryReview ? (
					<>
						<div className="flex flex-col gap-0.5">
							<p className="text-[15px] font-semibold text-foreground">
								{primaryReview.conceptName}
							</p>
							<p className="text-xs text-muted-foreground">
								{reviewSourceLabels[primaryReview.source]}
							</p>
						</div>

						<Button
							type="button"
							variant="outline"
							size="lg"
							disabled={startReview.isPending}
							onClick={handleReviewConcept}
							className="w-full border-primary text-primary hover:bg-secondary"
						>
							{startReview.isPending ? (
								<>
									<Loader2Icon
										className="size-4 animate-spin"
										data-icon="inline-start"
										aria-hidden="true"
									/>
									Preparing review…
								</>
							) : (
								<>
									{isPassExpired ? "Inspect concept" : "Review concept"}
									<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
								</>
							)}
						</Button>

						{data.dueReviews.length > 1 ? (
							<AppLink
								href={LEARNER_ROUTES.careerQuestReview}
								className="text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								+{data.dueReviews.length - 1} more in Targeted review queue
							</AppLink>
						) : null}
					</>
				) : (
					<>
						<p className="text-xs/relaxed text-muted-foreground">
							No concepts are currently flagged for review in {data.skill.name}.
						</p>
						<AppLink
							href={LEARNER_ROUTES.careerQuestReview}
							className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
						>
							<span>View review queue</span>
							<ArrowRightIcon className="size-3.5" aria-hidden="true" />
						</AppLink>
					</>
				)}
			</section>
		</aside>
	);
}

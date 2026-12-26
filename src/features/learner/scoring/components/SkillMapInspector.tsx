"use client";

import {
	ArrowRightIcon,
	ArrowUpRightIcon,
	CheckCircle2Icon,
	Loader2Icon,
	SnowflakeIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { SkillProgress } from "@/api/contracts/learner/scoring";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import { useStartReviewMission } from "@/features/learner/career-quest/hooks/use-career-quest";
import {
	freshnessStatusLabels,
	skillStatusLabels,
	skillStatusStyles,
} from "@/features/learner/career-quest/lib/quest-labels";
import {
	diffCalendarDays,
	formatCalendarDate,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

function formatLastPracticed(isoTimestamp: string | null): string {
	if (!isoTimestamp) return "Not yet practiced";
	const dateStr = toDhakaDateString(isoTimestamp);
	const todayStr = toDhakaDateString(new Date());
	const diff = diffCalendarDays(dateStr, todayStr);
	if (diff <= 0) return "Today";
	if (diff === 1) return "Yesterday";
	if (diff < 7) return `${diff} days ago`;
	return formatCalendarDate(dateStr);
}

interface SkillMapInspectorProps {
	enrollmentId: string;
	skill: SkillProgress;
	isFree: boolean;
	isExpired: boolean;
}

export default function SkillMapInspector({
	enrollmentId,
	skill,
	isFree,
	isExpired,
}: SkillMapInspectorProps) {
	const router = useRouter();
	const startReview = useStartReviewMission();
	const [startingReviewId, setStartingReviewId] = useState<string | null>(null);

	const style = skillStatusStyles[skill.status];
	const isUnassessed = skill.status === "not_assessed";
	const masteryPct = Math.round(skill.masteryScore);
	const primaryRecommended = skill.recommendedMission;

	const visibleWeakConcepts = skill.weakConcepts.slice(0, 4);
	const visibleUnassessed = skill.unassessedConcepts.slice(0, 4);

	const handleStartWeakReview = (reviewItemId: string) => {
		if (isFree) {
			router.push(LEARNER_ROUTES.subscription);
			return;
		}
		if (isExpired) {
			router.push(LEARNER_ROUTES.careerQuestReview);
			return;
		}
		setStartingReviewId(reviewItemId);
		startReview.mutate(
			{ enrollmentId, reviewItemId },
			{
				onSuccess: (res) => {
					setStartingReviewId(null);
					router.push(
						`${LEARNER_ROUTES.careerQuestMission(res.missionId)}?reviewId=${encodeURIComponent(reviewItemId)}`,
					);
				},
				onError: (err) => {
					setStartingReviewId(null);
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const ctaLabel = isFree
		? "Unlock 3-Month Pass"
		: isExpired
			? "Inspect mission"
			: primaryRecommended?.status === "in_progress"
				? "Resume mission"
				: primaryRecommended?.status === "passed"
					? "Review mission"
					: primaryRecommended
						? "Start mission"
						: "Explore pathway";

	const ctaHref = isFree
		? LEARNER_ROUTES.subscription
		: primaryRecommended
			? LEARNER_ROUTES.careerQuestMission(primaryRecommended.id)
			: LEARNER_ROUTES.careerQuestSkill(skill.skillNodeId);

	return (
		<aside
			aria-labelledby="selected-skill-heading"
			className="flex flex-col gap-5 border border-border bg-card p-6 lg:sticky lg:top-24"
		>
			{/* Header */}
			<div className="flex flex-col gap-2">
				<Eyebrow className="font-semibold text-primary">Selected skill</Eyebrow>
				<h2
					id="selected-skill-heading"
					className="text-2xl font-bold tracking-tight text-foreground"
				>
					{skill.name}
				</h2>
				<span
					className={cn(
						"inline-flex w-fit items-center gap-2 px-2.5 py-1 text-xs font-medium",
						style.pillClass,
					)}
				>
					<span
						aria-hidden="true"
						className={cn("size-2 rounded-full", style.dotClass)}
					/>
					<span>{skillStatusLabels[skill.status]}</span>
				</span>
			</div>

			{/* Mastery Bar */}
			{isUnassessed ? (
				<p className="border-t border-border pt-4 text-sm/relaxed text-muted-foreground">
					This skill has not been assessed yet. Unassessed skills are not
					failures — complete an independent mission or checkpoint to establish
					Mastery.
				</p>
			) : (
				<div className="flex flex-col gap-2 pt-1">
					<div className="flex items-baseline justify-between gap-2 text-sm">
						<span className="text-muted-foreground">Mastery</span>
						<span className="font-bold text-foreground tabular-nums">
							{masteryPct}%
						</span>
					</div>
					<Progress
						value={masteryPct}
						aria-label={`${skill.name} mastery ${masteryPct}%`}
						className="h-2 bg-primary/15"
					/>
				</div>
			)}

			{/* Metadata */}
			<dl className="divide-y divide-border border-t border-border text-sm">
				<div className="flex items-center justify-between gap-4 py-3">
					<dt className="text-muted-foreground">Last practiced</dt>
					<dd className="font-semibold text-foreground">
						{formatLastPracticed(skill.lastPracticedAt)}
					</dd>
				</div>
				{!isUnassessed ? (
					<div className="flex items-center justify-between gap-4 py-3">
						<dt className="text-muted-foreground">Freshness</dt>
						<dd className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground tabular-nums">
							{skill.decaySuspended ? (
								<SnowflakeIcon
									className="size-3.5 text-primary"
									aria-hidden="true"
								/>
							) : null}
							<span>{Math.round(skill.freshnessFactor * 100)}%</span>
							<span className="font-sans font-normal text-muted-foreground">
								({freshnessStatusLabels[skill.freshnessStatus]}
								{skill.decayDays > 0 ? ` · ${skill.decayDays}d` : ""})
							</span>
						</dd>
					</div>
				) : null}
			</dl>

			{/* Needs practice (Weak Concepts / Due Reviews) */}
			<div className="flex flex-col gap-2.5 border-t border-border pt-4">
				<h3 className="text-base font-bold text-foreground">Needs practice</h3>
				{visibleWeakConcepts.length > 0 ? (
					<ul className="flex flex-col gap-2 text-sm">
						{visibleWeakConcepts.map((item) => {
							const key = item.reviewItemId ?? item.conceptNodeId ?? item.name;
							const isStarting =
								item.reviewItemId !== null &&
								startingReviewId === item.reviewItemId;
							return (
								<li key={key} className="flex items-center gap-2.5">
									<span
										aria-hidden="true"
										className="size-1.5 shrink-0 bg-highlight"
									/>
									{!isFree && item.reviewItemId ? (
										<button
											type="button"
											disabled={startReview.isPending}
											onClick={() =>
												item.reviewItemId &&
												handleStartWeakReview(item.reviewItemId)
											}
											className="inline-flex items-center gap-1.5 text-left text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline disabled:opacity-60"
										>
											<span>{item.name}</span>
											{isStarting ? (
												<Loader2Icon
													className="size-3 animate-spin text-primary"
													aria-hidden="true"
												/>
											) : null}
										</button>
									) : (
										<span className="text-foreground">{item.name}</span>
									)}
								</li>
							);
						})}
					</ul>
				) : isUnassessed ? (
					<p className="text-xs/relaxed text-muted-foreground">
						Start a mission below to map your strengths and gaps in {skill.name}
						.
					</p>
				) : (
					<p className="inline-flex items-center gap-2 text-xs/relaxed text-success">
						<CheckCircle2Icon className="size-4 shrink-0" aria-hidden="true" />
						<span>All assessed concepts in {skill.name} are on track.</span>
					</p>
				)}
			</div>

			{/* Unassessed Concepts (kept strictly distinct from weak concepts) */}
			{visibleUnassessed.length > 0 ? (
				<div className="flex flex-col gap-2 border-t border-border pt-4">
					<h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
						Unassessed concepts
					</h3>
					<ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
						{visibleUnassessed.map((concept) => (
							<li
								key={concept.conceptNodeId}
								className="flex items-center justify-between gap-2"
							>
								<span className="truncate text-foreground">{concept.name}</span>
								{!isFree ? (
									<AppLink
										href={LEARNER_ROUTES.careerQuestChapter(
											concept.chapterNodeId,
										)}
										className="shrink-0 text-primary underline-offset-4 hover:underline"
									>
										Explore
									</AppLink>
								) : null}
							</li>
						))}
					</ul>
				</div>
			) : null}

			{/* Recommended mission + Skill Pathway link */}
			<div className="flex flex-col gap-3 border-t border-border pt-4">
				<div>
					<p className="text-xs text-muted-foreground">Recommended mission</p>
					<p className="mt-0.5 text-[15px] font-bold text-foreground">
						{primaryRecommended
							? primaryRecommended.title
							: `Explore ${skill.name}`}
					</p>
				</div>

				<Button asChild size="xl" className="w-full">
					<AppLink href={ctaHref}>
						{ctaLabel}
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>

				{!isFree ? (
					<AppLink
						href={LEARNER_ROUTES.careerQuestSkill(skill.skillNodeId)}
						className="inline-flex items-center justify-center gap-1 pt-0.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
					>
						<span>View skill pathway</span>
						<ArrowUpRightIcon className="size-4" aria-hidden="true" />
					</AppLink>
				) : null}
			</div>
		</aside>
	);
}

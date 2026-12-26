"use client";

import {
	ArrowRightIcon,
	ArrowUpRightIcon,
	CheckCircle2Icon,
	SnowflakeIcon,
} from "lucide-react";
import type { SkillProgress } from "@/api/contracts/learner/scoring";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import {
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
	skill: SkillProgress;
	isFree: boolean;
	isExpired: boolean;
}

export default function SkillMapInspector({
	skill,
	isFree,
	isExpired,
}: SkillMapInspectorProps) {
	const style = skillStatusStyles[skill.status];
	const isUnassessed = skill.status === "not_assessed";
	const masteryPct = Math.round(skill.masteryScore);
	const primaryRecommended = skill.recommendedMissions[0] ?? null;

	// Build clickable "Needs practice" items combining due reviews + weak concepts
	const needsPracticeItems: Array<{
		key: string;
		label: string;
		href: string | null;
	}> = [];
	const seenLabels = new Set<string>();

	for (const rev of skill.dueReviews) {
		const norm = rev.conceptName.toLowerCase();
		if (seenLabels.has(norm)) continue;
		seenLabels.add(norm);
		needsPracticeItems.push({
			key: rev.id,
			label: rev.conceptName,
			href: isFree
				? null
				: `${LEARNER_ROUTES.careerQuestMission(rev.missionId)}?reviewId=${encodeURIComponent(rev.id)}`,
		});
	}

	for (const topic of skill.topics) {
		for (const concept of topic.concepts) {
			if (
				concept.status !== "needs_improvement" &&
				concept.status !== "developing"
			) {
				continue;
			}
			const norm = concept.name.toLowerCase();
			if (seenLabels.has(norm)) continue;
			seenLabels.add(norm);
			needsPracticeItems.push({
				key: concept.conceptId,
				label: concept.name,
				href:
					!isFree && concept.missionId
						? LEARNER_ROUTES.careerQuestMission(concept.missionId)
						: null,
			});
		}
	}

	const visibleNeedsPractice = needsPracticeItems.slice(0, 4);

	const ctaLabel = isFree
		? "Unlock 3-Month Pass"
		: isExpired
			? "Inspect mission"
			: primaryRecommended?.hasDraft
				? "Resume mission"
				: primaryRecommended?.status === "completed"
					? "Review mission"
					: "Start mission";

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
				{!isUnassessed &&
				(skill.freshnessFactor < 1 || skill.decaySuspended) ? (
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
							{skill.decaySuspended ? (
								<span className="font-sans font-normal text-muted-foreground">
									(paused)
								</span>
							) : null}
						</dd>
					</div>
				) : null}
			</dl>

			{/* Needs practice */}
			<div className="flex flex-col gap-2.5 border-t border-border pt-4">
				<h3 className="text-base font-bold text-foreground">Needs practice</h3>
				{visibleNeedsPractice.length > 0 ? (
					<ul className="flex flex-col gap-2 text-sm">
						{visibleNeedsPractice.map((item) => (
							<li key={item.key} className="flex items-center gap-2.5">
								<span
									aria-hidden="true"
									className="size-1.5 shrink-0 bg-highlight"
								/>
								{item.href ? (
									<AppLink
										href={item.href}
										className="text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
									>
										{item.label}
									</AppLink>
								) : (
									<span className="text-foreground">{item.label}</span>
								)}
							</li>
						))}
					</ul>
				) : isUnassessed ? (
					<p className="text-xs/relaxed text-muted-foreground">
						Start the first mission below to map your strengths and gaps in{" "}
						{skill.name}.
					</p>
				) : (
					<p className="inline-flex items-center gap-2 text-xs/relaxed text-success">
						<CheckCircle2Icon className="size-4 shrink-0" aria-hidden="true" />
						<span>All assessed concepts in {skill.name} are on track.</span>
					</p>
				)}
			</div>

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

				<AppLink
					href={LEARNER_ROUTES.careerQuestSkill(skill.skillNodeId)}
					className="inline-flex items-center justify-center gap-1 pt-0.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
				>
					<span>View skill pathway</span>
					<ArrowUpRightIcon className="size-4" aria-hidden="true" />
				</AppLink>
			</div>
		</aside>
	);
}

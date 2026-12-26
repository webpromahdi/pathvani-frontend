"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	ClockIcon,
	LayersIcon,
	ShieldCheckIcon,
	ZapIcon,
} from "lucide-react";
import { useState } from "react";
import type {
	MissionAttempt,
	MissionSessionResponse,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

interface MissionBriefStageProps {
	session: MissionSessionResponse;
	attempt: MissionAttempt | null;
	hasDiscover: boolean;
	isReviewMode: boolean;
	isStarting: boolean;
	onContinue: () => void;
}

export default function MissionBriefStage({
	session,
	attempt,
	hasDiscover,
	isReviewMode,
	isStarting,
	onContinue,
}: MissionBriefStageProps) {
	const [historyOpen, setHistoryOpen] = useState(false);
	const { mission, checkpointMeta, dailyQuestMeta, attemptHistory } = session;

	const challengeCount = mission.content.challenges.length;
	const hasDraftInChallenge =
		attempt?.status === "in_progress" &&
		(attempt.currentStage === "challenge" ||
			attempt.currentStage === "feedback");

	const briefEyebrow = isReviewMode
		? "Targeted review brief"
		: mission.missionType === "chapter_checkpoint"
			? "Checkpoint brief"
			: mission.missionType === "daily_quest"
				? "Daily Quest brief"
				: "Mission brief";

	const headline = mission.content.briefHeadline ?? mission.title;
	const leadText =
		mission.content.workplaceContext || mission.content.missionBrief;

	const outcomes =
		mission.content.learningOutcomes &&
		mission.content.learningOutcomes.length > 0
			? mission.content.learningOutcomes
			: [mission.content.expectedOutcome];

	const ctaLabel = !session.canStartOrEdit
		? hasDiscover
			? "Inspect concept"
			: "View challenge"
		: hasDraftInChallenge
			? "Resume challenge"
			: hasDiscover
				? "Start learning"
				: "Start challenge";

	return (
		<section
			aria-labelledby="brief-stage-heading"
			className="flex flex-col gap-6 border border-border bg-card p-6 sm:p-8"
		>
			<div className="flex flex-col gap-2">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<span className="font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
						{briefEyebrow}
					</span>
					{dailyQuestMeta?.batchCode ? (
						<span className="font-mono text-xs text-muted-foreground">
							Batch {dailyQuestMeta.batchCode}
						</span>
					) : null}
				</div>

				<h2
					id="brief-stage-heading"
					className="text-2xl font-bold tracking-tight text-balance text-foreground sm:text-[1.75rem]"
				>
					{headline}
				</h2>

				<p className="text-[15px]/relaxed text-foreground">{leadText}</p>
			</div>

			{/* 3-Column Tinted Metadata Strip matching Reference Image 4 */}
			<div className="grid grid-cols-1 gap-3 bg-surface px-5 py-3.5 text-sm font-medium text-foreground sm:grid-cols-3 sm:items-center">
				<div className="flex items-center gap-2.5">
					<ClockIcon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<span className="tabular-nums">{mission.estimatedMinutes} min</span>
				</div>
				<div className="flex items-center gap-2.5 sm:justify-center">
					<LayersIcon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<span className="tabular-nums">
						{challengeCount} challenge{challengeCount === 1 ? "" : "s"}
					</span>
				</div>
				<div className="flex items-center gap-2.5 sm:justify-end">
					<ZapIcon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<span className="tabular-nums">Up to {mission.maxXp} XP</span>
				</div>
			</div>

			{/* What you'll learn */}
			<div className="flex flex-col gap-3">
				<h3 className="text-base font-bold text-foreground">
					What you&apos;ll learn
				</h3>
				<ul className="flex flex-col gap-2.5 text-sm/relaxed text-foreground sm:text-[15px]/relaxed">
					{outcomes.map((item) => (
						<li key={item} className="flex items-start gap-2.5">
							<CheckCircle2Icon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>{item}</span>
						</li>
					))}
				</ul>
			</div>

			{/* Independent Chapter Checkpoint policy note (only for checkpoints) */}
			{checkpointMeta ? (
				<div className="flex items-start gap-2.5 border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
					<ShieldCheckIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<p>
						<strong className="font-semibold text-foreground">
							Independent assessment ({mission.passThreshold}% pass):
						</strong>{" "}
						Hints and worked examples are disabled during checkpoint attempts.{" "}
						<span className="font-mono text-foreground">
							{checkpointMeta.attemptsUsedThisWeek}/
							{checkpointMeta.maxAttemptsPerWeek}
						</span>{" "}
						weekly attempts used.
					</p>
				</div>
			) : null}

			{/* Collapsible preserved attempt history (only when learner has prior attempts) */}
			{attemptHistory.length > 0 ? (
				<Collapsible
					open={historyOpen}
					onOpenChange={setHistoryOpen}
					className="border-y border-border"
				>
					<CollapsibleTrigger className="flex w-full items-center justify-between gap-4 py-3 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
						<span>
							Previous attempts ({attemptHistory.length}) — all prior progress
							stays preserved
						</span>
						<ChevronDownIcon
							className={cn(
								"size-4 shrink-0 transition-transform",
								historyOpen && "rotate-180",
							)}
							aria-hidden="true"
						/>
					</CollapsibleTrigger>
					<CollapsibleContent className="pb-3">
						<ul className="divide-y divide-border border border-border bg-surface/50 text-xs">
							{attemptHistory.slice(0, 4).map((hist) => (
								<li
									key={hist.id}
									className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
								>
									<span className="font-mono font-medium text-foreground">
										Attempt #{hist.attemptNumber}
										{hist.isEquivalentRetry ? " · Equivalent retry" : ""}
									</span>
									<span className="font-mono text-muted-foreground">
										{hist.status === "evaluated"
											? `${hist.score}% · ${hist.isIndependent ? "Independent" : "Assisted"}`
											: "Saved draft"}
									</span>
								</li>
							))}
						</ul>
					</CollapsibleContent>
				</Collapsible>
			) : null}

			{/* Card Footer */}
			<div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
				<AppLink
					href={LEARNER_ROUTES.careerQuestSkill(mission.skillId)}
					className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
				>
					<ArrowLeftIcon className="size-4" aria-hidden="true" />
					<span>Back to pathway</span>
				</AppLink>

				<Button
					type="button"
					size="xl"
					disabled={isStarting}
					onClick={onContinue}
					className="w-full sm:w-auto"
				>
					{isStarting ? "Preparing…" : ctaLabel}
					<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>
		</section>
	);
}

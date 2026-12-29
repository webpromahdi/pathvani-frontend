"use client";

import {
	AlertCircleIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	AwardIcon,
	CheckCircle2Icon,
	CheckIcon,
	ChevronDownIcon,
	ClockIcon,
	CopyIcon,
	RefreshCwIcon,
	ShieldAlertIcon,
	ShieldCheckIcon,
	SparklesIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	type ChallengeEvaluationDetail,
	formatDailyQuestShareCardText,
	type LearnerSafeMission,
	type MissionAttempt,
	type MissionCompletionSummaryResponse,
	type MissionSessionResponse,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { LEARNER_ROUTES } from "@/config/routes";
import { useDailyQuestShareCard } from "@/features/learner/career-quest/hooks/use-career-quest";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { cn } from "@/lib/utils";

interface MissionSummaryStageProps {
	enrollmentId: string;
	session: MissionSessionResponse;
	mission: LearnerSafeMission;
	attempt: MissionAttempt;
	completionSummary: MissionCompletionSummaryResponse | null;
	onRetryChallenge: () => void;
	isRetrying: boolean;
	backHref?: string;
	backLabel?: string;
	fallbackCtaHref?: string;
	fallbackCtaLabel?: string;
}

function getShortChallengeTitle(
	detail: ChallengeEvaluationDetail,
	index: number,
): string {
	if (detail.shortTitle) return detail.shortTitle;
	const clean = detail.prompt.replace(/\?$/, "").trim();
	if (clean.length <= 54) return clean;
	return `Challenge ${index + 1}: ${clean.slice(0, 48).trim()}…`;
}

function getResultLabel(status: ChallengeEvaluationDetail["resultStatus"]) {
	switch (status) {
		case "correct":
			return "Correct";
		case "partial":
			return "Partial";
		case "incorrect":
			return "Not quite";
	}
}

export default function MissionSummaryStage({
	enrollmentId,
	session,
	mission,
	attempt,
	completionSummary,
	onRetryChallenge,
	isRetrying,
	backHref: backHrefProp,
	backLabel = "Back to pathway",
	fallbackCtaHref = LEARNER_ROUTES.careerQuest,
	fallbackCtaLabel = "Back to Career Quest",
}: MissionSummaryStageProps) {
	const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
	const { copy } = useCopyToClipboard({ resetDelayMs: 0 });
	const isDailyQuest = mission.missionType === "daily_quest";
	const shareCardQuery = useDailyQuestShareCard(
		enrollmentId,
		isDailyQuest &&
			(attempt.status === "evaluated" || attempt.status === "submitted"),
	);

	const { checkpointQuota } = session;
	const nextRecommendedMission =
		completionSummary?.nextRecommendedMission ?? session.nextRecommendedMission;

	const perChallenge = attempt.evaluation?.perChallenge ?? [];
	const totalChallenges = perChallenge.length || mission.challenges.length;
	const correctCount = perChallenge.filter((c) => c.passed).length;

	const isCheckpoint = mission.missionType === "chapter_checkpoint";
	const canRetry =
		session.canStartOrEdit &&
		(!checkpointQuota || checkpointQuota.canAttemptNow);

	const headingTitle = attempt.passed
		? isCheckpoint
			? "Checkpoint passed"
			: isDailyQuest
				? "Daily Quest complete"
				: "Mission complete"
		: "Attempt saved";

	const masteryLine =
		attempt.evaluation?.evidenceStatusLabel ??
		(attempt.isScoringEligible && attempt.passed
			? "Independent attempt recorded toward Mastery & Readiness Score."
			: !attempt.isIndependent
				? "Completed with learning assistance — excluded from Mastery. Try an equivalent independent retry to earn Mastery evidence."
				: "Saved to history without erasing prior progress. Review missed concepts and try an equivalent independent retry.");

	const toggleRow = (id: string) => {
		setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
	};

	const shareSummaryText = shareCardQuery.data
		? formatDailyQuestShareCardText(shareCardQuery.data)
		: null;

	const copyShareCard = async () => {
		if (!shareSummaryText) return;
		const ok = await copy(shareSummaryText);
		if (ok) {
			toast.success("Answer-free Daily Quest summary copied.");
		} else {
			toast.error("Could not copy automatically. Select the text below.");
		}
	};

	const streakCount = completionSummary?.sprintSync.currentStreak ?? null;
	const scorePct = attempt.score !== null ? Math.round(attempt.score) : null;
	const backHref =
		backHrefProp ??
		(mission.skillNodeId
			? LEARNER_ROUTES.careerQuestSkill(mission.skillNodeId)
			: LEARNER_ROUTES.careerQuest);

	return (
		<section
			aria-labelledby="summary-stage-heading"
			className="flex flex-col gap-6 border border-border bg-card p-6 sm:p-8"
		>
			{/* Outcome Heading */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					{attempt.passed ? (
						<CheckCircle2Icon
							className="size-7 shrink-0 text-success"
							aria-hidden="true"
						/>
					) : (
						<AlertCircleIcon
							className="size-7 shrink-0 text-warning"
							aria-hidden="true"
						/>
					)}
					<h2
						id="summary-stage-heading"
						className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]"
					>
						{headingTitle}
					</h2>
				</div>
				{attempt.evaluation?.technicalAccuracyLabel ? (
					<span className="bg-surface px-3 py-1 font-mono text-xs font-medium text-foreground">
						{attempt.evaluation.technicalAccuracyLabel}
					</span>
				) : null}
			</div>

			{/* 3-Column Tinted Metrics Strip */}
			<dl className="grid grid-cols-1 divide-y divide-border bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
				<div className="flex flex-col items-center gap-0.5 px-4 py-4 text-center">
					<dd className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
						{perChallenge.length > 0
							? `${correctCount} of ${totalChallenges}`
							: scorePct !== null
								? `${scorePct}%`
								: "—"}
					</dd>
					<dt className="text-xs text-muted-foreground">
						{scorePct !== null
							? `Correct answers (${scorePct}%)`
							: "Correct answers"}
					</dt>
				</div>

				<div className="flex flex-col items-center gap-0.5 px-4 py-4 text-center">
					<dd className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
						+{attempt.xpAwarded} XP
					</dd>
					<dt className="text-xs text-muted-foreground">XP earned</dt>
				</div>

				<div className="flex flex-col items-center gap-0.5 px-4 py-4 text-center">
					<dd className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
						{streakCount !== null
							? `${streakCount} ${streakCount === 1 ? "day" : "days"}`
							: attempt.isIndependent
								? "Independent"
								: "Assisted"}
					</dd>
					<dt className="text-xs text-muted-foreground">
						{streakCount !== null ? "Practice streak" : "Attempt mode"}
					</dt>
				</div>
			</dl>

			{attempt.xpCapNote ? (
				<p className="text-xs text-muted-foreground">{attempt.xpCapNote}</p>
			) : null}

			{/* Live Server Mastery / Readiness / Achievement Deltas */}
			{completionSummary ? (
				<div className="grid gap-3 sm:grid-cols-2">
					{completionSummary.scoring.recordedToScoreLedger ? (
						<div className="border border-border bg-surface px-4 py-3 text-xs/relaxed">
							<p className="font-mono text-[11px] font-semibold text-primary uppercase">
								Score Ledger updated
							</p>
							<p className="mt-1 text-foreground">
								{completionSummary.scoring.masteryDelta.skillName &&
								completionSummary.scoring.masteryDelta.after !== null
									? `${completionSummary.scoring.masteryDelta.skillName} Mastery: ${Math.round(completionSummary.scoring.masteryDelta.before ?? 0)}% → ${Math.round(completionSummary.scoring.masteryDelta.after)}%`
									: `Overall Mastery: ${Math.round(completionSummary.scoring.masteryDelta.overallBefore)}% → ${Math.round(completionSummary.scoring.masteryDelta.overallAfter)}%`}
							</p>
							<p className="mt-0.5 font-mono text-muted-foreground">
								Pre-Mentor:{" "}
								{completionSummary.scoring.readinessDelta.preMentorBefore.toFixed(
									1,
								)}{" "}
								→{" "}
								{completionSummary.scoring.readinessDelta.preMentorAfter.toFixed(
									1,
								)}
								{completionSummary.scoring.freshnessRestored
									? " · Freshness restored"
									: ""}
							</p>
						</div>
					) : null}

					{completionSummary.achievements.newlyEarned.length > 0 ? (
						<div className="border border-primary/35 bg-surface px-4 py-3 text-xs/relaxed">
							<p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-primary uppercase">
								<AwardIcon className="size-3.5" aria-hidden="true" />
								New achievement unlocked
							</p>
							<ul className="mt-1 flex flex-col gap-0.5 text-foreground">
								{completionSummary.achievements.newlyEarned.map((ach) => (
									<li key={ach.code} className="font-medium">
										{ach.title}
									</li>
								))}
							</ul>
						</div>
					) : null}
				</div>
			) : null}

			{completionSummary && completionSummary.reviewUpdates.length > 0 ? (
				<div className="border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
					<p className="font-semibold text-foreground">
						Targeted Review schedule updated
					</p>
					<ul className="mt-1 flex flex-col gap-0.5">
						{completionSummary.reviewUpdates.map((upd) => (
							<li key={upd.reviewItemId}>
								<span className="font-medium text-foreground">
									{upd.conceptName}
								</span>{" "}
								—{" "}
								{upd.action === "mastered"
									? "Mastered in spaced repetition"
									: upd.action === "advanced"
										? `Interval advanced to ${upd.intervalDays}d (next ${upd.nextReviewDate})`
										: upd.action === "retained_assisted"
											? "Saved in history (assisted attempt does not advance interval)"
											: `Scheduled for review on ${upd.nextReviewDate}`}
							</li>
						))}
					</ul>
				</div>
			) : null}

			{/* Expandable Challenge Results Accordion */}
			{perChallenge.length > 0 ? (
				<div className="flex flex-col gap-3">
					<h3 className="text-base font-bold text-foreground">
						Challenge results
					</h3>
					<div className="divide-y divide-border border border-border">
						{perChallenge.map((ch, idx) => {
							const isOpen = Boolean(expandedIds[ch.challengeId]);
							const numberLabel = String(idx + 1).padStart(2, "0");
							const isCorrect = ch.resultStatus === "correct";
							const isPartial = ch.resultStatus === "partial";

							return (
								<Collapsible
									key={ch.challengeId}
									open={isOpen}
									onOpenChange={() => toggleRow(ch.challengeId)}
								>
									<CollapsibleTrigger className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-surface/60">
										<div className="flex min-w-0 items-center gap-3">
											{isCorrect ? (
												<span
													aria-hidden="true"
													className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground"
												>
													<CheckIcon className="size-3 stroke-[2.75]" />
												</span>
											) : (
												<AlertCircleIcon
													className={cn(
														"size-5 shrink-0",
														isPartial
															? "text-warning"
															: "text-highlight-strong",
													)}
													aria-hidden="true"
												/>
											)}
											<span className="font-mono text-xs font-semibold text-primary tabular-nums">
												{numberLabel}
											</span>
											<span className="truncate text-sm font-medium text-foreground">
												{getShortChallengeTitle(ch, idx)}
											</span>
										</div>

										<div className="flex shrink-0 items-center gap-2.5 text-xs text-muted-foreground">
											<span
												className={cn(
													"font-medium",
													isCorrect
														? "text-muted-foreground"
														: isPartial
															? "text-warning"
															: "text-highlight-strong",
												)}
											>
												{getResultLabel(ch.resultStatus)}
											</span>
											<ChevronDownIcon
												className={cn(
													"size-4 text-primary transition-transform",
													isOpen && "rotate-180",
												)}
												aria-hidden="true"
											/>
										</div>
									</CollapsibleTrigger>

									<CollapsibleContent className="border-t border-border bg-surface/60 px-4 py-4">
										<div className="flex flex-col gap-2.5 text-xs/relaxed">
											<div className="flex flex-wrap items-baseline justify-between gap-2">
												<p className="font-medium text-foreground">
													{ch.prompt}
												</p>
												<span className="font-mono text-muted-foreground tabular-nums">
													{Math.round(ch.score)}/{Math.round(ch.maxPoints)} pts
												</span>
											</div>
											{ch.userAnswerDisplay ? (
												<p className="text-muted-foreground">
													<strong className="font-semibold text-foreground">
														Your answer:
													</strong>{" "}
													{ch.userAnswerDisplay}
												</p>
											) : null}
											{ch.keyFormula ? (
												<p className="font-mono text-xs font-semibold text-primary">
													{ch.keyFormula}
												</p>
											) : null}
											<p className="text-muted-foreground">
												{ch.referenceExplanation}
											</p>
										</div>
									</CollapsibleContent>
								</Collapsible>
							);
						})}
					</div>
				</div>
			) : null}

			{/* Mastery Eligibility Line */}
			<div className="flex items-start gap-2.5 text-sm text-foreground">
				{attempt.isScoringEligible && attempt.passed ? (
					<ShieldCheckIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
				) : (
					<ShieldAlertIcon
						className="mt-0.5 size-4 shrink-0 text-warning"
						aria-hidden="true"
					/>
				)}
				<p>{masteryLine}</p>
			</div>

			{/* Checkpoint weekly attempts note */}
			{isCheckpoint && checkpointQuota ? (
				<div className="border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
					<strong className="font-semibold text-foreground">
						Weekly checkpoint attempts:{" "}
						<span className="font-mono">
							{checkpointQuota.attemptsUsedThisWeek}/
							{checkpointQuota.maxAttemptsPerWeek}
						</span>
						.
					</strong>{" "}
					{checkpointQuota.canAttemptNow
						? "Equivalent independent retries stay available if you want to improve your Mastery score."
						: (checkpointQuota.blockedReason ??
							"Weekly attempt limit reached. Review chapter missions and try again next week.")}
				</div>
			) : null}

			{/* Daily Quest answer-free shareable card */}
			{isDailyQuest && shareSummaryText ? (
				<div className="flex flex-col gap-3 border border-border bg-surface p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div>
							<p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.1em] text-primary uppercase">
								<SparklesIcon className="size-3.5" aria-hidden="true" />
								Answer-free result card
							</p>
							<p className="text-xs text-muted-foreground">
								Share your Daily Quest completion without revealing questions or
								answers.
							</p>
						</div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => {
								void copyShareCard();
							}}
						>
							<CopyIcon data-icon="inline-start" aria-hidden="true" />
							Copy summary
						</Button>
					</div>
					<p className="border border-border bg-background px-3 py-2 font-mono text-xs text-foreground">
						{shareSummaryText}
					</p>
				</div>
			) : null}

			{/* Up Next Tinted Strip */}
			{nextRecommendedMission ? (
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-surface px-4 py-3 text-sm">
					<span className="font-semibold text-primary">Up next</span>
					<span aria-hidden="true" className="h-4 w-px bg-border" />
					<span className="font-bold text-foreground">
						{nextRecommendedMission.title}
					</span>
					<span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
						<ClockIcon className="size-3.5" aria-hidden="true" />
						{nextRecommendedMission.estimatedMinutes} min
					</span>
				</div>
			) : null}

			{/* Card Footer */}
			<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
				<div className="flex flex-wrap items-center gap-4">
					<AppLink
						href={backHref}
						className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
					>
						<ArrowLeftIcon className="size-4" aria-hidden="true" />
						<span>{backLabel}</span>
					</AppLink>

					{(!attempt.passed || !attempt.isIndependent) && canRetry ? (
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={isRetrying}
							onClick={onRetryChallenge}
						>
							<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
							{attempt.isIndependent ? "Equivalent retry" : "Independent retry"}
						</Button>
					) : null}
				</div>

				{nextRecommendedMission ? (
					<Button asChild size="xl" className="w-full sm:w-auto">
						<AppLink
							href={LEARNER_ROUTES.careerQuestMission(
								nextRecommendedMission.id,
							)}
						>
							Next mission
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
				) : (
					<Button asChild size="xl" className="w-full sm:w-auto">
						<AppLink href={fallbackCtaHref}>
							{fallbackCtaLabel}
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
				)}
			</div>
		</section>
	);
}

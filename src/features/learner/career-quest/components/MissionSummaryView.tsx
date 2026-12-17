"use client";

import {
	ArrowRightIcon,
	BookOpenIcon,
	CheckCircle2Icon,
	CopyIcon,
	RefreshCwIcon,
	ShieldCheckIcon,
	SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";
import type {
	MissionAttempt,
	MissionSessionResponse,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";

export default function MissionSummaryView({
	session,
	attempt,
	onReviewConcept,
	onRetryChallenge,
	isRetrying,
}: {
	session: MissionSessionResponse;
	attempt: MissionAttempt;
	onReviewConcept: () => void;
	onRetryChallenge: () => void;
	isRetrying: boolean;
}) {
	const { mission, checkpointMeta, dailyQuestMeta, nextRecommendedMission } =
		session;
	const isCheckpoint = mission.missionType === "chapter_checkpoint";
	const isDailyQuest = mission.missionType === "daily_quest";
	const canRetry =
		session.canStartOrEdit &&
		(!checkpointMeta || checkpointMeta.canStartNewAttempt);

	const copyShareCard = async () => {
		if (!dailyQuestMeta?.shareSummaryText) return;
		try {
			await navigator.clipboard.writeText(dailyQuestMeta.shareSummaryText);
			toast.success("Answer-free Daily Quest summary copied.");
		} catch {
			toast.error(
				"Could not copy automatically. Select and copy the text below.",
			);
		}
	};

	return (
		<section aria-labelledby="summary-heading" className="flex flex-col gap-8">
			<div className="flex flex-col gap-3 border-b pb-6">
				<span className="font-mono text-xs tracking-[0.14em] text-primary uppercase">
					{isCheckpoint
						? "Chapter Checkpoint Summary"
						: isDailyQuest
							? "Daily Quest Complete"
							: "Mission Progress Saved"}
				</span>
				<h2
					id="summary-heading"
					className="text-2xl font-semibold text-foreground"
				>
					{attempt.passed
						? attempt.isIndependent
							? "Progress saved and independent evidence recorded"
							: "Assisted practice completed"
						: "Attempt saved — keep building on what you practiced"}
				</h2>
				<p className="text-sm/relaxed text-muted-foreground">
					{isCheckpoint && !attempt.passed
						? "Your previously completed missions, legitimate XP, and achievements remain untouched. Review the chapter concepts and start an equivalent independent retry when ready."
						: isCheckpoint && attempt.passed
							? "Passing this checkpoint independently updates your Skill Map, unlocks dependent chapters, and counts toward Professional Mock Interview eligibility."
							: "Completing a lesson records preparation progress. Only eligible independent assessments contribute to Mastery; professional Readiness Score updates separately."}
				</p>
			</div>

			<dl className="grid gap-6 border-b pb-6 sm:grid-cols-3">
				<div className="flex flex-col gap-1">
					<dt className="font-mono text-xs text-muted-foreground uppercase">
						Attempt Result
					</dt>
					<dd className="flex items-center gap-2 font-mono text-2xl font-semibold text-foreground">
						<span>{attempt.score ?? 0}%</span>
						<span className="text-xs font-normal text-muted-foreground">
							({attempt.passed ? "Passed" : "Review needed"})
						</span>
					</dd>
				</div>

				<div className="flex flex-col gap-1">
					<dt className="font-mono text-xs text-muted-foreground uppercase">
						Eligible XP Earned
					</dt>
					<dd className="flex items-center gap-1.5 font-mono text-2xl font-semibold text-foreground">
						<SparklesIcon className="size-4 text-primary" aria-hidden="true" />
						<span>+{attempt.xpAwarded} XP</span>
					</dd>
					{attempt.xpCapNote ? (
						<p className="text-xs text-muted-foreground">{attempt.xpCapNote}</p>
					) : (
						<p className="text-xs text-muted-foreground">
							XP tracks Career Road progression only, separate from Readiness
							Score.
						</p>
					)}
				</div>

				<div className="flex flex-col gap-1">
					<dt className="font-mono text-xs text-muted-foreground uppercase">
						Assessment Evidence
					</dt>
					<dd className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
						<ShieldCheckIcon
							className="size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							{attempt.isScoringEligible
								? "Eligible for Mastery"
								: "Assisted (Excluded from Mastery)"}
						</span>
					</dd>
					<p className="text-xs text-muted-foreground">
						Recorded in your append-only Score Ledger and synced with Sprint.
					</p>
				</div>
			</dl>

			{isCheckpoint && checkpointMeta ? (
				<div className="border-l-2 border-primary bg-surface px-4 py-3 text-sm/relaxed text-muted-foreground">
					<p className="font-medium text-foreground">
						Checkpoint attempts used this week:{" "}
						<span className="font-mono">
							{checkpointMeta.attemptsUsedThisWeek}/
							{checkpointMeta.maxAttemptsPerWeek}
						</span>
					</p>
					<p className="mt-0.5 text-xs">
						{checkpointMeta.canStartNewAttempt
							? "You can start an equivalent independent retry if you want to improve your score."
							: "Weekly checkpoint attempt limit reached. Review chapter missions and try again next week."}
					</p>
				</div>
			) : null}

			{isDailyQuest && dailyQuestMeta?.shareSummaryText ? (
				<div className="flex flex-col gap-3 border bg-surface p-5">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div>
							<p className="font-mono text-xs tracking-wider text-primary uppercase">
								Answer-free shareable summary
							</p>
							<p className="text-xs text-muted-foreground">
								Share your Daily Quest completion locally without revealing
								prompts or answers.
							</p>
						</div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={copyShareCard}
							className="gap-1.5"
						>
							<CopyIcon className="size-3.5" aria-hidden="true" />
							Copy Summary
						</Button>
					</div>
					<p className="border bg-background px-3.5 py-2.5 font-mono text-xs text-foreground">
						{dailyQuestMeta.shareSummaryText}
					</p>
				</div>
			) : null}

			{/* Next step & contextual actions */}
			<div className="flex flex-col gap-4">
				{nextRecommendedMission ? (
					<div className="flex flex-col gap-2 border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
								Recommended next step
							</p>
							<p className="text-sm font-semibold text-foreground">
								{nextRecommendedMission.title}
							</p>
							<p className="text-xs text-muted-foreground">
								{nextRecommendedMission.chapterTitle}
							</p>
						</div>
						<Button asChild size="lg" className="shrink-0">
							<AppLink
								href={LEARNER_ROUTES.careerQuestMission(
									nextRecommendedMission.id,
								)}
							>
								Continue
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					</div>
				) : null}

				<div className="flex flex-wrap gap-3">
					{!nextRecommendedMission ? (
						<Button asChild size="xl">
							<AppLink href={LEARNER_ROUTES.careerQuest}>
								<CheckCircle2Icon data-icon="inline-start" />
								Return to Career Quest
							</AppLink>
						</Button>
					) : (
						<Button asChild variant="outline" size="lg">
							<AppLink href={LEARNER_ROUTES.careerQuest}>
								Return to Career Quest
							</AppLink>
						</Button>
					)}

					{mission.content.discoverStage ? (
						<Button
							type="button"
							variant="outline"
							size="lg"
							onClick={onReviewConcept}
						>
							<BookOpenIcon data-icon="inline-start" />
							Review Concept
						</Button>
					) : null}

					{canRetry ? (
						<Button
							type="button"
							variant={
								!attempt.passed || !attempt.isIndependent
									? "default"
									: "outline"
							}
							size="lg"
							disabled={isRetrying}
							onClick={onRetryChallenge}
						>
							<RefreshCwIcon data-icon="inline-start" />
							{attempt.isIndependent
								? "Retry with Equivalent Question"
								: "Independent Equivalent Retry"}
						</Button>
					) : null}

					<Button asChild variant="ghost" size="lg">
						<AppLink href={LEARNER_ROUTES.skillMap}>View Skill Map</AppLink>
					</Button>
				</div>
			</div>
		</section>
	);
}

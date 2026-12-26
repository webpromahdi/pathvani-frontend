"use client";

import {
	AlertCircleIcon,
	ArrowRightIcon,
	BookOpenIcon,
	CheckCircle2Icon,
	LightbulbIcon,
	RefreshCwIcon,
	ShieldAlertIcon,
	ShieldCheckIcon,
} from "lucide-react";
import type {
	ChallengeEvaluationDetail,
	MissionAttempt,
} from "@/api/contracts/learner/career-quest";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MissionFeedbackStageProps {
	attempt: MissionAttempt;
	detail: ChallengeEvaluationDetail;
	eligibilityReason?: string | null;
	recommendedNextAction?: string | null;
	challengeIndex: number;
	totalChallenges: number;
	hasNextChallenge: boolean;
	hasDiscover: boolean;
	canRetry: boolean;
	isRetrying: boolean;
	onReviewConcept: () => void;
	onRetryChallenge: () => void;
	onNextOrSummary: () => void;
}

export default function MissionFeedbackStage({
	attempt,
	detail,
	eligibilityReason,
	recommendedNextAction,
	challengeIndex,
	totalChallenges,
	hasNextChallenge,
	hasDiscover,
	canRetry,
	isRetrying,
	onReviewConcept,
	onRetryChallenge,
	onNextOrSummary,
}: MissionFeedbackStageProps) {
	const isCorrect = detail.resultStatus === "correct";
	const isPartial = detail.resultStatus === "partial";
	const isIndependent = attempt.isIndependent;

	const statusTitle = isCorrect
		? "Correct"
		: isPartial
			? "Partially correct"
			: "Not quite";

	const statusColorClass = isCorrect
		? "text-success"
		: isPartial
			? "text-warning"
			: "text-highlight-strong";

	const explanationHeading = isCorrect
		? "Why this is correct"
		: isPartial
			? "What to refine"
			: "How to think about it";

	const answerPreview = detail.userAnswerDisplay
		? detail.userAnswerDisplay.length > 64
			? `${detail.userAnswerDisplay.slice(0, 64).trim()}…`
			: detail.userAnswerDisplay
		: `${Math.round(detail.score)}/${Math.round(detail.maxPoints)} pts`;

	const promptRecap = detail.scenario
		? `${detail.scenario} ${detail.prompt}`
		: detail.prompt;

	const tipText =
		detail.takeawayTip ??
		recommendedNextAction ??
		detail.recommendedAction ??
		(isCorrect
			? "Carry this principle forward — you can revisit Discover anytime from the mission stepper."
			: detail.missingOrIncorrect[0]
				? `Focus next on: ${detail.missingOrIncorrect[0]}`
				: "Review the concept explanation and try an equivalent independent retry.");

	const showDetailLists =
		detail.correctlyExplained.length > 0 ||
		detail.missingOrIncorrect.length > 0;

	return (
		<section
			aria-labelledby="feedback-stage-heading"
			className="flex flex-col gap-5 border border-border bg-card p-6 sm:p-8"
		>
			{/* Top Meta Bar */}
			<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
				<span className="font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
					Challenge {challengeIndex + 1} of {totalChallenges}
				</span>

				<span
					className={cn(
						"inline-flex items-center gap-1.5 text-xs font-medium",
						isIndependent ? "text-foreground" : "text-warning",
					)}
				>
					{isIndependent ? (
						<ShieldCheckIcon
							className="size-4 text-primary"
							aria-hidden="true"
						/>
					) : (
						<ShieldAlertIcon
							className="size-4 text-warning"
							aria-hidden="true"
						/>
					)}
					<span>
						{isIndependent ? "Independent attempt" : "Assisted attempt"}
					</span>
				</span>
			</div>

			{/* Status + Your Answer Banner */}
			<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
				<div className="inline-flex items-center gap-2">
					{isCorrect ? (
						<CheckCircle2Icon
							className="size-6 shrink-0 text-success"
							aria-hidden="true"
						/>
					) : (
						<AlertCircleIcon
							className={cn("size-6 shrink-0", statusColorClass)}
							aria-hidden="true"
						/>
					)}
					<h2
						id="feedback-stage-heading"
						className={cn("text-xl font-bold tracking-tight", statusColorClass)}
					>
						{statusTitle}
					</h2>
				</div>

				<span
					aria-hidden="true"
					className="hidden h-5 w-px bg-border sm:inline-block"
				/>

				<p className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
					Your answer:{" "}
					<span className="font-semibold text-foreground">{answerPreview}</span>
				</p>
			</div>

			{/* Original Question Recap */}
			<p className="text-sm/relaxed text-foreground sm:text-[15px]/relaxed">
				{promptRecap}
			</p>

			{/* Tinted Explanation Panel */}
			<div className="flex flex-col gap-2.5 bg-surface px-5 py-4">
				<p className="text-xs font-bold text-primary">{explanationHeading}</p>

				{detail.keyFormula ? (
					<p className="font-mono text-lg font-bold tracking-tight text-primary sm:text-xl">
						{detail.keyFormula}
					</p>
				) : null}

				<p className="text-sm/relaxed text-foreground">
					{detail.referenceExplanation}
				</p>

				{showDetailLists ? (
					<div className="mt-1 grid gap-3 border-t border-border pt-3 text-xs/relaxed sm:grid-cols-2">
						{detail.correctlyExplained.length > 0 ? (
							<div className="flex flex-col gap-1.5">
								<p className="font-mono text-[11px] font-semibold text-success uppercase">
									Understood
								</p>
								<ul className="flex flex-col gap-1 text-foreground">
									{detail.correctlyExplained.map((item) => (
										<li key={item} className="flex items-start gap-1.5">
											<CheckCircle2Icon
												className="mt-0.5 size-3.5 shrink-0 text-success"
												aria-hidden="true"
											/>
											<span>{item}</span>
										</li>
									))}
								</ul>
							</div>
						) : null}
						{detail.missingOrIncorrect.length > 0 ? (
							<div className="flex flex-col gap-1.5">
								<p className="font-mono text-[11px] font-semibold text-highlight-strong uppercase">
									To refine
								</p>
								<ul className="flex flex-col gap-1 text-foreground">
									{detail.missingOrIncorrect.map((item) => (
										<li key={item} className="flex items-start gap-1.5">
											<span
												aria-hidden="true"
												className="mt-1.5 size-1.5 shrink-0 bg-highlight"
											/>
											<span>{item}</span>
										</li>
									))}
								</ul>
							</div>
						) : null}
					</div>
				) : null}
			</div>

			{/* Lightbulb Key Takeaway Line */}
			<div className="flex items-start gap-2.5 text-sm/relaxed text-foreground">
				<LightbulbIcon
					className="mt-0.5 size-4 shrink-0 text-primary"
					aria-hidden="true"
				/>
				<p>{tipText}</p>
			</div>

			{eligibilityReason ? (
				<p className="text-xs/relaxed text-muted-foreground">
					{eligibilityReason}
				</p>
			) : !isIndependent ? (
				<p className="text-xs/relaxed text-muted-foreground">
					Because learning assistance was used in this attempt, feedback is
					saved without updating Mastery. You can launch an equivalent
					independent retry to record Mastery evidence.
				</p>
			) : null}

			{/* Card Footer */}
			<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
				<div className="flex flex-wrap items-center gap-4">
					{hasDiscover ? (
						<Button
							type="button"
							variant="ghost"
							size="lg"
							onClick={onReviewConcept}
							className="px-1.5 text-sm font-medium text-primary hover:bg-transparent hover:text-primary/80"
						>
							<BookOpenIcon data-icon="inline-start" aria-hidden="true" />
							Review concept
						</Button>
					) : null}

					{!isCorrect && canRetry ? (
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={isRetrying}
							onClick={onRetryChallenge}
						>
							<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
							Equivalent retry
						</Button>
					) : null}
				</div>

				<Button
					type="button"
					size="xl"
					onClick={onNextOrSummary}
					className="w-full sm:w-auto"
				>
					{hasNextChallenge ? "Next challenge" : "View summary"}
					<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>
		</section>
	);
}

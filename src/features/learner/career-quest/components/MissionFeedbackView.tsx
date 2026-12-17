"use client";

import {
	AlertCircleIcon,
	CheckCircle2Icon,
	InfoIcon,
	ShieldAlertIcon,
	ShieldCheckIcon,
} from "lucide-react";
import type {
	AssessmentFeedback,
	MissionAttempt,
} from "@/api/contracts/learner/career-quest";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function MissionFeedbackView({
	attempt,
	feedback,
}: {
	attempt: MissionAttempt;
	feedback: AssessmentFeedback;
}) {
	return (
		<section aria-labelledby="feedback-heading" className="flex flex-col gap-8">
			{/* Prototype simulation transparency notice */}
			<div
				role="note"
				className="flex items-start gap-2.5 border bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground"
			>
				<InfoIcon
					className="mt-0.5 size-4 shrink-0 text-primary"
					aria-hidden="true"
				/>
				<p>
					<strong className="font-medium text-foreground">
						Prototype simulated evaluation:
					</strong>{" "}
					This feedback is generated deterministically from concept criteria in
					the local prototype — not a live AI model. Equivalent valid technical
					wording is accepted rather than requiring verbatim reference matches.
				</p>
			</div>

			{/* Outcome & Evidence Summary */}
			<div className="flex flex-col gap-4 border-b pb-6">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="flex flex-wrap items-center gap-2.5">
						<span
							className={cn(
								"inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-xs font-medium",
								feedback.passed
									? "border-success/35 bg-success/5 text-success"
									: "border-warning/40 bg-warning/5 text-warning",
							)}
						>
							{feedback.passed ? (
								<CheckCircle2Icon className="size-3.5" aria-hidden="true" />
							) : (
								<AlertCircleIcon className="size-3.5" aria-hidden="true" />
							)}
							{feedback.passed ? "Passed" : "Not yet passed"}
						</span>
						<Badge variant="outline" className="font-mono text-xs font-normal">
							{feedback.technicalAccuracyLabel}
						</Badge>
					</div>

					<div className="flex items-baseline gap-1 font-mono">
						<span className="text-3xl font-semibold text-foreground">
							{feedback.score}%
						</span>
						<span className="text-xs text-muted-foreground">score</span>
					</div>
				</div>

				<h2
					id="feedback-heading"
					className="text-xl font-semibold text-foreground"
				>
					Immediate Feedback Report
				</h2>

				{/* Mastery evidence distinction */}
				<div
					className={cn(
						"flex items-start gap-2.5 border-l-2 px-4 py-3 text-sm/relaxed",
						feedback.isScoringEligible
							? "border-success bg-surface text-foreground"
							: "border-warning bg-surface text-foreground",
					)}
				>
					{feedback.isScoringEligible ? (
						<ShieldCheckIcon
							className="mt-0.5 size-4 shrink-0 text-success"
							aria-hidden="true"
						/>
					) : (
						<ShieldAlertIcon
							className="mt-0.5 size-4 shrink-0 text-warning"
							aria-hidden="true"
						/>
					)}
					<div>
						<p className="font-medium">{feedback.evidenceStatusLabel}</p>
						{!feedback.isIndependentEvidence ? (
							<p className="mt-0.5 text-xs text-muted-foreground">
								Assistance used in Attempt #{attempt.attemptNumber}:{" "}
								{[
									attempt.usedHint ? "Hint" : null,
									attempt.usedWorkedExample ? "Worked Example" : null,
									attempt.usedReview ? "Review" : null,
									attempt.usedSimplerPractice ? "Simpler Practice" : null,
								]
									.filter(Boolean)
									.join(", ")}
								. Start an equivalent independent retry to establish Mastery
								evidence.
							</p>
						) : null}
					</div>
				</div>
			</div>

			{/* Structured report sections separated cleanly by dividers */}
			<div className="grid gap-8 sm:grid-cols-2">
				<div className="flex flex-col gap-2.5">
					<h3 className="font-mono text-xs font-medium tracking-[0.12em] text-success uppercase">
						Correctly understood concepts
					</h3>
					{feedback.correctlyExplained.length > 0 ? (
						<ul className="flex flex-col gap-2 text-sm/relaxed text-foreground">
							{feedback.correctlyExplained.map((item) => (
								<li key={item} className="flex items-start gap-2">
									<CheckCircle2Icon
										className="mt-1 size-3.5 shrink-0 text-success"
										aria-hidden="true"
									/>
									<span>{item}</span>
								</li>
							))}
						</ul>
					) : (
						<p className="text-sm text-muted-foreground">
							No core concept criteria were clearly matched yet. Review the
							reference explanation below before retrying.
						</p>
					)}
				</div>

				<div className="flex flex-col gap-2.5">
					<h3 className="font-mono text-xs font-medium tracking-[0.12em] text-highlight-strong uppercase">
						Missing or incorrect concepts
					</h3>
					{feedback.missingOrIncorrect.length > 0 ? (
						<ul className="flex flex-col gap-2 text-sm/relaxed text-foreground">
							{feedback.missingOrIncorrect.map((item) => (
								<li key={item} className="flex items-start gap-2">
									<AlertCircleIcon
										className="mt-1 size-3.5 shrink-0 text-highlight-strong"
										aria-hidden="true"
									/>
									<span>{item}</span>
								</li>
							))}
						</ul>
					) : (
						<p className="text-sm text-muted-foreground">
							All required concepts for this challenge were covered.
						</p>
					)}
				</div>
			</div>

			<dl className="divide-y border-y text-sm/relaxed">
				<div className="grid gap-2 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
					<dt className="font-medium text-foreground">Identified strength</dt>
					<dd className="text-muted-foreground">{feedback.strength}</dd>
				</div>
				<div className="grid gap-2 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
					<dt className="font-medium text-foreground">Improvement point</dt>
					<dd className="text-muted-foreground">{feedback.improvementPoint}</dd>
				</div>
				<div className="grid gap-2 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
					<dt className="font-medium text-foreground">Reference explanation</dt>
					<dd className="whitespace-pre-line text-foreground">
						{feedback.referenceExplanation}
					</dd>
				</div>
				<div className="grid gap-2 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
					<dt className="font-medium text-foreground">
						Recommended next action
					</dt>
					<dd className="font-medium text-primary">
						{feedback.recommendedAction}
					</dd>
				</div>
			</dl>

			{feedback.perChallenge.length > 1 ? (
				<div className="flex flex-col gap-3">
					<h3 className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
						Per-challenge breakdown
					</h3>
					<ul className="divide-y border-y">
						{feedback.perChallenge.map((ch, idx) => (
							<li
								key={ch.challengeId}
								className="flex flex-col gap-1 py-3.5 text-sm"
							>
								<div className="flex items-center justify-between gap-4">
									<span className="font-medium text-foreground">
										Challenge {idx + 1}: {ch.prompt}
									</span>
									<span className="shrink-0 font-mono text-xs text-muted-foreground">
										{ch.score}/{ch.maxPoints} pts
									</span>
								</div>
								<p className="text-xs/relaxed text-muted-foreground">
									{ch.referenceExplanation}
								</p>
							</li>
						))}
					</ul>
				</div>
			) : null}
		</section>
	);
}

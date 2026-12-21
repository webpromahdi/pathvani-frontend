"use client";

import {
	ArrowRightIcon,
	CheckIcon,
	CircleCheckIcon,
	CircleIcon,
	FlagIcon,
	Loader2Icon,
} from "lucide-react";
import type {
	AssessmentQuestion,
	ResponseMap,
} from "@/api/contracts/assessment";
import type { DiagnosticReviewSummary } from "@/api/contracts/learner/diagnostic";
import { countAnswered, isAnswered } from "@/features/assessment/lib";
import { cn } from "@/lib/utils";

type AssessmentReviewSummaryProps = {
	questions: AssessmentQuestion[];
	responses: ResponseMap;
	flaggedIds: readonly string[];
	reviewSummary?: DiagnosticReviewSummary | null;
	isSyncingReview?: boolean;
	onEdit: (index: number) => void;
};

export default function AssessmentReviewSummary({
	questions,
	responses,
	flaggedIds,
	reviewSummary,
	isSyncingReview = false,
	onEdit,
}: AssessmentReviewSummaryProps) {
	const answered =
		reviewSummary?.answeredCount ?? countAnswered(questions, responses);
	const totalQuestions = reviewSummary?.totalQuestions ?? questions.length;
	const unanswered =
		reviewSummary?.unansweredCount ?? totalQuestions - answered;
	const flaggedSet = new Set(flaggedIds);
	const flaggedCount =
		reviewSummary?.flaggedCount ??
		questions.filter((q) => flaggedSet.has(q.id)).length;

	const rows =
		reviewSummary && reviewSummary.questions.length > 0
			? reviewSummary.questions.map((item, idx) => ({
					key: item.questionId,
					questionNumber: item.questionNumber,
					index: idx,
					done: item.answered,
					flagged: item.flagged,
					topic: item.topic,
				}))
			: questions.map((question, idx) => ({
					key: question.id,
					questionNumber: idx + 1,
					index: idx,
					done: isAnswered(responses[question.id]),
					flagged: flaggedSet.has(question.id),
					topic: question.topic,
				}));

	return (
		<section aria-labelledby="review-title" className="flex flex-col">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
					<span aria-hidden="true" className="size-2 bg-highlight" />
					Final review
				</p>
				{isSyncingReview ? (
					<span
						role="status"
						aria-live="polite"
						className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
					>
						<Loader2Icon
							className="size-3.5 animate-spin text-primary"
							aria-hidden="true"
						/>
						<span>Syncing review…</span>
					</span>
				) : null}
			</div>
			<h1
				id="review-title"
				className="mt-2.5 text-2xl font-bold tracking-tight text-foreground sm:text-[2rem]"
			>
				Review your answers
			</h1>

			<dl
				aria-label="Answer summary"
				className="mt-6 grid grid-cols-1 divide-y divide-border bg-secondary/75 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
			>
				<div className="flex items-center justify-center gap-2.5 px-4 py-4 sm:py-5">
					<CircleCheckIcon
						className="size-5 shrink-0 stroke-[1.7] text-primary"
						aria-hidden="true"
					/>
					<dt className="sr-only">Answered questions</dt>
					<dd className="text-sm font-semibold text-foreground sm:text-[15px]">
						{answered} answered
					</dd>
				</div>
				<div className="flex items-center justify-center gap-2.5 px-4 py-4 sm:py-5">
					<CircleIcon
						className="size-5 shrink-0 stroke-[1.7] text-primary"
						aria-hidden="true"
					/>
					<dt className="sr-only">Unanswered questions</dt>
					<dd className="text-sm font-semibold text-foreground sm:text-[15px]">
						{unanswered} unanswered
					</dd>
				</div>
				<div className="flex items-center justify-center gap-2.5 px-4 py-4 sm:py-5">
					<FlagIcon
						className="size-5 shrink-0 stroke-[1.7] text-primary"
						aria-hidden="true"
					/>
					<dt className="sr-only">Flagged questions</dt>
					<dd className="text-sm font-semibold text-foreground sm:text-[15px]">
						{flaggedCount} flagged
					</dd>
				</div>
			</dl>

			<div className="mt-7 overflow-x-auto border border-border bg-card">
				<table className="w-full min-w-[26rem] border-collapse text-left text-sm">
					<caption className="sr-only">
						Summary of answered, unanswered, and flagged Skill Test questions
					</caption>
					<thead className="border-b border-border bg-surface text-xs font-medium text-muted-foreground">
						<tr>
							<th scope="col" className="w-[34%] px-5 py-3 font-medium">
								Question
							</th>
							<th scope="col" className="w-[44%] px-5 py-3 font-medium">
								Status
							</th>
							<th scope="col" className="w-[22%] px-5 py-3 font-medium">
								Action
							</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-border">
						{rows.map((row) => (
							<tr
								key={row.key}
								className={cn(!row.done && "bg-warning/10 dark:bg-warning/15")}
							>
								<td className="px-5 py-3.5 font-medium text-foreground">
									Question {row.questionNumber}
								</td>
								<td className="px-5 py-3.5">
									<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
										{row.done ? (
											<span className="inline-flex items-center gap-2 text-foreground">
												<CheckIcon
													className="size-4 shrink-0 text-success"
													aria-hidden="true"
												/>
												<span>Answered</span>
											</span>
										) : (
											<span className="inline-flex items-center gap-2 text-foreground">
												<CircleIcon
													className="size-4 shrink-0 text-primary"
													aria-hidden="true"
												/>
												<span>Unanswered</span>
											</span>
										)}
										{row.flagged ? (
											<span className="inline-flex items-center gap-1.5 font-medium text-primary">
												<FlagIcon
													className="size-3.5 shrink-0"
													aria-hidden="true"
												/>
												<span>Flagged</span>
											</span>
										) : null}
									</div>
								</td>
								<td className="px-5 py-3.5">
									<button
										type="button"
										onClick={() => onEdit(row.index)}
										className="inline-flex items-center gap-1.5 font-semibold text-primary transition-colors outline-none hover:text-primary/80 hover:underline focus-visible:underline"
									>
										<span>{row.done ? "Edit" : "Answer"}</span>
										<ArrowRightIcon
											className="size-3.5 shrink-0"
											aria-hidden="true"
										/>
										<span className="sr-only">
											{" "}
											question {row.questionNumber}
										</span>
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
	);
}

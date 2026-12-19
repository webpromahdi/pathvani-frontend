"use client";

import {
	ArrowRightIcon,
	CheckIcon,
	CircleCheckIcon,
	CircleIcon,
	FlagIcon,
} from "lucide-react";
import type {
	AssessmentQuestion,
	ResponseMap,
} from "@/api/contracts/assessment";
import { countAnswered, isAnswered } from "@/features/assessment/lib";
import { cn } from "@/lib/utils";

type AssessmentReviewSummaryProps = {
	questions: AssessmentQuestion[];
	responses: ResponseMap;
	flaggedIds: readonly string[];
	onEdit: (index: number) => void;
};

export default function AssessmentReviewSummary({
	questions,
	responses,
	flaggedIds,
	onEdit,
}: AssessmentReviewSummaryProps) {
	const answered = countAnswered(questions, responses);
	const unanswered = questions.length - answered;
	const flaggedSet = new Set(flaggedIds);
	const flaggedCount = questions.filter((q) => flaggedSet.has(q.id)).length;

	return (
		<section aria-labelledby="review-title" className="flex flex-col">
			<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
				<span aria-hidden="true" className="size-2 bg-highlight" />
				Final review
			</p>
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
						{questions.map((question, index) => {
							const done = isAnswered(responses[question.id]);
							const flagged = flaggedSet.has(question.id);

							return (
								<tr
									key={question.id}
									className={cn(!done && "bg-warning/10 dark:bg-warning/15")}
								>
									<td className="px-5 py-3.5 font-medium text-foreground">
										Question {index + 1}
									</td>
									<td className="px-5 py-3.5">
										<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
											{done ? (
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
											{flagged ? (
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
											onClick={() => onEdit(index)}
											className="inline-flex items-center gap-1.5 font-semibold text-primary transition-colors outline-none hover:text-primary/80 hover:underline focus-visible:underline"
										>
											<span>{done ? "Edit" : "Answer"}</span>
											<ArrowRightIcon
												className="size-3.5 shrink-0"
												aria-hidden="true"
											/>
											<span className="sr-only"> question {index + 1}</span>
										</button>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</section>
	);
}

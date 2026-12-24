"use client";

import {
	AlertCircleIcon,
	ArrowUpRightIcon,
	CheckCircle2Icon,
	Loader2Icon,
	RefreshCwIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DiagnosticSheetPanel } from "@/features/learner/diagnose/lib/results-presentation";
import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";

interface RecommendedPrioritiesSectionProps {
	areasToImprove: UnifiedDiagnosticResultsViewModel["areasToImprove"];
	totalQuestions: number;
	totalAreasCount: number;
	unratedQuestionNumbers: readonly number[];
	retryIncompleteEligible: boolean;
	isRepairingIncomplete: boolean;
	onRepairIncomplete: () => void;
	availableQuestionNumbers: ReadonlySet<number>;
	onInspectQuestion: (questionNumber: number) => void;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
	prioritiesPartialError: boolean;
	onRetryPriorities: () => void;
}

export default function RecommendedPrioritiesSection({
	areasToImprove,
	totalQuestions,
	totalAreasCount,
	unratedQuestionNumbers,
	retryIncompleteEligible,
	isRepairingIncomplete,
	onRepairIncomplete,
	availableQuestionNumbers,
	onInspectQuestion,
	onOpenSheet,
	prioritiesPartialError,
	onRetryPriorities,
}: RecommendedPrioritiesSectionProps) {
	const items = areasToImprove.items;
	const hasUnratedOnly =
		items.length === 0 && unratedQuestionNumbers.length > 0;
	const isNoPriorityGaps =
		items.length === 0 &&
		!hasUnratedOnly &&
		areasToImprove.emptyReason === "no_priority_gaps";

	return (
		<section id="priorities" aria-labelledby="what-to-learn-next-heading">
			<h2
				id="what-to-learn-next-heading"
				className="text-[22px] leading-snug font-bold tracking-[-0.03em] text-foreground sm:text-[24px]"
			>
				What to Learn Next
			</h2>

			{items.length > 0 ? (
				<ol className="mt-4 space-y-5">
					{items.map((item) => {
						const rankLabel = String(item.rank).padStart(2, "0");
						const rationale =
							item.whyItMatters.trim() || item.whatToImprove.trim();

						return (
							<li
								key={item.id}
								className="grid grid-cols-[32px_1fr] items-start gap-3.5 sm:gap-4"
							>
								<span
									aria-hidden="true"
									className="mt-0.5 flex size-8 shrink-0 items-center justify-center bg-primary font-mono text-xs font-bold text-primary-foreground tabular-nums"
								>
									{rankLabel}
								</span>

								<div className="min-w-0">
									<div className="flex items-start justify-between gap-3">
										<h3 className="text-[16px] leading-snug font-bold tracking-[-0.02em] text-foreground sm:text-[17px]">
											{item.title}
										</h3>

										{item.questionNumbers.length > 0 ? (
											<div className="flex shrink-0 flex-wrap items-center gap-2 pt-0.5">
												{item.questionNumbers.map((num) =>
													availableQuestionNumbers.has(num) ? (
														<button
															key={num}
															type="button"
															aria-label={`Review question ${num}`}
															onClick={() => onInspectQuestion(num)}
															className="inline-flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:underline hover:underline-offset-4"
														>
															<span>Q{num}</span>
															<ArrowUpRightIcon
																className="size-3"
																aria-hidden="true"
															/>
														</button>
													) : (
														<span
															key={num}
															className="text-xs font-semibold text-muted-foreground"
														>
															Q{num}
														</span>
													),
												)}
											</div>
										) : null}
									</div>

									{rationale ? (
										<p className="mt-1 text-sm/relaxed text-muted-foreground">
											{rationale}
										</p>
									) : null}

									{item.practiceNext ? (
										<p className="mt-2 text-sm/relaxed text-foreground/90">
											<strong className="mr-1.5 font-bold text-primary">
												Try this
											</strong>
											<span>{item.practiceNext}</span>
										</p>
									) : null}
								</div>
							</li>
						);
					})}
				</ol>
			) : hasUnratedOnly ? (
				<div className="mt-4 border border-border bg-card p-5">
					<div className="flex items-start gap-3">
						<AlertCircleIcon
							className="mt-0.5 size-5 shrink-0 text-warning"
							aria-hidden="true"
						/>
						<div className="min-w-0 flex-1 space-y-2.5">
							<p className="text-sm font-bold text-foreground">
								We can&apos;t rank your learning priorities yet.
							</p>
							<p className="text-sm/relaxed text-muted-foreground">
								You answered{" "}
								{unratedQuestionNumbers.map((n) => `Q${n}`).join(" and ")}, but
								evaluation feedback is missing. Missing feedback doesn&apos;t
								mean an incorrect answer.
							</p>
							<div className="flex flex-wrap items-center gap-4 pt-1">
								{retryIncompleteEligible ? (
									<Button
										type="button"
										size="sm"
										disabled={isRepairingIncomplete}
										onClick={onRepairIncomplete}
									>
										{isRepairingIncomplete ? (
											<Loader2Icon
												data-icon="inline-start"
												className="animate-spin"
												aria-hidden="true"
											/>
										) : (
											<RefreshCwIcon
												data-icon="inline-start"
												aria-hidden="true"
											/>
										)}
										{isRepairingIncomplete
											? "Evaluating saved answers…"
											: "Complete missing evaluations"}
									</Button>
								) : null}

								<button
									type="button"
									onClick={() => onOpenSheet("qs")}
									className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline hover:underline-offset-4"
								>
									<span>Review all {totalQuestions} questions</span>
									<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
								</button>
							</div>
						</div>
					</div>
				</div>
			) : isNoPriorityGaps ? (
				<div className="mt-4 border border-border bg-card p-5">
					<div className="flex items-start gap-3">
						<CheckCircle2Icon
							className="mt-0.5 size-5 shrink-0 text-success"
							aria-hidden="true"
						/>
						<div className="space-y-2">
							<p className="text-sm font-bold text-foreground">
								No urgent skill gaps in your assessed answers
							</p>
							<p className="text-sm/relaxed text-muted-foreground">
								{areasToImprove.emptyMessage}
								{areasToImprove.unassessedAreas.length > 0
									? " Skipped areas remain unassessed and were excluded from this ranking."
									: ""}
							</p>
							{totalAreasCount > 0 ? (
								<button
									type="button"
									onClick={() => onOpenSheet("map")}
									className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline hover:underline-offset-4"
								>
									<span>View all {totalAreasCount} skills</span>
									<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
								</button>
							) : null}
						</div>
					</div>
				</div>
			) : (
				<div className="mt-4 border border-border bg-card p-5">
					<p className="text-sm/relaxed text-muted-foreground">
						{areasToImprove.emptyMessage ??
							"There isn't enough evaluation evidence to recommend specific preparation priorities."}
					</p>
				</div>
			)}

			{areasToImprove.unassessedRankingNote && items.length > 0 ? (
				<p className="mt-4 text-xs/relaxed text-muted-foreground">
					{areasToImprove.unassessedRankingNote}
				</p>
			) : null}

			{unratedQuestionNumbers.length > 0 &&
			items.length > 0 &&
			retryIncompleteEligible ? (
				<div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
					<span>
						Missing evaluation for{" "}
						{unratedQuestionNumbers.map((n) => `Q${n}`).join(" and ")}.
					</span>
					<Button
						type="button"
						variant="outline"
						size="xs"
						disabled={isRepairingIncomplete}
						onClick={onRepairIncomplete}
					>
						{isRepairingIncomplete ? (
							<Loader2Icon
								data-icon="inline-start"
								className="animate-spin"
								aria-hidden="true"
							/>
						) : (
							<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
						)}
						{isRepairingIncomplete
							? "Evaluating…"
							: "Complete missing evaluations"}
					</Button>
				</div>
			) : null}

			{prioritiesPartialError ? (
				<div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-border bg-surface px-4 py-2.5 text-xs text-muted-foreground">
					<span>Latest priority rankings could not be refreshed.</span>
					<Button
						type="button"
						variant="outline"
						size="xs"
						onClick={onRetryPriorities}
					>
						<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
						Retry
					</Button>
				</div>
			) : null}
		</section>
	);
}

"use client";

import {
	AlertCircleIcon,
	ArrowUpRightIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	Loader2Icon,
	RefreshCwIcon,
	TargetIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { DiagnosticSheetPanel } from "@/features/learner/diagnose/lib/results-presentation";
import type {
	UnifiedDiagnosticResultsViewModel,
	UnifiedImprovementItem,
} from "@/features/learner/diagnose/lib/unified-results";

interface PracticeNextCardProps {
	areasToImprove: UnifiedDiagnosticResultsViewModel["areasToImprove"];
	totalQuestions: number;
	totalAreasCount: number;
	unratedQuestionNumbers: readonly number[];
	retryIncompleteEligible: boolean;
	isRepairingIncomplete: boolean;
	onRepairIncomplete: () => void;
	skippedQuestionNumbers: readonly number[];
	availableQuestionNumbers: ReadonlySet<number>;
	onInspectQuestion: (questionNumber: number) => void;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
	prioritiesPartialError: boolean;
	onRetryPriorities: () => void;
}

function QuestionJumpButtons({
	questionNumbers,
	availableQuestionNumbers,
	onInspectQuestion,
}: {
	questionNumbers: readonly number[];
	availableQuestionNumbers: ReadonlySet<number>;
	onInspectQuestion: (questionNumber: number) => void;
}) {
	if (questionNumbers.length === 0) return null;

	return (
		<div className="flex shrink-0 flex-wrap items-center gap-2">
			{questionNumbers.map((num) => {
				const interactive = availableQuestionNumbers.has(num);
				if (!interactive) {
					return (
						<span key={num} className="text-xs font-bold text-muted-foreground">
							Q{num}
						</span>
					);
				}
				return (
					<button
						key={num}
						type="button"
						aria-label={`Review question ${num}`}
						onClick={() => onInspectQuestion(num)}
						className="inline-flex items-center gap-0.5 text-xs font-bold whitespace-nowrap text-primary transition-colors hover:underline hover:underline-offset-4"
					>
						<span>Q{num}</span>
						<ArrowUpRightIcon
							className="hidden size-3.5 sm:inline"
							aria-hidden="true"
						/>
					</button>
				);
			})}
		</div>
	);
}

function SecondaryPriorityRow({
	item,
	availableQuestionNumbers,
	onInspectQuestion,
}: {
	item: UnifiedImprovementItem;
	availableQuestionNumbers: ReadonlySet<number>;
	onInspectQuestion: (questionNumber: number) => void;
}) {
	return (
		<Collapsible className="mt-4 border-t border-primary/15 pt-3.5">
			<CollapsibleTrigger className="group flex w-full items-center gap-2.5 text-left sm:gap-3">
				<span
					aria-hidden="true"
					className="flex size-[23px] shrink-0 items-center justify-center border border-primary/25 bg-secondary text-xs font-bold text-primary tabular-nums sm:size-[26px]"
				>
					{item.rank}
				</span>
				<span className="text-sm font-bold text-foreground transition-colors group-hover:text-primary group-hover:underline group-hover:underline-offset-4">
					{item.title}
				</span>
				<ChevronDownIcon
					className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180"
					aria-hidden="true"
				/>
			</CollapsibleTrigger>

			<CollapsibleContent className="pt-2.5 pl-[33px] sm:pl-[38px]">
				<p className="text-[13px]/relaxed text-muted-foreground sm:text-sm/relaxed">
					{item.whatToImprove}
				</p>

				{item.practiceNext ? (
					<p className="mt-2 text-[13px]/relaxed text-muted-foreground sm:text-[13.5px]/relaxed">
						<strong className="mr-1.5 font-bold text-primary">Try this</strong>
						{item.practiceNext}
					</p>
				) : null}

				{item.questionNumbers.length > 0 ? (
					<div className="mt-2.5">
						<QuestionJumpButtons
							questionNumbers={item.questionNumbers}
							availableQuestionNumbers={availableQuestionNumbers}
							onInspectQuestion={onInspectQuestion}
						/>
					</div>
				) : null}
			</CollapsibleContent>
		</Collapsible>
	);
}

export default function PracticeNextCard({
	areasToImprove,
	totalQuestions,
	totalAreasCount,
	unratedQuestionNumbers,
	retryIncompleteEligible,
	isRepairingIncomplete,
	onRepairIncomplete,
	skippedQuestionNumbers,
	availableQuestionNumbers,
	onInspectQuestion,
	onOpenSheet,
	prioritiesPartialError,
	onRetryPriorities,
}: PracticeNextCardProps) {
	const [primaryItem, ...secondaryItems] = areasToImprove.items;
	const hasUnratedAnswers = !primaryItem && unratedQuestionNumbers.length > 0;
	const isNoPriorityGaps =
		!primaryItem &&
		!hasUnratedAnswers &&
		areasToImprove.emptyReason === "no_priority_gaps";

	return (
		<section
			id="priorities"
			aria-labelledby="practice-next-heading"
			className="border border-primary/20 bg-secondary/55 p-4 sm:p-6 dark:border-primary/25 dark:bg-secondary/45"
		>
			{primaryItem ? (
				<>
					<h2
						id="practice-next-heading"
						className="flex items-center gap-2.5 text-[19px] leading-snug font-bold tracking-[-0.03em] text-primary"
					>
						<TargetIcon className="size-[21px] shrink-0" aria-hidden="true" />
						<span>What to practise next</span>
					</h2>

					<div className="mt-4 grid grid-cols-[23px_1fr] gap-2.5 sm:grid-cols-[26px_1fr] sm:gap-3">
						<span
							aria-hidden="true"
							className="flex size-[23px] items-center justify-center bg-primary text-xs font-bold text-primary-foreground tabular-nums sm:size-[26px]"
						>
							{primaryItem.rank}
						</span>

						<div className="min-w-0">
							<div className="flex items-start justify-between gap-3">
								<h3 className="text-[15px] leading-snug font-bold tracking-tight text-foreground sm:text-base">
									{primaryItem.title}
								</h3>
								<QuestionJumpButtons
									questionNumbers={primaryItem.questionNumbers}
									availableQuestionNumbers={availableQuestionNumbers}
									onInspectQuestion={onInspectQuestion}
								/>
							</div>

							<p className="mt-1 text-[13px]/relaxed text-muted-foreground sm:text-sm/relaxed">
								{primaryItem.whatToImprove}
							</p>

							{primaryItem.practiceNext ? (
								<p className="mt-2.5 text-[13px]/relaxed text-muted-foreground sm:text-[13.5px]/relaxed">
									<strong className="mr-1.5 font-bold text-primary">
										Try this
									</strong>
									{primaryItem.practiceNext}
								</p>
							) : null}
						</div>
					</div>

					{secondaryItems.map((item) => (
						<SecondaryPriorityRow
							key={item.id}
							item={item}
							availableQuestionNumbers={availableQuestionNumbers}
							onInspectQuestion={onInspectQuestion}
						/>
					))}

					{unratedQuestionNumbers.length > 0 && retryIncompleteEligible ? (
						<div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-primary/15 pt-3.5 text-xs text-muted-foreground">
							<span>
								Missing rating for{" "}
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
				</>
			) : hasUnratedAnswers ? (
				<>
					<h2
						id="practice-next-heading"
						className="flex items-center gap-2.5 text-[19px] leading-snug font-bold tracking-[-0.03em] text-primary"
					>
						<AlertCircleIcon
							className="size-[21px] shrink-0"
							aria-hidden="true"
						/>
						<span>
							{unratedQuestionNumbers.length === 1
								? "One answer has no visible result"
								: `${unratedQuestionNumbers.length} answers have no visible result`}
						</span>
					</h2>

					<p className="mt-3.5 text-sm/relaxed text-muted-foreground">
						You answered{" "}
						{unratedQuestionNumbers.map((n) => `Q${n}`).join(" and ")}, but this
						report shows no rating for{" "}
						{unratedQuestionNumbers.length === 1
							? "that answer"
							: "those answers"}
						.
					</p>

					<div className="mt-4 border-l-[3px] border-warning bg-warning/12 px-4 py-3.5 dark:bg-warning/15">
						<p className="text-sm font-bold text-foreground">
							We can’t rank your practice topics yet.
						</p>
						<p className="mt-1 text-[13.5px]/relaxed text-foreground/90">
							Missing feedback doesn’t mean an incorrect answer.
							{skippedQuestionNumbers.length > 0
								? ` You skipped ${skippedQuestionNumbers.map((n) => `Q${n}`).join(" and ")}.`
								: ""}
						</p>
					</div>

					<div className="mt-4 flex flex-wrap items-center gap-4">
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
									<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
								)}
								{isRepairingIncomplete
									? "Evaluating saved answers…"
									: "Complete missing evaluations"}
							</Button>
						) : null}

						<button
							type="button"
							onClick={() => onOpenSheet("qs")}
							className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition-colors hover:underline hover:underline-offset-4"
						>
							<span>Review all {totalQuestions} questions</span>
							<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
						</button>
					</div>
				</>
			) : isNoPriorityGaps ? (
				<>
					<h2
						id="practice-next-heading"
						className="flex items-center gap-2.5 text-[19px] leading-snug font-bold tracking-[-0.03em] text-primary"
					>
						<CheckCircle2Icon
							className="size-[21px] shrink-0 text-success"
							aria-hidden="true"
						/>
						<span>No priority gaps found</span>
					</h2>

					<p className="mt-3.5 text-sm/relaxed text-muted-foreground">
						{areasToImprove.emptyMessage}
						{areasToImprove.unassessedAreas.length > 0
							? ` You skipped ${areasToImprove.unassessedAreas.map((area) => area.areaTitle).join(" and ")}, so those skills remain unrated.`
							: ""}
					</p>

					<button
						type="button"
						onClick={() => onOpenSheet("map")}
						className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition-colors hover:underline hover:underline-offset-4"
					>
						<span>See all {totalAreasCount} skills</span>
						<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
					</button>
				</>
			) : (
				<>
					<h2
						id="practice-next-heading"
						className="flex items-center gap-2.5 text-[19px] leading-snug font-bold tracking-[-0.03em] text-primary"
					>
						<AlertCircleIcon
							className="size-[21px] shrink-0"
							aria-hidden="true"
						/>
						<span>What to practise next</span>
					</h2>

					<p className="mt-3.5 text-sm/relaxed text-muted-foreground">
						{areasToImprove.emptyMessage ??
							"There isn't enough evaluation evidence to recommend specific preparation priorities."}
					</p>

					{totalQuestions > 0 ? (
						<button
							type="button"
							onClick={() => onOpenSheet("qs")}
							className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition-colors hover:underline hover:underline-offset-4"
						>
							<span>Review all {totalQuestions} questions</span>
							<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
						</button>
					) : null}
				</>
			)}

			{areasToImprove.additionalObservations.length > 0 ? (
				<div className="mt-4 border-t border-primary/15 pt-3.5">
					<p className="text-xs font-semibold text-primary">
						Additional notes from your answers
					</p>
					<ul className="mt-2 space-y-2">
						{areasToImprove.additionalObservations.map((obs) => (
							<li
								key={`${obs.kind}-${obs.headline}`}
								className="flex items-start justify-between gap-3 text-[13px]/relaxed text-muted-foreground"
							>
								<span>
									<strong className="font-semibold text-foreground">
										{obs.headline}:
									</strong>{" "}
									{obs.detail}
								</span>
								<QuestionJumpButtons
									questionNumbers={obs.questionNumbers}
									availableQuestionNumbers={availableQuestionNumbers}
									onInspectQuestion={onInspectQuestion}
								/>
							</li>
						))}
					</ul>
				</div>
			) : null}

			{prioritiesPartialError ? (
				<div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-primary/15 pt-3 text-xs text-muted-foreground">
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

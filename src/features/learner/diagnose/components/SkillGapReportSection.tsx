"use client";

import {
	ArrowUpRightIcon,
	CheckCircle2Icon,
	Loader2Icon,
	RefreshCwIcon,
	TargetIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SkillGapReportItem } from "@/features/learner/diagnose/lib/results-presentation";
import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";

interface SkillGapReportSectionProps {
	strengths: UnifiedDiagnosticResultsViewModel["strengths"];
	skillGaps: readonly SkillGapReportItem[];
	areasToImprove: UnifiedDiagnosticResultsViewModel["areasToImprove"];
	unratedQuestionNumbers: readonly number[];
	retryIncompleteEligible: boolean;
	isRepairingIncomplete: boolean;
	onRepairIncomplete: () => void;
	availableQuestionNumbers: ReadonlySet<number>;
	onInspectQuestion: (questionNumber: number) => void;
}

function QuestionRefLinks({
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
				if (!availableQuestionNumbers.has(num)) {
					return (
						<span
							key={num}
							className="text-xs font-semibold text-muted-foreground"
						>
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
						className="inline-flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:underline hover:underline-offset-4"
					>
						<span>Q{num}</span>
						<ArrowUpRightIcon className="size-3" aria-hidden="true" />
					</button>
				);
			})}
		</div>
	);
}

export default function SkillGapReportSection({
	strengths,
	skillGaps,
	areasToImprove,
	unratedQuestionNumbers,
	retryIncompleteEligible,
	isRepairingIncomplete,
	onRepairIncomplete,
	availableQuestionNumbers,
	onInspectQuestion,
}: SkillGapReportSectionProps) {
	const hasUnratedOnly =
		skillGaps.length === 0 && unratedQuestionNumbers.length > 0;

	return (
		<section aria-labelledby="skill-gap-report-heading">
			<h2
				id="skill-gap-report-heading"
				className="text-[22px] leading-snug font-bold tracking-[-0.03em] text-foreground sm:text-[24px]"
			>
				Your Skill-Gap Report
			</h2>

			<div className="mt-4 grid gap-4 md:grid-cols-2">
				{/* Left Card: Your strengths */}
				<div
					id="strengths"
					className="flex flex-col border border-border bg-card p-5 sm:p-6"
				>
					<h3 className="flex items-center gap-2.5 text-[17px] leading-snug font-bold tracking-[-0.02em] text-foreground">
						<CheckCircle2Icon
							className="size-5 shrink-0 text-success"
							aria-hidden="true"
						/>
						<span>Your strengths</span>
					</h3>

					{strengths.items.length > 0 ? (
						<ul className="mt-4 divide-y divide-border">
							{strengths.items.map((item) => (
								<li key={item.id} className="py-3 first:pt-0 last:pb-0">
									<div className="flex items-start justify-between gap-3">
										<p className="text-[15px] leading-snug font-bold text-foreground">
											{item.title}
										</p>
										<QuestionRefLinks
											questionNumbers={item.questionNumbers}
											availableQuestionNumbers={availableQuestionNumbers}
											onInspectQuestion={onInspectQuestion}
										/>
									</div>
									{item.detail ? (
										<p className="mt-1 text-sm/relaxed text-muted-foreground">
											{item.detail}
										</p>
									) : null}
								</li>
							))}
						</ul>
					) : (
						<p className="mt-4 text-sm/relaxed text-muted-foreground">
							{strengths.emptyMessage}
						</p>
					)}
				</div>

				{/* Right Card: Your skill gaps */}
				<div className="flex flex-col border border-border bg-card p-5 sm:p-6">
					<h3 className="flex items-center gap-2.5 text-[17px] leading-snug font-bold tracking-[-0.02em] text-foreground">
						<TargetIcon
							className="size-5 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>Your skill gaps</span>
					</h3>

					{skillGaps.length > 0 ? (
						<ul className="mt-4 divide-y divide-border">
							{skillGaps.map((item) => (
								<li key={item.id} className="py-3 first:pt-0 last:pb-0">
									<div className="flex items-start justify-between gap-3">
										<p className="text-[15px] leading-snug font-bold text-foreground">
											{item.title}
										</p>
										<QuestionRefLinks
											questionNumbers={item.questionNumbers}
											availableQuestionNumbers={availableQuestionNumbers}
											onInspectQuestion={onInspectQuestion}
										/>
									</div>
									<p className="mt-1 text-sm/relaxed text-muted-foreground">
										{item.detail}
									</p>
								</li>
							))}
						</ul>
					) : hasUnratedOnly ? (
						<div className="mt-4 space-y-3">
							<p className="text-sm/relaxed text-muted-foreground">
								You answered{" "}
								{unratedQuestionNumbers.map((num) => `Q${num}`).join(" and ")},
								but evaluation results are missing. Missing ratings do not mean
								incorrect answers.
							</p>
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
										? "Evaluating…"
										: "Complete missing evaluations"}
								</Button>
							) : null}
						</div>
					) : areasToImprove.emptyReason === "no_priority_gaps" ? (
						<p className="mt-4 text-sm/relaxed text-muted-foreground">
							No major skill gaps were found in your assessed answers.
							{areasToImprove.unassessedAreas.length > 0
								? " Skipped areas remain unassessed."
								: ""}
						</p>
					) : (
						<p className="mt-4 text-sm/relaxed text-muted-foreground">
							{areasToImprove.emptyMessage ??
								"No skill gaps were identified from your submitted responses."}
						</p>
					)}

					{areasToImprove.communication ? (
						<div className="mt-4 border-t border-border pt-3.5">
							<div className="flex items-start justify-between gap-3">
								<p className="text-xs font-semibold tracking-wide text-foreground uppercase">
									Written communication
								</p>
								<QuestionRefLinks
									questionNumbers={areasToImprove.communication.questionNumbers}
									availableQuestionNumbers={availableQuestionNumbers}
									onInspectQuestion={onInspectQuestion}
								/>
							</div>
							<p className="mt-1 text-[13px]/relaxed text-muted-foreground">
								{areasToImprove.communication.detail}
							</p>
						</div>
					) : null}
				</div>
			</div>
		</section>
	);
}

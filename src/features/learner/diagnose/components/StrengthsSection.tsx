"use client";

import { ArrowUpRightIcon, CheckCircle2Icon, CheckIcon } from "lucide-react";
import type { DiagnosticSheetPanel } from "@/features/learner/diagnose/lib/results-presentation";
import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";

interface StrengthsSectionProps {
	strengths: UnifiedDiagnosticResultsViewModel["strengths"];
	availableQuestionNumbers: ReadonlySet<number>;
	onInspectQuestion: (questionNumber: number) => void;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
	showAllStrengthsLink?: boolean;
}

export default function StrengthsSection({
	strengths,
	availableQuestionNumbers,
	onInspectQuestion,
	onOpenSheet,
	showAllStrengthsLink = false,
}: StrengthsSectionProps) {
	return (
		<section
			id="strengths"
			aria-labelledby="strengths-heading"
			className="flex flex-1 flex-col border border-border bg-card p-4 sm:p-6"
		>
			<h2
				id="strengths-heading"
				className="flex items-center gap-2.5 text-[19px] leading-snug font-bold tracking-[-0.03em] text-foreground"
			>
				<CheckCircle2Icon
					className="size-[21px] shrink-0 text-success"
					aria-hidden="true"
				/>
				<span>What you did well</span>
			</h2>

			{strengths.items.length > 0 ? (
				<ul className="mt-1.5 divide-y divide-border">
					{strengths.items.map((item) => (
						<li
							key={item.id}
							className="grid grid-cols-[17px_1fr_auto] items-center gap-x-2.5 py-3 first:pt-2.5 last:pb-0 sm:grid-cols-[20px_1fr_auto]"
						>
							<CheckIcon
								className="mt-0.5 size-4 self-start text-success"
								aria-hidden="true"
							/>

							<div className="min-w-0">
								<p className="text-sm font-bold text-foreground">
									{item.title}
								</p>
								{item.detail ? (
									<p className="mt-0.5 text-[12.5px]/relaxed text-muted-foreground sm:text-[13px]/relaxed">
										{item.detail}
									</p>
								) : null}
							</div>

							{item.questionNumbers.length > 0 ? (
								<div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
									{item.questionNumbers.map((num) => {
										const interactive = availableQuestionNumbers.has(num);
										if (!interactive) {
											return (
												<span
													key={num}
													className="text-xs font-bold text-muted-foreground"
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
							) : null}
						</li>
					))}
				</ul>
			) : (
				<p className="mt-3 text-sm/relaxed text-muted-foreground">
					{strengths.emptyMessage}
				</p>
			)}

			{showAllStrengthsLink && strengths.items.length > 0 ? (
				<div className="mt-4">
					<button
						type="button"
						onClick={() => onOpenSheet("map")}
						className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition-colors hover:underline hover:underline-offset-4"
					>
						<span>See all {strengths.items.length} strengths</span>
						<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
					</button>
				</div>
			) : null}
		</section>
	);
}

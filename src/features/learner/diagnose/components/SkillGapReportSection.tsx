"use client";

import {
	CheckCircle2Icon,
	ChevronDownIcon,
	ChevronUpIcon,
	Loader2Icon,
	RefreshCwIcon,
	TargetIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { SkillGapReportItem } from "@/features/learner/diagnose/lib/results-presentation";
import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";

const INITIAL_VISIBLE_SKILL_GAPS = 3;

interface SkillGapReportSectionProps {
	strengths: UnifiedDiagnosticResultsViewModel["strengths"];
	skillGaps: readonly SkillGapReportItem[];
	areasToImprove: UnifiedDiagnosticResultsViewModel["areasToImprove"];
	unratedQuestionNumbers: readonly number[];
	retryIncompleteEligible: boolean;
	isRepairingIncomplete: boolean;
	onRepairIncomplete: () => void;
}

export default function SkillGapReportSection({
	strengths,
	skillGaps,
	areasToImprove,
	unratedQuestionNumbers,
	retryIncompleteEligible,
	isRepairingIncomplete,
	onRepairIncomplete,
}: SkillGapReportSectionProps) {
	const [showAllGaps, setShowAllGaps] = useState(false);

	const hasUnratedOnly =
		skillGaps.length === 0 && unratedQuestionNumbers.length > 0;
	const hasExpandableGaps = skillGaps.length > INITIAL_VISIBLE_SKILL_GAPS;
	const visibleSkillGaps = showAllGaps
		? skillGaps
		: skillGaps.slice(0, INITIAL_VISIBLE_SKILL_GAPS);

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
									<p className="text-[15px] leading-snug font-bold text-foreground">
										{item.title}
									</p>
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

					{visibleSkillGaps.length > 0 ? (
						<>
							<ul className="mt-4 divide-y divide-border">
								{visibleSkillGaps.map((item) => (
									<li key={item.id} className="py-3 first:pt-0 last:pb-0">
										<p className="text-[15px] leading-snug font-bold text-foreground">
											{item.title}
										</p>
										<p className="mt-1 text-sm/relaxed text-muted-foreground">
											{item.detail}
										</p>
									</li>
								))}
							</ul>

							{hasExpandableGaps ? (
								<div className="mt-4 border-t border-border pt-3">
									<button
										type="button"
										aria-expanded={showAllGaps}
										onClick={() => setShowAllGaps((prev) => !prev)}
										className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:underline hover:underline-offset-4"
									>
										<span>
											{showAllGaps
												? "Show fewer skill gaps"
												: `View all skill gaps (${skillGaps.length})`}
										</span>
										{showAllGaps ? (
											<ChevronUpIcon className="size-4" aria-hidden="true" />
										) : (
											<ChevronDownIcon className="size-4" aria-hidden="true" />
										)}
									</button>
								</div>
							) : null}
						</>
					) : hasUnratedOnly ? (
						<div className="mt-4 space-y-3">
							<p className="text-sm/relaxed text-muted-foreground">
								Some of your submitted answers are still missing evaluation
								results. Missing ratings do not mean incorrect answers.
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
						</p>
					) : areasToImprove.emptyReason === "no_answers" ? (
						<p className="mt-4 text-sm/relaxed text-muted-foreground">
							No skill gaps were identified because no questions were answered
							in this Skill Test.
						</p>
					) : (
						<p className="mt-4 text-sm/relaxed text-muted-foreground">
							Not enough evidence yet to identify specific skill gaps from your
							submitted answers.
						</p>
					)}

					{areasToImprove.communication ? (
						<div className="mt-4 border-t border-border pt-3.5">
							<p className="text-xs font-semibold tracking-wide text-foreground uppercase">
								Written communication
							</p>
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

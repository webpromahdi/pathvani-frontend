"use client";

import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";
import { cn } from "@/lib/utils";

interface ResultOverviewHeaderProps {
	overview: UnifiedDiagnosticResultsViewModel["overview"];
	subtitle: string;
}

export default function ResultOverviewHeader({
	overview,
	subtitle,
}: ResultOverviewHeaderProps) {
	const segmentCount = Math.max(overview.totalQuestions, 1);
	const answeredClamped = Math.min(
		Math.max(overview.answeredCount, 0),
		segmentCount,
	);
	const segmentIds = Array.from(
		{ length: segmentCount },
		(_, index) => `segment-${index + 1}`,
	);

	return (
		<section id="report" aria-labelledby="results-overview-title">
			<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.12em] text-foreground uppercase">
				<span aria-hidden="true" className="size-[7px] shrink-0 bg-highlight" />
				{overview.careerTrackTitle}
			</p>

			<div className="mt-2.5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
				<h1
					id="results-overview-title"
					className="text-[30px] leading-[1.12] font-bold tracking-[-0.035em] text-foreground sm:text-[36px]"
				>
					Skill Test Results
				</h1>

				<div className="w-full shrink-0 sm:w-[220px]">
					<div className="flex items-center justify-between gap-4 text-[13px]">
						<strong className="font-bold text-foreground tabular-nums">
							{overview.answeredCount} of {overview.totalQuestions} answered
						</strong>
						<span className="text-muted-foreground tabular-nums">
							{overview.skippedCount} skipped
						</span>
					</div>

					<div
						role="img"
						aria-label={`${overview.answeredCount} of ${overview.totalQuestions} questions answered`}
						className="mt-2 grid gap-1.5"
						style={{
							gridTemplateColumns: `repeat(${segmentCount}, minmax(0, 1fr))`,
						}}
					>
						{segmentIds.map((segmentId, index) => (
							<span
								key={segmentId}
								aria-hidden="true"
								className={cn(
									"h-[6px]",
									index < answeredClamped ? "bg-primary" : "bg-border",
								)}
							/>
						))}
					</div>
				</div>
			</div>

			<p className="mt-2.5 text-sm/relaxed text-muted-foreground sm:text-[15px]">
				{subtitle}
			</p>
		</section>
	);
}

"use client";

import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";
import { cn } from "@/lib/utils";

interface ResultOverviewHeaderProps {
	overview: UnifiedDiagnosticResultsViewModel["overview"];
	primaryLine: string;
	skippedLine: string | null;
}

export default function ResultOverviewHeader({
	overview,
	primaryLine,
	skippedLine,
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
		<section
			id="report"
			aria-labelledby="results-overview-title"
			className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
		>
			<div className="min-w-0">
				<p className="inline-flex items-center gap-2 text-[13px] font-bold tracking-tight text-primary">
					<span
						aria-hidden="true"
						className="size-[7px] shrink-0 bg-highlight"
					/>
					{overview.careerTrackTitle}
				</p>

				<h1
					id="results-overview-title"
					className="mt-2 text-[29px] leading-[1.15] font-bold tracking-[-0.04em] text-foreground sm:text-[34px]"
				>
					Skill Test Results
				</h1>

				<p className="mt-2 text-sm text-muted-foreground sm:text-[15px]">
					<strong className="font-bold text-foreground">{primaryLine}</strong>
					{skippedLine ? (
						<span className="hidden sm:inline"> {skippedLine}</span>
					) : null}
				</p>
			</div>

			<div className="w-full shrink-0 sm:w-auto sm:min-w-[206px]">
				<div className="flex items-center justify-between gap-4 text-[13px]">
					<strong className="font-bold text-foreground tabular-nums">
						{overview.answeredCount} of {overview.totalQuestions} answered
					</strong>
					<span className="text-muted-foreground tabular-nums">
						{overview.skippedCount} skipped
					</span>
				</div>

				<div
					aria-hidden="true"
					className="mt-2 grid gap-[5px]"
					style={{
						gridTemplateColumns: `repeat(${segmentCount}, minmax(0, 1fr))`,
					}}
				>
					{segmentIds.map((segmentId, index) => (
						<span
							key={segmentId}
							className={cn(
								"h-[7px]",
								index < answeredClamped ? "bg-primary" : "bg-border",
							)}
						/>
					))}
				</div>
			</div>
		</section>
	);
}

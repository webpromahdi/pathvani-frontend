"use client";

import {
	AlertCircleIcon,
	ArrowUpRightIcon,
	CheckCircle2Icon,
	FileTextIcon,
	InfoIcon,
} from "lucide-react";
import type {
	CvCardSummary,
	DiagnosticSheetPanel,
} from "@/features/learner/diagnose/lib/results-presentation";
import { cn } from "@/lib/utils";

interface CvComparisonCardProps {
	summary: CvCardSummary;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
}

export default function CvComparisonCard({
	summary,
	onOpenSheet,
}: CvComparisonCardProps) {
	const StatusIcon =
		summary.statusTone === "good"
			? CheckCircle2Icon
			: summary.statusTone === "warn"
				? AlertCircleIcon
				: InfoIcon;

	return (
		<section
			aria-labelledby="cv-analysis-heading"
			className="border border-border bg-card p-5 sm:p-6"
		>
			<div className="flex items-start gap-3.5 sm:gap-4">
				<FileTextIcon
					className="mt-0.5 size-6 shrink-0 text-primary"
					aria-hidden="true"
				/>

				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
						<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
							<h2
								id="cv-analysis-heading"
								className="text-[19px] leading-snug font-bold tracking-[-0.025em] text-foreground"
							>
								Your CV
							</h2>

							<span
								className={cn(
									"inline-flex items-center gap-1.5 text-[13.5px] font-medium",
									summary.statusTone === "good" && "text-success",
									summary.statusTone === "warn" && "text-warning",
									summary.statusTone === "neutral" && "text-muted-foreground",
								)}
							>
								<StatusIcon className="size-4 shrink-0" aria-hidden="true" />
								<span>{summary.statusLabel}</span>
							</span>
						</div>

						<button
							type="button"
							onClick={() => onOpenSheet("cv")}
							className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-primary transition-colors hover:underline hover:underline-offset-4"
						>
							<span>View extracted details</span>
							<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
						</button>
					</div>

					{summary.skillsCount > 0 ? (
						<p className="mt-2.5 text-sm/relaxed text-foreground">
							<strong className="font-bold">
								{summary.skillsCount}{" "}
								{summary.skillsCount === 1 ? "skill" : "skills"} found
							</strong>
							<span className="ml-2.5 text-foreground/90">
								{summary.skills.join(", ")}
							</span>
						</p>
					) : null}

					<p className="mt-1.5 text-[13px]/relaxed text-muted-foreground">
						{summary.distinctionNote}
					</p>
				</div>
			</div>
		</section>
	);
}

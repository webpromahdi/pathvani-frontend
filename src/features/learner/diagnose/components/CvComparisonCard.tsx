"use client";

import { ArrowUpRightIcon, FileTextIcon } from "lucide-react";
import type { DiagnosticCvComparison } from "@/api/contracts/learner/diagnostic";
import ResultStatusBadge from "@/features/learner/diagnose/components/ResultStatusBadge";
import {
	type DiagnosticSheetPanel,
	getCvComparisonTestBadge,
	type ResultBadgeTone,
} from "@/features/learner/diagnose/lib/results-presentation";
import type { UnifiedAssessmentDetails } from "@/features/learner/diagnose/lib/unified-results";

interface CvComparisonCardProps {
	cvStatus: UnifiedAssessmentDetails["cvStatus"];
	cvComparison: DiagnosticCvComparison;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
}

function getFileUploadBadge(cvStatus: UnifiedAssessmentDetails["cvStatus"]): {
	label: string;
	tone: ResultBadgeTone;
} {
	if (!cvStatus.hasCurrentCv) {
		return { label: "Not attached", tone: "neutral" };
	}
	if (cvStatus.isExpired) {
		return { label: "Expired", tone: "warn" };
	}
	return { label: "Received", tone: "good" };
}

function getCvTextBadge(
	cvComparison: DiagnosticCvComparison,
	cvStatus: UnifiedAssessmentDetails["cvStatus"],
): { label: string; tone: ResultBadgeTone } {
	if (
		cvComparison.cvTextExtracted === true ||
		cvStatus.extractionStatus === "extracted"
	) {
		return { label: "Extracted", tone: "good" };
	}
	if (
		cvComparison.cvTextExtracted === false ||
		cvStatus.extractionStatus === "unavailable"
	) {
		return { label: "Unavailable", tone: "warn" };
	}
	return { label: "Unknown", tone: "neutral" };
}

function getCvUsedBadge(cvComparison: DiagnosticCvComparison): {
	label: string;
	tone: ResultBadgeTone;
} {
	if (cvComparison.cvUsedInAnalysis === true) {
		return { label: "Yes", tone: "good" };
	}
	if (cvComparison.cvUsedInAnalysis === false) {
		return { label: "No", tone: "neutral" };
	}
	return { label: "Unconfirmed", tone: "neutral" };
}

export default function CvComparisonCard({
	cvStatus,
	cvComparison,
	onOpenSheet,
}: CvComparisonCardProps) {
	const hasLiveComparison =
		cvComparison.status === "compared" && cvComparison.items.length > 0;

	const fileBadge = getFileUploadBadge(cvStatus);
	const textBadge = getCvTextBadge(cvComparison, cvStatus);
	const usedBadge = getCvUsedBadge(cvComparison);

	return (
		<section
			aria-labelledby="cv-comparison-heading"
			className="border border-border bg-card p-4 sm:p-6"
		>
			<h2
				id="cv-comparison-heading"
				className="flex items-center gap-2.5 text-[19px] leading-snug font-bold tracking-[-0.03em] text-foreground"
			>
				<FileTextIcon
					className="size-[21px] shrink-0 text-primary"
					aria-hidden="true"
				/>
				<span>
					{hasLiveComparison
						? "Your CV vs. your answers"
						: "Your CV and this test"}
				</span>
			</h2>

			{hasLiveComparison ? (
				<>
					<p className="mt-2.5 text-[13.5px]/relaxed text-muted-foreground">
						These skills appear on your CV. Your answers show how you applied
						them.
					</p>

					<div className="mt-4 mb-3.5 divide-y divide-border">
						<div className="flex items-center justify-between gap-2.5 pb-2 text-xs text-muted-foreground">
							<span>On your CV</span>
							<span>Test result</span>
						</div>

						{cvComparison.items.map((item) => {
							const badge = getCvComparisonTestBadge(item.testResult);
							return (
								<div
									key={`${item.skill}-${item.matchedAreaId ?? "unmatched"}`}
									className="flex items-center justify-between gap-2.5 py-2.5"
								>
									<span className="text-[13.5px] font-bold text-foreground">
										{item.skill}
									</span>
									<ResultStatusBadge label={badge.label} tone={badge.tone} />
								</div>
							);
						})}
					</div>

					<p className="text-xs text-muted-foreground">
						Only your test answers determine skill levels.
					</p>
				</>
			) : (
				<>
					<p className="mt-2.5 text-[13.5px]/relaxed text-muted-foreground">
						{cvStatus.hasCurrentCv
							? "You uploaded a CV when setting up your track. Your answers determine your skill levels."
							: "Only your Skill Test answers determine your skill levels."}
					</p>

					<dl className="mt-4 mb-3.5 divide-y divide-border">
						<div className="flex items-center justify-between gap-2.5 py-2.5">
							<dt className="text-[13.5px] font-bold text-foreground">
								File upload
							</dt>
							<dd>
								<ResultStatusBadge
									label={fileBadge.label}
									tone={fileBadge.tone}
								/>
							</dd>
						</div>
						<div className="flex items-center justify-between gap-2.5 py-2.5">
							<dt className="text-[13.5px] font-bold text-foreground">
								CV text
							</dt>
							<dd>
								<ResultStatusBadge
									label={textBadge.label}
									tone={textBadge.tone}
								/>
							</dd>
						</div>
						<div className="flex items-center justify-between gap-2.5 py-2.5">
							<dt className="text-[13.5px] font-bold text-foreground">
								Used for this test
							</dt>
							<dd>
								<ResultStatusBadge
									label={usedBadge.label}
									tone={usedBadge.tone}
								/>
							</dd>
						</div>
					</dl>

					<p className="text-[13px]/relaxed text-muted-foreground">
						{cvComparison.note}
					</p>
				</>
			)}

			<button
				type="button"
				onClick={() => onOpenSheet("cv")}
				className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition-colors hover:underline hover:underline-offset-4"
			>
				<span>How was my CV used?</span>
				<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
			</button>
		</section>
	);
}

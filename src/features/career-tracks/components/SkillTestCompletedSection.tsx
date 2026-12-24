"use client";

import { ArrowRightIcon } from "lucide-react";
import type { CareerTrack } from "@/api/contracts/career-track";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type {
	DiagnosticSummaryDto,
	NextPreparationActionDto,
} from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	buildCompletedDiagnosticHighlightsFromReport,
	buildCompletedDiagnosticHighlightsFromSummary,
} from "@/features/career-tracks/lib/completed-results";

interface SkillTestCompletedSectionProps {
	diagnosticSummary?: DiagnosticSummaryDto | null;
	nextPreparationAction?: NextPreparationActionDto | null;
	report?: SkillGapReport | null;
	track?: Pick<CareerTrack, "title" | "assessmentAreas"> | null;
	showUpgradeCta?: boolean;
	upgradeHref?: string;
}

export default function SkillTestCompletedSection({
	diagnosticSummary,
	nextPreparationAction,
	report,
	track,
	showUpgradeCta = false,
	upgradeHref = LEARNER_ROUTES.subscription,
}: SkillTestCompletedSectionProps) {
	const summary = diagnosticSummary
		? buildCompletedDiagnosticHighlightsFromSummary(diagnosticSummary)
		: report && track
			? buildCompletedDiagnosticHighlightsFromReport(report, track)
			: null;

	const answeredCount = summary?.answeredCount ?? 0;
	const totalQuestions = summary?.totalQuestions ?? 0;
	const assessedAreasCount = summary?.assessedAreasCount ?? null;
	const totalAreasCount = summary?.totalAreasCount ?? null;

	const effectiveAction: NextPreparationActionDto | null =
		nextPreparationAction ??
		(showUpgradeCta
			? {
					state: "free_learner",
					heading: "Start your preparation",
					description:
						"Get a personalized weekly plan, Career Quest and peer mock interviews.",
					ctaLabel: "Unlock 3-Month Pass",
					ctaHref: upgradeHref,
					helperNote: "One-time payment · No auto-renewal",
				}
			: null);

	return (
		<>
			<section
				aria-labelledby="skill-test-results-heading"
				className="flex flex-col gap-5 border border-border bg-card p-6 sm:p-7"
			>
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div className="flex flex-col gap-1">
						<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
							<span aria-hidden="true" className="size-2 bg-highlight" />
							Skill Test Complete
						</p>
						<h2
							id="skill-test-results-heading"
							className="text-xl font-bold tracking-tight text-foreground sm:text-[1.375rem]"
						>
							Your diagnostic summary
						</h2>
						<p className="text-sm text-muted-foreground">
							{answeredCount} of {totalQuestions} questions answered
							{assessedAreasCount !== null &&
							totalAreasCount !== null &&
							totalAreasCount > 0
								? ` · ${assessedAreasCount} of ${totalAreasCount} skill areas assessed`
								: ""}
						</p>
					</div>

					<Button
						asChild
						variant={effectiveAction ? "outline" : "default"}
						size="xl"
						className="w-full shrink-0 sm:w-auto sm:px-6"
					>
						<AppLink href={summary?.resultsHref ?? LEARNER_ROUTES.report}>
							<span>View Skill Test Results</span>
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
				</div>

				{summary && summary.highlights.length > 0 ? (
					<dl className="grid gap-4 border-t border-border pt-5 sm:grid-cols-3 sm:gap-6">
						{summary.highlights.map((item) => (
							<div key={item.id} className="flex flex-col gap-1">
								<dt className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									{item.label}
								</dt>
								<dd className="text-sm/relaxed text-foreground">{item.text}</dd>
							</div>
						))}
					</dl>
				) : null}
			</section>

			{effectiveAction ? (
				<section
					aria-labelledby="start-preparation-heading"
					className="flex flex-col gap-6 bg-secondary/75 p-6 sm:px-8 sm:py-7 lg:flex-row lg:items-center lg:justify-between"
				>
					<div className="flex flex-col gap-2">
						<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
							<span aria-hidden="true" className="size-2 bg-highlight" />
							Next Step
						</p>
						<h2
							id="start-preparation-heading"
							className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-[1.65rem]"
						>
							{effectiveAction.heading}
						</h2>
						<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
							{effectiveAction.description}
						</p>
					</div>

					<div className="flex flex-col items-stretch gap-2.5 lg:shrink-0 lg:items-center">
						<Button asChild size="xl" className="w-full px-7 lg:w-auto">
							<AppLink href={effectiveAction.ctaHref}>
								<span>{effectiveAction.ctaLabel}</span>
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</AppLink>
						</Button>
						{effectiveAction.helperNote ? (
							<p className="text-center text-xs text-muted-foreground sm:text-[13px]">
								{effectiveAction.helperNote}
							</p>
						) : null}
					</div>
				</section>
			) : null}
		</>
	);
}

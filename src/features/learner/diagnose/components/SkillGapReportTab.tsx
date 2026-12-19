"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CircleCheckIcon,
	FocusIcon,
	InfoIcon,
	KeyRoundIcon,
	MessageCircleIcon,
} from "lucide-react";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

export type SkillTestResultsTab = "report" | "skill-map" | "priorities";

type SkillGapReportTabProps = {
	report: SkillGapReport;
	onNavigateTab: (tab: SkillTestResultsTab) => void;
};

export default function SkillGapReportTab({
	report,
	onNavigateTab,
}: SkillGapReportTabProps) {
	const cards = [
		{
			key: "strengths",
			finding: report.findings.strengths,
			icon: CircleCheckIcon,
			iconBoxClass: "bg-success/10 text-success",
		},
		{
			key: "needs-improvement",
			finding: report.findings.needsImprovement,
			icon: FocusIcon,
			iconBoxClass: "bg-warning/15 text-warning",
		},
		{
			key: "missing-concept",
			finding: report.findings.missingConcept,
			icon: KeyRoundIcon,
			iconBoxClass: "bg-secondary text-primary",
		},
		{
			key: "communication",
			finding: report.findings.communication,
			icon: MessageCircleIcon,
			iconBoxClass: "bg-secondary text-primary",
		},
	] as const;

	return (
		<div className="flex flex-col gap-7">
			<div className="grid gap-px border border-border bg-border md:grid-cols-2">
				{cards.map((card) => {
					const Icon = card.icon;
					return (
						<section
							key={card.key}
							aria-labelledby={`finding-${card.key}`}
							className="flex items-start gap-4 bg-card p-6 sm:p-7"
						>
							<span
								aria-hidden="true"
								className={cn(
									"flex size-12 shrink-0 items-center justify-center",
									card.iconBoxClass,
								)}
							>
								<Icon className="size-6 stroke-[1.65]" />
							</span>
							<div className="min-w-0 flex-1">
								<p className="text-xs font-medium text-muted-foreground sm:text-[13px]">
									{card.finding.label}
								</p>
								<h2
									id={`finding-${card.key}`}
									className="mt-1 text-lg font-bold tracking-tight text-foreground sm:text-xl"
								>
									{card.finding.headline}
								</h2>
								<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
									{card.finding.detail}
								</p>
							</div>
						</section>
					);
				})}
			</div>

			{report.unassessedReportNote ? (
				<div
					role="note"
					className="flex items-start gap-3 bg-secondary/75 px-5 py-3.5 text-sm/relaxed text-foreground"
				>
					<InfoIcon
						className="mt-0.5 size-4.5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<p>{report.unassessedReportNote}</p>
				</div>
			) : null}

			<div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
				<AppLink
					href={LEARNER_ROUTES.careerTrack}
					className="inline-flex items-center gap-2 py-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
				>
					<ArrowLeftIcon className="size-4 shrink-0" aria-hidden="true" />
					<span>My Career Track</span>
				</AppLink>

				<Button
					type="button"
					size="xl"
					className="w-full sm:w-auto sm:px-6"
					onClick={() => onNavigateTab("skill-map")}
				>
					<span>View initial Skill Map</span>
					<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>
		</div>
	);
}

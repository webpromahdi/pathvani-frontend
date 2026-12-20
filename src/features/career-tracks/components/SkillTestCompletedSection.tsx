"use client";

import {
	ArrowRightIcon,
	FileChartColumnIcon,
	LayersIcon,
	type LucideIcon,
	NetworkIcon,
} from "lucide-react";
import type { CareerTrack } from "@/api/contracts/career-track";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import {
	buildSkillTestResultRows,
	type SkillTestResultRowId,
} from "@/features/career-tracks/lib/completed-results";

const RESULT_ROW_ICONS: Record<SkillTestResultRowId, LucideIcon> = {
	report: FileChartColumnIcon,
	"skill-map": NetworkIcon,
	priorities: LayersIcon,
};

interface SkillTestCompletedSectionProps {
	report: SkillGapReport;
	track: Pick<CareerTrack, "title" | "assessmentAreas">;
	showUpgradeCta: boolean;
	upgradeHref: string;
}

export default function SkillTestCompletedSection({
	report,
	track,
	showUpgradeCta,
	upgradeHref,
}: SkillTestCompletedSectionProps) {
	const rows = buildSkillTestResultRows(report, track);

	return (
		<>
			<section
				aria-labelledby="skill-test-results-heading"
				className="flex flex-col gap-4"
			>
				<div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
					<h2
						id="skill-test-results-heading"
						className="text-xl font-bold tracking-tight text-foreground sm:text-[1.375rem]"
					>
						Skill Test results
					</h2>
					<p className="text-sm text-muted-foreground">
						{report.answeredCount} of {report.totalQuestions} questions answered
					</p>
				</div>

				<ul className="divide-y divide-border border border-border bg-card">
					{rows.map((row) => {
						const Icon = RESULT_ROW_ICONS[row.id];
						return (
							<li key={row.id}>
								<AppLink
									href={row.href}
									className="group flex items-center gap-4 px-5 py-5 transition-colors outline-none hover:bg-surface focus-visible:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:gap-5 sm:px-7 sm:py-6"
								>
									<Icon
										className="size-7 shrink-0 stroke-[1.5] text-primary"
										aria-hidden="true"
									/>
									<span className="min-w-0 flex-1">
										<span className="block text-base font-bold tracking-tight text-foreground sm:text-[17px]">
											{row.title}
										</span>
										<span className="mt-0.5 block text-sm/relaxed text-muted-foreground">
											{row.description}
										</span>
									</span>
									<ArrowRightIcon
										className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
										aria-hidden="true"
									/>
								</AppLink>
							</li>
						);
					})}
				</ul>
			</section>

			{showUpgradeCta ? (
				<section
					aria-labelledby="start-preparation-heading"
					className="flex flex-col gap-6 bg-secondary/75 p-6 sm:px-8 sm:py-7 lg:flex-row lg:items-center lg:justify-between"
				>
					<div className="flex flex-col gap-2">
						<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
							<span aria-hidden="true" className="size-2 bg-highlight" />
							NEXT STEP
						</p>
						<h2
							id="start-preparation-heading"
							className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-[1.65rem]"
						>
							Start your preparation
						</h2>
						<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
							Get a personalized weekly plan, Career Quest and peer mock
							interviews.
						</p>
					</div>

					<div className="flex flex-col items-stretch gap-2.5 lg:shrink-0 lg:items-center">
						<Button asChild size="xl" className="w-full px-7 lg:w-auto">
							<AppLink href={upgradeHref}>
								<span>Unlock 3-Month Pass</span>
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</AppLink>
						</Button>
						<p className="text-center text-xs text-muted-foreground sm:text-[13px]">
							One-time payment · No auto-renewal
						</p>
					</div>
				</section>
			) : null}
		</>
	);
}

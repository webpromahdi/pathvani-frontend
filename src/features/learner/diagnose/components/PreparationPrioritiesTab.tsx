"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	InfoIcon,
	LightbulbIcon,
} from "lucide-react";
import type {
	DiagnosticPrioritiesView,
	SkillGapReport,
} from "@/api/contracts/learner/diagnostic";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";
import type { SkillTestResultsTab } from "./SkillGapReportTab";

type PreparationPrioritiesTabProps = {
	report: SkillGapReport;
	prioritiesData?: DiagnosticPrioritiesView | null;
	onNavigateTab: (tab: SkillTestResultsTab) => void;
};

export default function PreparationPrioritiesTab({
	report,
	prioritiesData,
	onNavigateTab,
}: PreparationPrioritiesTabProps) {
	const priorities = prioritiesData?.priorities ?? report.priorities;
	const unassessedRankingNote =
		prioritiesData?.unassessedRankingNote !== undefined
			? prioritiesData.unassessedRankingNote
			: report.unassessedRankingNote;

	return (
		<div className="flex flex-col gap-7">
			{priorities.length > 0 ? (
				<ol
					aria-label="Ranked preparation priorities"
					className="divide-y divide-border border border-border bg-card"
				>
					{priorities.map((priority, index) => {
						const isTopPriority = index === 0;
						const rank = priority.rank ?? index + 1;

						return (
							<li
								key={priority.id}
								className={cn(
									"grid items-center gap-5 px-5 py-6 sm:px-7 md:grid-cols-[4rem_minmax(0,1fr)_1px_minmax(0,1fr)] md:gap-6",
									isTopPriority
										? "border-l-[3px] border-l-primary bg-secondary/65"
										: "bg-card",
								)}
							>
								<span
									aria-hidden="true"
									className="font-mono text-2xl font-bold tracking-tight text-primary sm:text-[1.75rem]"
								>
									{String(rank).padStart(2, "0")}
								</span>

								<div className="min-w-0">
									<h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
										{priority.title}
									</h2>
									<p className="mt-1 text-sm/relaxed text-muted-foreground">
										{priority.whatToImprove}
									</p>
								</div>

								<div
									aria-hidden="true"
									className="hidden h-12 w-px bg-border md:block"
								/>

								<div className="flex items-start gap-3.5 border-t border-border pt-4 md:border-t-0 md:pt-0">
									<LightbulbIcon
										className="mt-0.5 size-5 shrink-0 stroke-[1.7] text-primary"
										aria-hidden="true"
									/>
									<div className="min-w-0">
										<p className="text-sm font-bold text-foreground">
											Try this
										</p>
										<p className="mt-0.5 text-sm/relaxed text-muted-foreground">
											{priority.practiceNext}
										</p>
									</div>
								</div>
							</li>
						);
					})}
				</ol>
			) : (
				<div className="border border-border bg-card p-6 text-sm/relaxed text-muted-foreground sm:p-7">
					No preparation topics could be ranked because no questions were
					answered in this Skill Test.
				</div>
			)}

			{unassessedRankingNote ? (
				<p className="flex items-start gap-2.5 text-sm/relaxed text-muted-foreground">
					<InfoIcon className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
					<span>{unassessedRankingNote}</span>
				</p>
			) : null}

			<div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
				<Button
					type="button"
					variant="outline"
					size="xl"
					className="w-full sm:w-auto sm:px-5"
					onClick={() => onNavigateTab("skill-map")}
				>
					<ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
					<span>Initial Skill Map</span>
				</Button>

				<Button asChild size="xl" className="w-full sm:w-auto sm:px-6">
					<AppLink href={LEARNER_ROUTES.careerTrack}>
						<span>Back to My Career Track</span>
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		</div>
	);
}

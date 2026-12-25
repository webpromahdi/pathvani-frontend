"use client";

import { ArrowRightIcon, RefreshCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	type DiagnosticSheetPanel,
	getSkillMapLevelIndicator,
	sortSkillCoverageForPreview,
} from "@/features/learner/diagnose/lib/results-presentation";
import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";
import { cn } from "@/lib/utils";

interface InitialSkillMapSectionProps {
	skillCoverage: UnifiedDiagnosticResultsViewModel["skillCoverage"];
	answeredCount: number;
	skillMapPartialError: boolean;
	onRetrySkillMap: () => void;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
}

const PREVIEW_ROW_LIMIT = 4;

export default function InitialSkillMapSection({
	skillCoverage,
	answeredCount,
	skillMapPartialError,
	onRetrySkillMap,
	onOpenSheet,
}: InitialSkillMapSectionProps) {
	const orderedRows = sortSkillCoverageForPreview(skillCoverage.rows);
	const previewRows = orderedRows.slice(0, PREVIEW_ROW_LIMIT);
	const totalSkills = skillCoverage.totalAreasCount;

	const subtitle =
		answeredCount === 0
			? "An initial skill overview for this track. No skills were assessed yet."
			: answeredCount === 1
				? "An early estimate based on your test answer."
				: "An early estimate based on your test answers.";

	return (
		<section id="skill-map" aria-labelledby="initial-skill-map-heading">
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
				<div>
					<h2
						id="initial-skill-map-heading"
						className="text-[22px] leading-snug font-bold tracking-[-0.03em] text-foreground sm:text-[24px]"
					>
						Your Initial Skill Map
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
				</div>

				{totalSkills > 0 ? (
					<button
						type="button"
						onClick={() => onOpenSheet("map")}
						className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:underline hover:underline-offset-4"
					>
						<span>
							View all {totalSkills} {totalSkills === 1 ? "skill" : "skills"}
						</span>
						<ArrowRightIcon className="size-4" aria-hidden="true" />
					</button>
				) : null}
			</div>

			{previewRows.length > 0 ? (
				<div className="mt-4 overflow-x-auto">
					<Table>
						<TableHeader>
							<TableRow className="border-b border-border hover:bg-transparent">
								<TableHead className="h-9 pl-0 text-xs font-medium text-muted-foreground">
									Skill
								</TableHead>
								<TableHead className="h-9 w-[180px] pr-0 text-xs font-medium text-muted-foreground sm:w-[230px]">
									Current level
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{previewRows.map((row) => {
								const indicator = getSkillMapLevelIndicator(row);
								return (
									<TableRow
										key={`${row.areaId}-${row.skillId}`}
										className="border-b border-border/75 hover:bg-surface/60"
									>
										<TableCell className="py-3.5 pl-0 text-sm font-bold text-foreground">
											{row.title}
										</TableCell>
										<TableCell className="py-3.5 pr-0 text-sm text-foreground">
											<span className="inline-flex items-center gap-2.5">
												<span
													aria-hidden="true"
													className={cn(
														"size-2 shrink-0 rounded-full",
														indicator.dotClassName,
													)}
												/>
												<span>{indicator.label}</span>
											</span>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				</div>
			) : (
				<p className="mt-4 border border-border bg-card p-5 text-sm text-muted-foreground">
					Skill coverage details are not available for this report yet.
				</p>
			)}

			{skillMapPartialError ? (
				<div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-border bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
					<span>
						Showing report snapshot — full initial skill map could not be
						refreshed.
					</span>
					<Button
						type="button"
						variant="outline"
						size="xs"
						onClick={onRetrySkillMap}
					>
						<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
						Retry
					</Button>
				</div>
			) : null}
		</section>
	);
}

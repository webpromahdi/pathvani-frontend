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
	buildSkillMapUnassessedSummaryNote,
	type DiagnosticSheetPanel,
	getSkillMapLevelIndicator,
	selectRepresentativeAssessedSkills,
} from "@/features/learner/diagnose/lib/results-presentation";
import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";
import { cn } from "@/lib/utils";

interface InitialSkillMapSectionProps {
	careerTrackTitle: string;
	skillCoverage: UnifiedDiagnosticResultsViewModel["skillCoverage"];
	answeredCount: number;
	skillMapPartialError: boolean;
	onRetrySkillMap: () => void;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
	onInspectSkill?: (areaId: string) => void;
}

const PREVIEW_ROW_LIMIT = 4;

export default function InitialSkillMapSection({
	careerTrackTitle,
	skillCoverage,
	answeredCount,
	skillMapPartialError,
	onRetrySkillMap,
	onOpenSheet,
	onInspectSkill,
}: InitialSkillMapSectionProps) {
	const totalSkills = skillCoverage.totalAreasCount;
	const assessedCount = skillCoverage.assessedAreasCount;
	const unassessedCount = skillCoverage.unassessedAreasCount;
	const previewRows = selectRepresentativeAssessedSkills(
		skillCoverage.rows,
		PREVIEW_ROW_LIMIT,
	);

	const unassessedSummaryNote = buildSkillMapUnassessedSummaryNote({
		totalAreasCount: totalSkills,
		assessedAreasCount: assessedCount,
		unassessedAreasCount: unassessedCount,
		previewCount: previewRows.length,
	});

	const subtitle = careerTrackTitle
		? `See which skills the ${careerTrackTitle} track covers and how you did on the test.`
		: "See which skills this track covers and how you did on the test.";

	return (
		<section id="skill-map" aria-labelledby="skill-map-heading">
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
				<div>
					<h2
						id="skill-map-heading"
						className="text-[22px] leading-snug font-bold tracking-[-0.03em] text-foreground sm:text-[24px]"
					>
						Your Skill Map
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
							View all {totalSkills}{" "}
							{totalSkills === 1 ? "skill area" : "skill areas"}
						</span>
						<ArrowRightIcon className="size-4" aria-hidden="true" />
					</button>
				) : null}
			</div>

			{totalSkills > 0 ? (
				<>
					{/* Compact summary strip: Total / Assessed / Not assessed */}
					<div className="mt-5 grid grid-cols-3 divide-x divide-border border border-border bg-card">
						<div className="flex flex-col gap-0.5 px-3 py-3 sm:flex-row sm:items-baseline sm:gap-2.5 sm:px-5 sm:py-3.5">
							<span className="text-lg leading-none font-bold text-foreground tabular-nums sm:text-[20px]">
								{totalSkills}
							</span>
							<span className="text-xs text-muted-foreground sm:text-sm sm:text-foreground/85">
								{totalSkills === 1 ? "Skill area" : "Skill areas"}
							</span>
						</div>

						<div className="flex flex-col gap-0.5 px-3 py-3 sm:flex-row sm:items-baseline sm:gap-2.5 sm:px-5 sm:py-3.5">
							<span className="text-lg leading-none font-bold text-foreground tabular-nums sm:text-[20px]">
								{assessedCount}
							</span>
							<span className="text-xs text-muted-foreground sm:text-sm sm:text-foreground/85">
								Assessed
							</span>
						</div>

						<div className="flex flex-col gap-0.5 px-3 py-3 sm:flex-row sm:items-baseline sm:gap-2.5 sm:px-5 sm:py-3.5">
							<span className="text-lg leading-none font-bold text-foreground tabular-nums sm:text-[20px]">
								{unassessedCount}
							</span>
							<span className="text-xs text-muted-foreground sm:text-sm sm:text-foreground/85">
								Not assessed
							</span>
						</div>
					</div>

					{/* Assessed skills preview (strictly assessed only, up to 4 representative skills) */}
					{previewRows.length > 0 ? (
						<div className="mt-6">
							<h3 className="text-[17px] leading-snug font-bold tracking-[-0.02em] text-foreground sm:text-[18px]">
								Assessed in your test
							</h3>

							<div className="mt-3 overflow-x-auto">
								<Table>
									<TableHeader>
										<TableRow className="border-b border-border hover:bg-transparent">
											<TableHead className="h-9 pl-0 text-xs font-medium text-muted-foreground">
												Skill area
											</TableHead>
											<TableHead className="h-9 w-[170px] pr-0 text-xs font-medium text-muted-foreground sm:w-[220px]">
												Initial level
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
													<TableCell className="py-3.5 pr-4 pl-0 text-sm font-bold whitespace-normal text-foreground">
														{onInspectSkill ? (
															<button
																type="button"
																onClick={() => onInspectSkill(row.areaId)}
																className="text-left transition-colors hover:text-primary hover:underline hover:underline-offset-4"
															>
																{row.displayName}
															</button>
														) : (
															row.displayName
														)}
													</TableCell>
													<TableCell className="py-3.5 pr-0 text-sm whitespace-nowrap text-foreground">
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

							{unassessedSummaryNote ? (
								<p className="mt-3.5 text-sm/relaxed text-muted-foreground">
									{unassessedSummaryNote}
								</p>
							) : null}
						</div>
					) : (
						<div className="mt-5 border border-border bg-card p-5">
							<p className="text-sm font-bold text-foreground">
								No skill areas were assessed yet
							</p>
							<p className="mt-1 text-sm/relaxed text-muted-foreground">
								{answeredCount === 0
									? "All questions in this test were skipped, so no initial skill levels could be estimated. Unassessed areas don't lower your score."
									: "There wasn't enough evaluation evidence from your submitted answers to estimate initial skill levels yet. Unassessed areas don't lower your score."}
							</p>
						</div>
					)}
				</>
			) : (
				<p className="mt-4 border border-border bg-card p-5 text-sm text-muted-foreground">
					Skill coverage details are not available for this report yet.
				</p>
			)}

			{skillMapPartialError ? (
				<div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-border bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
					<span>
						Showing report snapshot — full skill map could not be refreshed.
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

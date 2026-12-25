"use client";

import { ChevronDownIcon, HelpCircleIcon, RefreshCwIcon } from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import { useEffect, useMemo, useState } from "react";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	buildSkillMapSheetSubtitle,
	getSkillMapLevelIndicator,
	sortSkillCoverageForPreview,
} from "@/features/learner/diagnose/lib/results-presentation";
import type {
	UnifiedDiagnosticResultsViewModel,
	UnifiedSkillCoverageRow,
} from "@/features/learner/diagnose/lib/unified-results";
import { cn } from "@/lib/utils";

type SkillMapFilter = "all" | "assessed" | "not_assessed";

interface SkillMapSheetContentProps {
	viewModel: UnifiedDiagnosticResultsViewModel;
	focusedSkillAreaId: string | null;
	skillMapPartialError: boolean;
	onRetrySkillMap: () => void;
}

function getRowKey(row: UnifiedSkillCoverageRow): string {
	return `${row.areaId}::${row.skillId}`;
}

function getDefaultExpandedKeys(
	rows: readonly UnifiedSkillCoverageRow[],
	focusedSkillAreaId: string | null,
): string[] {
	if (focusedSkillAreaId) {
		const target = rows.find(
			(row) => row.areaId.toLowerCase() === focusedSkillAreaId.toLowerCase(),
		);
		if (target) {
			return [getRowKey(target)];
		}
	}

	const keys: string[] = [];
	const firstAssessed = rows.find((row) => row.assessmentStatus === "assessed");
	const firstUnassessed = rows.find(
		(row) => row.assessmentStatus !== "assessed",
	);

	if (firstAssessed) {
		keys.push(getRowKey(firstAssessed));
	}
	if (firstUnassessed) {
		keys.push(getRowKey(firstUnassessed));
	}

	if (keys.length < 2 && !firstAssessed) {
		const secondDistinctUnassessed = rows.find(
			(row) =>
				row.assessmentStatus !== "assessed" &&
				row.assessmentStatus !== firstUnassessed?.assessmentStatus,
		);
		if (secondDistinctUnassessed) {
			keys.push(getRowKey(secondDistinctUnassessed));
		}
	}

	return keys;
}

export default function SkillMapSheetContent({
	viewModel,
	focusedSkillAreaId,
	skillMapPartialError,
	onRetrySkillMap,
}: SkillMapSheetContentProps) {
	const { skillCoverage, overview } = viewModel;
	const orderedRows = useMemo(
		() => sortSkillCoverageForPreview(skillCoverage.rows),
		[skillCoverage.rows],
	);

	const assessedRows = useMemo(
		() => orderedRows.filter((row) => row.assessmentStatus === "assessed"),
		[orderedRows],
	);
	const unassessedRows = useMemo(
		() => orderedRows.filter((row) => row.assessmentStatus !== "assessed"),
		[orderedRows],
	);

	const [activeFilter, setActiveFilter] = useState<SkillMapFilter>("all");
	const [expandedKeys, setExpandedKeys] = useState<string[]>(() =>
		getDefaultExpandedKeys(orderedRows, focusedSkillAreaId),
	);
	const [howExpanded, setHowExpanded] = useState(false);

	useEffect(() => {
		setActiveFilter("all");
		setExpandedKeys(getDefaultExpandedKeys(orderedRows, focusedSkillAreaId));
	}, [focusedSkillAreaId, orderedRows]);

	useEffect(() => {
		if (!focusedSkillAreaId || typeof window === "undefined") {
			return;
		}
		const target = orderedRows.find(
			(row) => row.areaId.toLowerCase() === focusedSkillAreaId.toLowerCase(),
		);
		if (!target) return;
		const frame = window.requestAnimationFrame(() => {
			const el = document.getElementById(`skill-map-item-${target.areaId}`);
			if (!el) return;
			const prefersReducedMotion = window.matchMedia(
				"(prefers-reduced-motion: reduce)",
			).matches;
			el.scrollIntoView({
				behavior: prefersReducedMotion ? "auto" : "smooth",
				block: "nearest",
			});
		});
		return () => window.cancelAnimationFrame(frame);
	}, [focusedSkillAreaId, orderedRows]);

	const visibleRows =
		activeFilter === "assessed"
			? assessedRows
			: activeFilter === "not_assessed"
				? unassessedRows
				: orderedRows;

	const handleFilterChange = (nextFilter: SkillMapFilter) => {
		setActiveFilter(nextFilter);
		const nextRows =
			nextFilter === "assessed"
				? assessedRows
				: nextFilter === "not_assessed"
					? unassessedRows
					: orderedRows;
		const nextRowKeys = new Set(nextRows.map(getRowKey));
		const hasVisibleExpanded = expandedKeys.some((key) => nextRowKeys.has(key));
		if (!hasVisibleExpanded && nextRows[0]) {
			setExpandedKeys((prev) => [...prev, getRowKey(nextRows[0])]);
		}
	};

	const subtitle = buildSkillMapSheetSubtitle({
		totalAreasCount: skillCoverage.totalAreasCount,
		coveredAreasCount: skillCoverage.coveredAreasCount,
		assessedAreasCount: skillCoverage.assessedAreasCount,
	});

	const filterTabs: Array<{
		id: SkillMapFilter;
		label: string;
		count: number;
	}> = [
		{ id: "all", label: "All", count: skillCoverage.totalAreasCount },
		{
			id: "assessed",
			label: "Assessed",
			count: skillCoverage.assessedAreasCount,
		},
		{
			id: "not_assessed",
			label: "Not assessed",
			count: skillCoverage.unassessedAreasCount,
		},
	];

	return (
		<>
			{/* Header + filter tabs */}
			<SheetHeader className="shrink-0 gap-0 border-b border-border px-5 pt-5 pb-0 sm:px-7">
				<div className="flex items-center gap-2 pr-10">
					<span aria-hidden="true" className="size-2 shrink-0 bg-highlight" />
					<span className="truncate font-mono text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
						{overview.careerTrackTitle}
					</span>
				</div>

				<SheetTitle className="mt-2.5 pr-8 text-[22px] leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-[24px]">
					Your Skill Map
				</SheetTitle>

				<SheetDescription className="mt-1.5 text-sm/relaxed text-muted-foreground">
					{subtitle}
				</SheetDescription>

				<div
					role="tablist"
					aria-label="Filter skill areas"
					className="mt-5 flex items-center gap-5 overflow-x-auto sm:gap-7"
				>
					{filterTabs.map((tab) => {
						const isActive = activeFilter === tab.id;
						return (
							<button
								key={tab.id}
								type="button"
								role="tab"
								aria-selected={isActive}
								onClick={() => handleFilterChange(tab.id)}
								className={cn(
									"-mb-px shrink-0 border-b-2 pb-2.5 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
									isActive
										? "border-primary font-bold text-primary"
										: "border-transparent font-medium text-muted-foreground hover:text-foreground",
								)}
							>
								{tab.label} ({tab.count})
							</button>
						);
					})}
				</div>
			</SheetHeader>

			{/* Scrollable curriculum skill accordions */}
			<div className="flex-1 overflow-y-auto px-5 py-2 sm:px-7">
				{skillMapPartialError ? (
					<div className="my-3 flex flex-wrap items-center justify-between gap-3 border border-border bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
						<span>
							Showing report snapshot — full skill map details could not be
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

				{visibleRows.length > 0 ? (
					<Accordion
						type="multiple"
						value={expandedKeys}
						onValueChange={setExpandedKeys}
						className="divide-y divide-border"
					>
						{visibleRows.map((row) => {
							const itemKey = getRowKey(row);
							const indicator = getSkillMapLevelIndicator(row);
							const isAssessed = row.assessmentStatus === "assessed";

							return (
								<AccordionItem
									key={itemKey}
									id={`skill-map-item-${row.areaId}`}
									value={itemKey}
									className="border-border"
								>
									<AccordionPrimitive.Header className="flex">
										<AccordionPrimitive.Trigger className="group flex w-full items-start justify-between gap-3 py-4 text-left transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring">
											<span className="flex min-w-0 flex-1 items-start gap-2.5">
												<ChevronDownIcon
													aria-hidden="true"
													className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180"
												/>
												<span className="text-[15px] leading-snug font-bold tracking-[-0.01em] text-foreground group-hover:text-primary">
													{row.displayName}
												</span>
											</span>

											<span className="mt-0.5 inline-flex shrink-0 items-center gap-2 text-xs font-medium whitespace-nowrap text-foreground sm:text-[13px]">
												<span
													aria-hidden="true"
													className={cn(
														"size-2 shrink-0 rounded-full",
														indicator.dotClassName,
													)}
												/>
												<span>{indicator.label}</span>
											</span>
										</AccordionPrimitive.Trigger>
									</AccordionPrimitive.Header>

									<AccordionContent className="pb-4 pl-6.5 [&_p:not(:last-child)]:mb-0">
										<div className="space-y-2.5 text-[13.5px]/relaxed">
											{row.description ? (
												<p className="text-muted-foreground">
													{row.description}
												</p>
											) : null}

											{row.keyTopics.length > 0 ? (
												<p className="text-muted-foreground">
													<strong className="mr-1.5 font-semibold text-foreground">
														Key topics
													</strong>
													<span>{row.keyTopics.join(", ")}</span>
												</p>
											) : null}

											{isAssessed && row.feedback ? (
												<div className="border-l-2 border-primary pl-3 text-foreground/90">
													<strong className="mr-1.5 font-semibold text-foreground">
														Your result
													</strong>
													<span>{row.feedback}</span>
												</div>
											) : !isAssessed && row.unassessedReason ? (
												<div className="border-l-2 border-border pl-3 text-muted-foreground">
													<strong className="mr-1.5 font-semibold text-foreground">
														Why no level?
													</strong>
													<span>{row.unassessedReason}</span>
												</div>
											) : null}
										</div>
									</AccordionContent>
								</AccordionItem>
							);
						})}
					</Accordion>
				) : (
					<div className="py-10 text-center">
						<p className="text-sm font-semibold text-foreground">
							{activeFilter === "assessed"
								? "No assessed skill areas yet"
								: activeFilter === "not_assessed"
									? "All skill areas were assessed"
									: "No skill areas available"}
						</p>
						<p className="mt-1.5 text-xs/relaxed text-muted-foreground">
							{activeFilter === "assessed"
								? "None of the curriculum skill areas have an estimated level from this test yet. Unassessed areas don't lower your score."
								: activeFilter === "not_assessed"
									? "Every skill area in this track received an initial level from your test answers."
									: "Skill area details are not available for this report yet."}
						</p>
					</div>
				)}
			</div>

			{/* Sticky expandable explanation footer */}
			<div className="shrink-0 border-t border-border bg-popover">
				<Collapsible open={howExpanded} onOpenChange={setHowExpanded}>
					<CollapsibleTrigger className="group flex w-full items-start justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-surface/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-7">
						<span className="flex min-w-0 items-start gap-2.5">
							<HelpCircleIcon
								className="mt-0.5 size-5 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span className="min-w-0">
								<span className="block text-[15px] leading-snug font-bold tracking-[-0.01em] text-primary">
									How are skill levels determined?
								</span>
								<span className="mt-0.5 block text-xs text-muted-foreground">
									Unassessed areas don&apos;t lower your score.
								</span>
							</span>
						</span>

						<ChevronDownIcon
							aria-hidden="true"
							className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180"
						/>
					</CollapsibleTrigger>

					<CollapsibleContent className="max-h-56 overflow-y-auto border-t border-border/70 bg-surface/50 px-5 py-4 sm:px-7">
						<div className="space-y-2.5 text-xs/relaxed text-muted-foreground">
							<p>
								Initial levels (
								<strong className="text-foreground">Needs improvement</strong>,{" "}
								<strong className="text-foreground">Developing</strong>, or{" "}
								<strong className="text-foreground">Proficient</strong>) are
								estimated strictly from the questions you answered and had
								evaluated in this Skill Test.
							</p>
							<p>
								<strong className="text-foreground">Mastered</strong> is never
								awarded from the initial Skill Test alone — it requires
								independent practice, checkpoints, and verification as you
								progress.
							</p>
							<p>
								Skipped questions, skills outside your initial test questions,
								and answers without enough evaluation evidence stay marked{" "}
								<strong className="text-foreground">Not assessed</strong>. They
								never receive a zero score and never lower your results.
							</p>
							<p className="text-[11px] text-muted-foreground/90">
								{skillCoverage.disclaimer}
							</p>
						</div>
					</CollapsibleContent>
				</Collapsible>
			</div>
		</>
	);
}

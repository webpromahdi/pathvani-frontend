"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CheckIcon,
	CodeXmlIcon,
	StarIcon,
} from "lucide-react";
import type {
	DiagnosticSkillMapView,
	InitialSkillMapNode,
	ProficiencyLevel,
	SkillGapReport,
} from "@/api/contracts/learner/diagnostic";
import { Button } from "@/components/ui/button";
import {
	ASSESSMENT_AREA_ICONS,
	TRACK_ICONS,
} from "@/features/career-tracks/lib/icons";
import { proficiencyMeta } from "@/features/learner/diagnose/proficiency";
import { cn } from "@/lib/utils";
import type { SkillTestResultsTab } from "./SkillGapReportTab";

function HalfFilledCircleIcon({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 16 16"
			fill="none"
			aria-hidden="true"
			className={className}
		>
			<circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
			<path d="M8 1.75A6.25 6.25 0 0 1 8 14.25V1.75Z" fill="currentColor" />
		</svg>
	);
}

function StatusGlyph({ level }: { level: ProficiencyLevel }) {
	switch (level) {
		case "not_assessed":
			return (
				<span
					aria-hidden="true"
					className="size-3.5 shrink-0 rounded-full border-[1.5px] border-muted-foreground/60"
				/>
			);
		case "needs_improvement":
			return (
				<HalfFilledCircleIcon className="size-3.5 shrink-0 text-warning" />
			);
		case "developing":
			return (
				<span
					aria-hidden="true"
					className="size-3 shrink-0 rounded-full bg-chart-2"
				/>
			);
		case "proficient":
			return (
				<span
					aria-hidden="true"
					className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground"
				>
					<CheckIcon className="size-2.5 stroke-[3]" />
				</span>
			);
		case "mastered":
			return (
				<span
					aria-hidden="true"
					className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
				>
					<StarIcon className="size-2.5 fill-current" />
				</span>
			);
	}
}

function SkillNodeCard({ node }: { node: InitialSkillMapNode }) {
	const Icon = ASSESSMENT_AREA_ICONS[node.icon] ?? CodeXmlIcon;
	const isDashed =
		node.proficiency === "needs_improvement" ||
		node.proficiency === "not_assessed";

	return (
		<div
			className={cn(
				"flex min-h-[5.25rem] items-center gap-4 bg-card px-5 py-4",
				isDashed
					? "border border-dashed border-muted-foreground/45 dark:border-muted-foreground/50"
					: "border border-border",
			)}
		>
			<Icon
				className="size-6 shrink-0 stroke-[1.6] text-primary"
				aria-hidden="true"
			/>
			<div className="min-w-0 flex-1">
				<p className="truncate text-[15px] font-bold text-foreground sm:text-base">
					{node.title}
				</p>
				<p className="mt-1 inline-flex items-center gap-2 text-xs text-muted-foreground sm:text-[13px]">
					<StatusGlyph level={node.proficiency} />
					<span>{proficiencyMeta[node.proficiency].label}</span>
				</p>
			</div>
		</div>
	);
}

type InitialSkillMapTabProps = {
	report: SkillGapReport;
	skillMap?: DiagnosticSkillMapView | null;
	onNavigateTab: (tab: SkillTestResultsTab) => void;
};

export default function InitialSkillMapTab({
	report,
	skillMap,
	onNavigateTab,
}: InitialSkillMapTabProps) {
	const trackIcon = skillMap?.careerTrack.icon ?? report.careerTrackIcon;
	const trackTitle = skillMap?.careerTrack.title ?? report.careerTrackTitle;
	const nodes = skillMap?.skillMapNodes ?? report.skillMapNodes;
	const disclaimer =
		skillMap?.disclaimer ??
		report.disclaimer ??
		"This map is an initial estimate based on your Skill Test.";

	const RootIcon = TRACK_ICONS[trackIcon] ?? CodeXmlIcon;

	// Group the role skill areas into 3 vertical branches of 2 nodes each (matching reference layout)
	const columns: InitialSkillMapNode[][] = [];
	for (let col = 0; col < 3; col += 1) {
		const top = nodes[col * 2];
		const bottom = nodes[col * 2 + 1];
		const pair = [top, bottom].filter(Boolean) as InitialSkillMapNode[];
		if (pair.length > 0) columns.push(pair);
	}

	return (
		<div className="flex flex-col gap-7">
			<section
				aria-label={`Initial Skill Map for ${trackTitle}`}
				className="border border-border bg-card bg-dot-grid px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10"
			>
				{/* Root Track Node */}
				<div className="flex justify-center">
					<div className="inline-flex items-center gap-3 bg-brand-purple px-7 py-3.5 text-base font-bold text-brand-white sm:text-lg dark:border dark:border-primary/40">
						<RootIcon className="size-5 shrink-0" aria-hidden="true" />
						<span>{trackTitle}</span>
					</div>
				</div>

				{/* Desktop 3-Branch Skill Tree */}
				<div className="hidden md:block">
					<div aria-hidden="true" className="mx-auto h-7 w-px bg-primary/40" />
					<div className="grid grid-cols-3">
						{columns.map((column, colIdx) => {
							const isFirst = colIdx === 0;
							const isLast = colIdx === columns.length - 1;
							const topNode = column[0];
							const bottomNode = column[1];

							return (
								<div
									key={topNode?.areaId ?? colIdx}
									className="flex flex-col px-2.5 lg:px-4"
								>
									{/* Horizontal distribution bar + vertical drop leg into top node */}
									<div
										aria-hidden="true"
										className="relative -mx-2.5 h-7 lg:-mx-4"
									>
										{columns.length > 1 ? (
											<span
												className={cn(
													"absolute top-0 h-px bg-primary/40",
													isFirst && "right-0 left-1/2",
													isLast && "right-1/2 left-0",
													!isFirst && !isLast && "inset-x-0",
												)}
											/>
										) : null}
										<span className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-primary/40" />
									</div>

									{topNode ? <SkillNodeCard node={topNode} /> : null}

									{bottomNode ? (
										<>
											<div
												aria-hidden="true"
												className="mx-auto h-7 w-px bg-primary/40"
											/>
											<SkillNodeCard node={bottomNode} />
										</>
									) : null}
								</div>
							);
						})}
					</div>
				</div>

				{/* Mobile Branching Skill Tree */}
				<div className="mt-5 md:hidden">
					<ul className="ml-4 flex flex-col gap-3 border-l border-primary/40 pl-5">
						{nodes.map((node) => (
							<li key={node.areaId} className="relative">
								<span
									aria-hidden="true"
									className="absolute top-1/2 -left-5 h-px w-5 bg-primary/40"
								/>
								<SkillNodeCard node={node} />
							</li>
						))}
					</ul>
				</div>

				<p className="mt-8 text-xs text-muted-foreground sm:text-[13px]">
					{disclaimer}
				</p>
			</section>

			<div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
				<button
					type="button"
					onClick={() => onNavigateTab("report")}
					className="inline-flex items-center gap-2 py-2 text-sm font-semibold text-primary transition-colors outline-none hover:text-primary/80 focus-visible:underline"
				>
					<ArrowLeftIcon className="size-4 shrink-0" aria-hidden="true" />
					<span>Skill-Gap Report</span>
				</button>

				<Button
					type="button"
					size="xl"
					className="w-full sm:w-auto sm:px-6"
					onClick={() => onNavigateTab("priorities")}
				>
					<span>View preparation priorities</span>
					<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>
		</div>
	);
}

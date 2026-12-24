"use client";

import {
	ChevronRightIcon,
	InfoIcon,
	ListChecksIcon,
	NetworkIcon,
} from "lucide-react";
import type { DiagnosticSheetPanel } from "@/features/learner/diagnose/lib/results-presentation";

interface ExploreResultsCardProps {
	totalAreasCount: number;
	totalQuestions: number;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
}

export default function ExploreResultsCard({
	totalAreasCount,
	totalQuestions,
	onOpenSheet,
}: ExploreResultsCardProps) {
	const items: Array<{
		id: DiagnosticSheetPanel;
		label: string;
		count: string | null;
		icon: typeof NetworkIcon;
	}> = [
		{
			id: "map",
			label: "Initial skill map",
			count:
				totalAreasCount > 0
					? `${totalAreasCount} ${totalAreasCount === 1 ? "skill" : "skills"}`
					: null,
			icon: NetworkIcon,
		},
		{
			id: "qs",
			label: "Question feedback",
			count:
				totalQuestions > 0
					? `${totalQuestions} ${totalQuestions === 1 ? "question" : "questions"}`
					: null,
			icon: ListChecksIcon,
		},
		{
			id: "how",
			label: "How this was assessed",
			count: null,
			icon: InfoIcon,
		},
	];

	return (
		<section
			aria-labelledby="explore-results-heading"
			className="flex flex-1 flex-col border border-border bg-card p-4 sm:p-6"
		>
			<h2
				id="explore-results-heading"
				className="mb-2 text-[19px] leading-snug font-bold tracking-[-0.03em] text-foreground"
			>
				Explore your results
			</h2>

			<div className="divide-y divide-border">
				{items.map((item) => {
					const Icon = item.icon;
					return (
						<button
							key={item.id}
							type="button"
							onClick={() => onOpenSheet(item.id)}
							className="group flex w-full items-center gap-2.5 py-3.5 text-left text-[13.5px] font-bold text-foreground transition-colors first:pt-2.5 last:pb-0 hover:text-primary"
						>
							<Icon
								className="size-[17px] shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
								aria-hidden="true"
							/>
							<span className="group-hover:underline group-hover:underline-offset-4">
								{item.label}
							</span>
							{item.count ? (
								<span className="hidden text-xs font-normal text-muted-foreground sm:inline">
									{item.count}
								</span>
							) : null}
							<ChevronRightIcon
								className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
								aria-hidden="true"
							/>
						</button>
					);
				})}
			</div>
		</section>
	);
}

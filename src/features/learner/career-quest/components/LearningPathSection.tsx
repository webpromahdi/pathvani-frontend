"use client";

import { ArrowUpRightIcon, ChevronRightIcon } from "lucide-react";
import type { CareerQuestSkillSummary } from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import { getSkillIcon } from "@/features/learner/career-quest/lib/skill-icons";
import { cn } from "@/lib/utils";

interface LearningPathSectionProps {
	skills: CareerQuestSkillSummary[];
}

export default function LearningPathSection({
	skills,
}: LearningPathSectionProps) {
	return (
		<section
			aria-labelledby="learning-path-heading"
			className="flex flex-col gap-3.5"
		>
			<div className="flex items-baseline justify-between gap-4">
				<h2
					id="learning-path-heading"
					className="text-xl font-bold tracking-tight text-foreground"
				>
					Learning path
				</h2>
				<AppLink
					href={LEARNER_ROUTES.skillMap}
					className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
				>
					<span>View My Skill Progress</span>
					<ArrowUpRightIcon className="size-4" aria-hidden="true" />
				</AppLink>
			</div>

			<ul className="divide-y divide-border border-y border-border bg-card">
				{skills.map((row, idx) => {
					const Icon = getSkillIcon(row.slug || row.skillNodeId, idx);
					const percent =
						row.missionsTotal > 0
							? Math.round((row.missionsCompleted / row.missionsTotal) * 100)
							: 0;

					return (
						<li key={row.skillNodeId}>
							<AppLink
								href={LEARNER_ROUTES.careerQuestSkill(row.skillNodeId)}
								className={cn(
									"group flex items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-surface sm:px-5",
									row.isCurrentFocus &&
										"border-l-[3px] border-l-primary bg-surface",
								)}
							>
								<div className="flex min-w-0 items-center gap-3.5">
									<span
										aria-hidden="true"
										className={cn(
											"flex size-9 shrink-0 items-center justify-center",
											row.isCurrentFocus
												? "text-primary"
												: "text-foreground/80",
										)}
									>
										<Icon className="size-5" />
									</span>
									<div className="min-w-0">
										<p className="truncate text-[15px] font-semibold text-foreground transition-colors group-hover:text-primary">
											{row.name}
										</p>
										<p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
											{row.missionsCompleted}/{row.missionsTotal} missions
											{row.chaptersTotal > 0
												? ` · ${row.chaptersCompleted}/${row.chaptersTotal} chapters`
												: ""}
										</p>
									</div>
								</div>

								<div className="flex shrink-0 items-center gap-4">
									<Progress
										value={percent}
										aria-label={`${row.name}: ${row.missionsCompleted} of ${row.missionsTotal} missions completed`}
										className="hidden h-1.5 w-28 bg-primary/15 sm:block md:w-36"
									/>
									<ChevronRightIcon
										className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
										aria-hidden="true"
									/>
								</div>
							</AppLink>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

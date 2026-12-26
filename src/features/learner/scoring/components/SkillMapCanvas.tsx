"use client";

import { BriefcaseIcon, SnowflakeIcon } from "lucide-react";
import type { SkillProgress } from "@/api/contracts/learner/scoring";
import {
	skillStatusLabels,
	skillStatusStyles,
} from "@/features/learner/career-quest/lib/quest-labels";
import { cn } from "@/lib/utils";

interface SkillMapCanvasProps {
	trackName: string;
	skills: SkillProgress[];
	selectedSkillId: string;
	onSelectSkill: (skillId: string) => void;
}

/**
 * Geometric tree hierarchy matching Reference Image 2:
 * Centered Career Track root node connected by crisp orthogonal branches
 * to rows of clickable Skill nodes. Scales dynamically to any number of skills.
 */
export default function SkillMapCanvas({
	trackName,
	skills,
	selectedSkillId,
	onSelectSkill,
}: SkillMapCanvasProps) {
	// Chunk skills into pairs for balanced 2-column tree rows
	const rows: SkillProgress[][] = [];
	for (let i = 0; i < skills.length; i += 2) {
		rows.push(skills.slice(i, i + 2));
	}

	return (
		<div className="flex flex-col items-center px-4 py-8 sm:px-8 sm:py-10">
			{/* Career Track Root Node */}
			<div className="relative z-10 flex min-w-56 flex-col items-center gap-1.5 border border-border bg-background px-7 py-4 text-center sm:min-w-72">
				<BriefcaseIcon className="size-5 text-primary" aria-hidden="true" />
				<p className="text-[15px] font-bold tracking-tight text-foreground">
					{trackName}
				</p>
			</div>

			{/* Vertical trunk from root */}
			{rows.length > 0 ? (
				<div className="h-7 w-px bg-border" aria-hidden="true" />
			) : null}

			{/* Branch Rows */}
			<div className="flex w-full max-w-xl flex-col">
				{rows.map((row, rowIdx) => {
					const isPair = row.length === 2;
					const hasNextRow = rowIdx < rows.length - 1;
					const rowKey = row.map((s) => s.skillNodeId).join("__");

					return (
						<div key={rowKey} className="relative flex flex-col items-center">
							{/* Orthogonal connector bar for pair rows on sm+ */}
							{isPair ? (
								<div
									aria-hidden="true"
									className="relative hidden h-5 w-full sm:block"
								>
									{/* Horizontal bar spanning centers of left & right columns */}
									<span className="absolute top-0 right-1/4 left-1/4 h-px bg-border" />
									{/* Left drop */}
									<span className="absolute top-0 bottom-0 left-1/4 w-px bg-border" />
									{/* Right drop */}
									<span className="absolute top-0 right-1/4 bottom-0 w-px bg-border" />
									{/* Center vertical trunk continuing to next row */}
									{hasNextRow ? (
										<span className="absolute top-0 bottom-[-100%] left-1/2 w-px -translate-x-1/2 bg-border" />
									) : null}
								</div>
							) : null}

							{/* Skill Cards */}
							<div
								className={cn(
									"relative grid w-full gap-4 sm:gap-7",
									isPair ? "sm:grid-cols-2" : "max-w-xs grid-cols-1",
								)}
							>
								{/* Subtle center cross-connector + vertical trunk between paired cards */}
								{isPair ? (
									<>
										<span
											aria-hidden="true"
											className="pointer-events-none absolute top-1/2 left-1/2 hidden h-px w-7 -translate-x-1/2 -translate-y-1/2 bg-border sm:block"
										/>
										{hasNextRow ? (
											<span
												aria-hidden="true"
												className="pointer-events-none absolute top-0 bottom-[-1.75rem] left-1/2 hidden w-px -translate-x-1/2 bg-border sm:block"
											/>
										) : null}
									</>
								) : null}

								{row.map((skill) => {
									const isSelected = skill.skillNodeId === selectedSkillId;
									const style = skillStatusStyles[skill.status];
									const isUnassessed = skill.status === "not_assessed";
									const isWeak = skill.status === "needs_improvement";

									return (
										<button
											key={skill.skillNodeId}
											type="button"
											aria-pressed={isSelected}
											onClick={() => onSelectSkill(skill.skillNodeId)}
											className={cn(
												"relative z-10 flex w-full flex-col gap-2 border px-4 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
												isSelected
													? "border-2 border-primary bg-surface-strong/65"
													: isWeak || isUnassessed
														? "border-dashed border-border bg-surface/65 hover:border-primary/50"
														: "border-border bg-background hover:border-primary/50 hover:bg-surface/40",
											)}
										>
											<span className="text-[15px] font-bold tracking-tight text-foreground">
												{skill.name}
											</span>

											<div className="flex flex-wrap items-center justify-between gap-2">
												<span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
													<span
														aria-hidden="true"
														className={cn(
															"size-2 shrink-0 rounded-full",
															style.dotClass,
														)}
													/>
													<span>{skillStatusLabels[skill.status]}</span>
												</span>

												{skill.assessmentsCount > 0 &&
												(skill.freshnessFactor < 1 || skill.decaySuspended) ? (
													<span
														title={
															skill.decaySuspended
																? "Skill freshness decay suspended"
																: `Skill freshness ${Math.round(skill.freshnessFactor * 100)}%`
														}
														className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground"
													>
														{skill.decaySuspended ? (
															<SnowflakeIcon
																className="size-3 text-primary"
																aria-hidden="true"
															/>
														) : null}
														{Math.round(skill.freshnessFactor * 100)}%
													</span>
												) : null}
											</div>
										</button>
									);
								})}
							</div>

							{/* Spacing between rows */}
							{hasNextRow ? <div className="h-7" aria-hidden="true" /> : null}
						</div>
					);
				})}
			</div>
		</div>
	);
}

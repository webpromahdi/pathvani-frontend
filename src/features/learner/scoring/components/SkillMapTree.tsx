"use client";

import {
	CheckCircle2Icon,
	CircleDashedIcon,
	FlagIcon,
	SnowflakeIcon,
} from "lucide-react";
import type { SkillProgress } from "@/api/contracts/learner/scoring";
import { proficiencyMeta } from "@/features/learner/diagnose/proficiency";
import { cn } from "@/lib/utils";

/**
 * Interactive, accessible hierarchical Skill Map visual (Career Track -> Skill -> Chapter -> Concept).
 * Uses clean structural connectors and keyboard-focusable nodes rather than a heavy graph library.
 */
export default function SkillMapTree({
	trackName,
	skills,
	selectedSkillId,
	onSelectSkill,
}: {
	trackName: string;
	skills: SkillProgress[];
	selectedSkillId: string;
	onSelectSkill: (skillId: string) => void;
}) {
	return (
		<div className="flex flex-col gap-6">
			{/* Root Track Node */}
			<div className="flex items-center gap-3 border-l-2 border-primary bg-surface px-4 py-3">
				<span className="size-2.5 shrink-0 bg-primary" aria-hidden="true" />
				<div className="min-w-0 flex-1">
					<p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
						Career Track Root
					</p>
					<p className="text-sm font-semibold text-foreground">{trackName}</p>
				</div>
				<span className="font-mono text-xs text-muted-foreground">
					{skills.length} skills
				</span>
			</div>

			{/* Branch Hierarchy */}
			<div className="relative flex flex-col gap-3 pl-4 sm:pl-6">
				<span
					aria-hidden="true"
					className="absolute top-0 bottom-4 left-1.5 w-px bg-border sm:left-2.5"
				/>

				{skills.map((skill) => {
					const selected = skill.skillNodeId === selectedSkillId;
					const meta = proficiencyMeta[skill.status];
					const isUnassessed = skill.status === "not_assessed";

					return (
						<div key={skill.skillNodeId} className="relative">
							{/* Horizontal branch connector */}
							<span
								aria-hidden="true"
								className="absolute top-6 -left-2.5 h-px w-2.5 bg-border sm:-left-3.5 sm:w-3.5"
							/>

							<button
								type="button"
								onClick={() => onSelectSkill(skill.skillNodeId)}
								aria-pressed={selected}
								className={cn(
									"flex w-full flex-col gap-3 border p-4 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
									selected
										? "border-primary bg-secondary/40 ring-1 ring-primary"
										: "border-border bg-background hover:border-primary/40",
								)}
							>
								<div className="flex flex-wrap items-start justify-between gap-2">
									<div className="flex items-center gap-2.5">
										{isUnassessed ? (
											<CircleDashedIcon
												className="size-4 shrink-0 text-muted-foreground"
												aria-hidden="true"
											/>
										) : (
											<CheckCircle2Icon
												className={cn(
													"size-4 shrink-0",
													skill.status === "mastered" ||
														skill.status === "proficient"
														? "text-success"
														: "text-primary",
												)}
												aria-hidden="true"
											/>
										)}
										<span className="text-sm font-semibold text-foreground">
											{skill.name}
										</span>
										{skill.isMustHave ? (
											<span className="border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground uppercase">
												Core · {skill.weight}%
											</span>
										) : (
											<span className="font-mono text-[11px] text-muted-foreground">
												{skill.weight}%
											</span>
										)}
									</div>

									<span
										className={cn(
											"border px-2 py-0.5 font-mono text-[11px]",
											meta.className,
										)}
									>
										{meta.label}
									</span>
								</div>

								{/* Mastery bar (never mission completion %; blank when unassessed) */}
								<div className="flex items-center gap-3">
									<div className="h-1.5 flex-1 bg-muted" aria-hidden="true">
										{!isUnassessed ? (
											<div
												className={cn("h-full transition-all", meta.bar)}
												style={{
													width: `${Math.min(100, Math.max(4, skill.masteryScore))}%`,
												}}
											/>
										) : null}
									</div>
									<span className="w-20 text-right font-mono text-xs text-foreground">
										{isUnassessed
											? "Unassessed"
											: `${Math.round(skill.masteryScore)} / 100`}
									</span>
								</div>

								{/* Chapter sub-nodes preview */}
								<div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
									{skill.topics.map((topic) => (
										<span
											key={topic.chapterId}
											className="inline-flex items-center gap-1"
										>
											{topic.isCheckpointRequired ? (
												<FlagIcon
													className={cn(
														"size-3",
														topic.checkpointPassed
															? "text-success"
															: "text-muted-foreground",
													)}
													aria-hidden="true"
												/>
											) : (
												<span
													className="size-1.5 bg-border"
													aria-hidden="true"
												/>
											)}
											<span
												className={
													topic.checkpointPassed ? "text-foreground" : undefined
												}
											>
												{topic.name}
											</span>
										</span>
									))}
									{skill.assessmentsCount > 0 ? (
										<span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px]">
											{skill.decaySuspended ? (
												<SnowflakeIcon
													className="size-3 text-primary"
													aria-hidden="true"
												/>
											) : null}
											Freshness {Math.round(skill.freshnessFactor * 100)}%
										</span>
									) : null}
								</div>
							</button>
						</div>
					);
				})}
			</div>
		</div>
	);
}

"use client";

import {
	ArrowRightIcon,
	ChevronRightIcon,
	Loader2Icon,
	LockIcon,
} from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import AppLink from "@/components/shared/AppLink";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	SKILL_FRESHNESS_LABELS,
	SKILL_STATUS_META,
	TOPIC_ACTION_LABELS,
} from "@/features/learner/skill-progress/lib/skill-progress-meta";
import type {
	SkillProgressItem,
	SkillProgressTopic,
} from "@/features/learner/skill-progress/types";
import { cn } from "@/lib/utils";

interface SkillMasteryAccordionProps {
	skills: readonly SkillProgressItem[];
	expandedIds: string[];
	onExpandedChange: (nextIds: string[]) => void;
	canLaunch: boolean;
	launchingTopicId: string | null;
	onLaunchTopic: (topic: SkillProgressTopic) => void;
}

export default function SkillMasteryAccordion({
	skills,
	expandedIds,
	onExpandedChange,
	canLaunch,
	launchingTopicId,
	onLaunchTopic,
}: SkillMasteryAccordionProps) {
	const isBusy = Boolean(launchingTopicId);

	return (
		<div className="border border-border bg-card">
			<AccordionPrimitive.Root
				data-slot="accordion"
				type="multiple"
				value={expandedIds}
				onValueChange={onExpandedChange}
				className="divide-y divide-border"
			>
				{skills.map((skill) => {
					const statusMeta = SKILL_STATUS_META[skill.status];
					const isAssessed = skill.status !== "not_assessed";

					return (
						<AccordionPrimitive.Item
							key={skill.id}
							value={skill.id}
							data-slot="accordion-item"
						>
							<AccordionPrimitive.Header className="flex">
								<AccordionPrimitive.Trigger
									data-slot="accordion-trigger"
									className="group w-full px-4 py-4 text-left transition-colors outline-none hover:bg-surface/60 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
								>
									{/* Desktop / Tablet (md+) single-row aligned layout */}
									<div className="hidden md:grid md:grid-cols-[minmax(0,1fr)_11rem_10.5rem_3.5rem] md:items-center md:gap-4">
										<div className="flex min-w-0 items-center gap-3">
											<ChevronRightIcon
												className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-90"
												aria-hidden="true"
											/>
											<span className="truncate text-[15px] font-bold tracking-tight text-foreground">
												{skill.name}
											</span>
										</div>

										<span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
											<span
												aria-hidden="true"
												className={cn(
													"size-2 shrink-0 rounded-full",
													statusMeta.dotClass,
												)}
											/>
											<span>{statusMeta.label}</span>
										</span>

										{isAssessed ? (
											<Progress
												value={skill.masteryPercent}
												aria-label={`${skill.name} mastery ${skill.masteryPercent}%`}
												className="h-2 w-full bg-primary/15"
											/>
										) : (
											<span aria-hidden="true" />
										)}

										<span className="text-right text-sm font-bold tabular-nums">
											{isAssessed ? (
												<span className="text-foreground">
													{skill.masteryPercent}%
												</span>
											) : (
												<span
													aria-hidden="true"
													className="text-muted-foreground"
												>
													&mdash;
												</span>
											)}
										</span>
									</div>

									{/* Mobile (< md) stacked layout */}
									<div className="flex flex-col gap-2.5 md:hidden">
										<div className="flex items-start justify-between gap-3">
											<span className="text-[15px] font-bold leading-snug tracking-tight text-foreground">
												{skill.name}
											</span>
											<ChevronRightIcon
												className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-90"
												aria-hidden="true"
											/>
										</div>

										{isAssessed ? (
											<div className="grid grid-cols-[8.75rem_minmax(0,1fr)_2.75rem] items-center gap-2.5">
												<span className="inline-flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
													<span
														aria-hidden="true"
														className={cn(
															"size-2 shrink-0 rounded-full",
															statusMeta.dotClass,
														)}
													/>
													<span className="truncate">{statusMeta.label}</span>
												</span>
												<Progress
													value={skill.masteryPercent}
													aria-label={`${skill.name} mastery ${skill.masteryPercent}%`}
													className="h-2 w-full bg-primary/15"
												/>
												<span className="text-right text-sm font-bold text-foreground tabular-nums">
													{skill.masteryPercent}%
												</span>
											</div>
										) : (
											<div className="flex items-center justify-between gap-3">
												<span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
													<span
														aria-hidden="true"
														className={cn(
															"size-2 shrink-0 rounded-full",
															statusMeta.dotClass,
														)}
													/>
													<span>{statusMeta.label}</span>
												</span>
												<span
													aria-hidden="true"
													className="text-right text-sm font-bold text-muted-foreground"
												>
													&mdash;
												</span>
											</div>
										)}
									</div>
								</AccordionPrimitive.Trigger>
							</AccordionPrimitive.Header>

							<AccordionPrimitive.Content
								data-slot="accordion-content"
								className="overflow-hidden data-open:animate-accordion-down data-closed:animate-accordion-up data-closed:fill-mode-forwards"
							>
								<div className="border-t border-border/70 bg-surface px-4 py-4 sm:px-5">
									<p className="mb-2.5 text-xs text-muted-foreground md:pl-7">
										{isAssessed ? (
											<>
												<span>{skill.lastPracticedLabel}</span>
												<span aria-hidden="true" className="mx-1.5">
													&bull;
												</span>
												<span>
													{SKILL_FRESHNESS_LABELS[skill.freshnessStatus]}
												</span>
											</>
										) : (
											<>
												<span>Not yet assessed</span>
												<span aria-hidden="true" className="mx-1.5">
													&bull;
												</span>
												<span>Explore a topic below to establish mastery</span>
											</>
										)}
									</p>

									{skill.topics.length === 0 ? (
										<p className="py-2 text-xs text-muted-foreground md:pl-7">
											No topics configured for this skill yet.
										</p>
									) : (
										<ul className="flex flex-col">
											{skill.topics.map((topic, index) => {
												const topicStatus = SKILL_STATUS_META[topic.status];
												const actionLabel =
													TOPIC_ACTION_LABELS[topic.actionType];
												const isLast = index === skill.topics.length - 1;
												const isLaunchingThis = launchingTopicId === topic.id;

												return (
													<li key={topic.id}>
														{/* Desktop / Tablet (md+) aligned tree row */}
														<div className="hidden md:grid md:grid-cols-[minmax(0,1fr)_11rem_10.5rem_3.5rem] md:items-center md:gap-4">
															<div className="relative py-2 pl-12">
																<span
																	aria-hidden="true"
																	className={cn(
																		"pointer-events-none absolute top-0 left-8 w-px bg-border",
																		isLast ? "h-1/2" : "bottom-0",
																	)}
																/>
																<span
																	aria-hidden="true"
																	className="pointer-events-none absolute top-1/2 left-8 h-px w-3 bg-border"
																/>
																<span className="text-sm font-medium text-foreground">
																	{topic.name}
																</span>
															</div>

															<span className="inline-flex items-center gap-2 py-2 text-sm text-muted-foreground">
																<span
																	aria-hidden="true"
																	className={cn(
																		"size-2 shrink-0 rounded-full",
																		topicStatus.dotClass,
																	)}
																/>
																<span>{topicStatus.label}</span>
															</span>

															<div className="col-span-2 flex justify-end py-2">
																{canLaunch ? (
																	<button
																		type="button"
																		disabled={isBusy}
																		onClick={() => onLaunchTopic(topic)}
																		className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline disabled:pointer-events-none disabled:opacity-60"
																	>
																		{isLaunchingThis ? (
																			<>
																				<Loader2Icon
																					className="size-3.5 animate-spin"
																					aria-hidden="true"
																				/>
																				<span>Opening…</span>
																			</>
																		) : (
																			<>
																				<span>{actionLabel}</span>
																				<span className="sr-only">
																					{" "}
																					{topic.name}
																				</span>
																				<ArrowRightIcon
																					className="size-3.5"
																					aria-hidden="true"
																				/>
																			</>
																		)}
																	</button>
																) : (
																	<AppLink
																		href={LEARNER_ROUTES.subscription}
																		className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
																	>
																		<LockIcon
																			className="size-3.5"
																			aria-hidden="true"
																		/>
																		<span>3-Month Pass</span>
																		<span className="sr-only">
																			{" "}
																			to {actionLabel.toLowerCase()}{" "}
																			{topic.name}
																		</span>
																	</AppLink>
																)}
															</div>
														</div>

														{/* Mobile (< md) tree row */}
														<div className="relative flex items-center justify-between gap-3 py-2.5 pl-6 md:hidden">
															<span
																aria-hidden="true"
																className={cn(
																	"pointer-events-none absolute top-0 left-1.5 w-px bg-border",
																	isLast ? "h-1/2" : "bottom-0",
																)}
															/>
															<span
																aria-hidden="true"
																className="pointer-events-none absolute top-1/2 left-1.5 h-px w-3 bg-border"
															/>

															<div className="min-w-0 flex-1">
																<p className="text-sm font-semibold text-foreground">
																	{topic.name}
																</p>
																<p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
																	<span
																		aria-hidden="true"
																		className={cn(
																			"size-1.5 shrink-0 rounded-full",
																			topicStatus.dotClass,
																		)}
																	/>
																	<span>{topicStatus.label}</span>
																</p>
															</div>

															{canLaunch ? (
																<button
																	type="button"
																	disabled={isBusy}
																	onClick={() => onLaunchTopic(topic)}
																	className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline disabled:pointer-events-none disabled:opacity-60"
																>
																	{isLaunchingThis ? (
																		<>
																			<Loader2Icon
																				className="size-3.5 animate-spin"
																				aria-hidden="true"
																			/>
																			<span>Opening…</span>
																		</>
																	) : (
																		<>
																			<span>{actionLabel}</span>
																			<span className="sr-only">
																				{" "}
																				{topic.name}
																			</span>
																			<ArrowRightIcon
																				className="size-3.5"
																				aria-hidden="true"
																			/>
																		</>
																	)}
																</button>
															) : (
																<AppLink
																	href={LEARNER_ROUTES.subscription}
																	className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
																>
																	<LockIcon
																		className="size-3.5"
																		aria-hidden="true"
																	/>
																	<span>Unlock</span>
																</AppLink>
															)}
														</div>
													</li>
												);
											})}
										</ul>
									)}
								</div>
							</AccordionPrimitive.Content>
						</AccordionPrimitive.Item>
					);
				})}
			</AccordionPrimitive.Root>
		</div>
	);
}

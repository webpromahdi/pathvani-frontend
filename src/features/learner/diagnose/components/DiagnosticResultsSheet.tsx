"use client";

import {
	ArrowUpRightIcon,
	CheckIcon,
	ChevronDownIcon,
	RefreshCwIcon,
} from "lucide-react";
import { useEffect } from "react";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import ResultStatusBadge from "@/features/learner/diagnose/components/ResultStatusBadge";
import {
	type DiagnosticSheetPanel,
	getSkillMapBadge,
} from "@/features/learner/diagnose/lib/results-presentation";
import type {
	UnifiedDiagnosticResultsViewModel,
	UnifiedQuestionFeedbackItem,
	UnifiedSkillCoverageRow,
} from "@/features/learner/diagnose/lib/unified-results";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

interface DiagnosticResultsSheetProps {
	activePanel: DiagnosticSheetPanel | null;
	onOpenChange: (open: boolean) => void;
	onSwitchPanel: (panel: DiagnosticSheetPanel) => void;
	viewModel: UnifiedDiagnosticResultsViewModel;
	expandedQuestions: string[];
	onExpandedQuestionsChange: (values: string[]) => void;
	focusedQuestionNumber: number | null;
	skillMapPartialError: boolean;
	onRetrySkillMap: () => void;
}

const SHEET_TITLES: Record<DiagnosticSheetPanel, string> = {
	map: "Initial skill map",
	qs: "Question feedback",
	cv: "How your CV fits in",
	how: "How this was assessed",
};

function SkillMapSheetRow({ row }: { row: UnifiedSkillCoverageRow }) {
	const badge = getSkillMapBadge(row);
	const topics = row.hierarchy?.topics ?? [];

	if (topics.length === 0) {
		return (
			<div className="flex items-center justify-between gap-3 py-3">
				<span className="text-sm font-bold text-foreground">{row.title}</span>
				<ResultStatusBadge label={badge.label} tone={badge.tone} />
			</div>
		);
	}

	return (
		<Collapsible className="py-3">
			<div className="flex items-center justify-between gap-3">
				<CollapsibleTrigger className="group inline-flex min-w-0 items-center gap-1.5 text-left text-sm font-bold text-foreground transition-colors hover:text-primary">
					<ChevronDownIcon
						className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180"
						aria-hidden="true"
					/>
					<span className="truncate group-hover:underline group-hover:underline-offset-4">
						{row.title}
					</span>
				</CollapsibleTrigger>
				<ResultStatusBadge label={badge.label} tone={badge.tone} />
			</div>

			<CollapsibleContent className="mt-2.5 pl-5">
				<ul className="space-y-1.5 border-l border-border pl-3">
					{topics.map((topic) => (
						<li
							key={topic.topicNodeId}
							className="text-xs text-muted-foreground"
						>
							<span className="font-medium text-foreground">{topic.name}</span>
							{topic.concepts.length > 0 ? (
								<span>
									{" "}
									— {topic.concepts.map((concept) => concept.name).join(", ")}
								</span>
							) : null}
						</li>
					))}
				</ul>
			</CollapsibleContent>
		</Collapsible>
	);
}

function QuestionFeedbackAccordionBody({
	item,
	isAnsweredWithoutRating,
}: {
	item: UnifiedQuestionFeedbackItem;
	isAnsweredWithoutRating: boolean;
}) {
	if (item.status === "unassessed") {
		return (
			<div className="space-y-2.5 text-sm/relaxed text-muted-foreground">
				{item.prompt ? (
					<p className="text-xs/relaxed text-muted-foreground">{item.prompt}</p>
				) : null}
				{isAnsweredWithoutRating && item.submittedAnswer ? (
					<div className="border border-border bg-background px-3 py-2.5">
						<p className="text-[11px] font-semibold text-muted-foreground uppercase">
							Your submitted answer
						</p>
						<p className="mt-1 whitespace-pre-wrap text-xs/relaxed text-foreground">
							{item.submittedAnswer}
						</p>
					</div>
				) : null}
				<p>
					{isAnsweredWithoutRating
						? "You submitted an answer, but this report has no evaluation for it. No skill level can be inferred."
						: "You skipped this question. It did not count against you."}
				</p>
			</div>
		);
	}

	return (
		<div className="space-y-3 text-sm/relaxed">
			{item.prompt ? (
				<p className="text-xs/relaxed text-muted-foreground">{item.prompt}</p>
			) : null}

			{item.submittedAnswer ? (
				<div className="border border-border bg-background px-3 py-2.5">
					<p className="text-[11px] font-semibold text-muted-foreground uppercase">
						Your submitted answer
					</p>
					<p className="mt-1 whitespace-pre-wrap text-xs/relaxed text-foreground">
						{item.submittedAnswer}
					</p>
				</div>
			) : null}

			{item.strengthNote ? (
				<p className="text-muted-foreground">{item.strengthNote}</p>
			) : null}

			{item.correctlyExplained.length > 0 ? (
				<div>
					<p className="text-xs font-semibold text-foreground">
						Explained correctly
					</p>
					<ul className="mt-1 space-y-1">
						{item.correctlyExplained.map((point) => (
							<li
								key={point}
								className="flex items-start gap-1.5 text-xs/relaxed text-muted-foreground"
							>
								<CheckIcon
									className="mt-0.5 size-3.5 shrink-0 text-success"
									aria-hidden="true"
								/>
								<span>{point}</span>
							</li>
						))}
					</ul>
				</div>
			) : null}

			{item.improvementNote ? (
				<p className="text-muted-foreground">{item.improvementNote}</p>
			) : null}

			{item.missingOrIncorrect.length > 0 ? (
				<div>
					<p className="text-xs font-semibold text-foreground">
						Missing or needs revision
					</p>
					<ul className="mt-1 list-disc space-y-1 pl-4 text-xs/relaxed text-muted-foreground">
						{item.missingOrIncorrect.map((point) => (
							<li key={point}>{point}</li>
						))}
					</ul>
				</div>
			) : null}

			{item.communicationNote ? (
				<p className="border-t border-border pt-2 text-xs/relaxed text-muted-foreground">
					<strong className="font-semibold text-foreground">
						Communication:
					</strong>{" "}
					{item.communicationNote}
				</p>
			) : null}
		</div>
	);
}

export default function DiagnosticResultsSheet({
	activePanel,
	onOpenChange,
	onSwitchPanel,
	viewModel,
	expandedQuestions,
	onExpandedQuestionsChange,
	focusedQuestionNumber,
	skillMapPartialError,
	onRetrySkillMap,
}: DiagnosticResultsSheetProps) {
	const unratedSet = new Set(
		viewModel.incompleteReport.missingEvaluationQuestionNumbers,
	);

	useEffect(() => {
		if (
			activePanel !== "qs" ||
			focusedQuestionNumber === null ||
			typeof window === "undefined"
		) {
			return;
		}
		const frame = window.requestAnimationFrame(() => {
			const el = document.getElementById(
				`sheet-question-${focusedQuestionNumber}`,
			);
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
	}, [activePanel, focusedQuestionNumber]);

	const coveredAreasCount = viewModel.skillCoverage.rows.filter(
		(row) => row.totalQuestions > 0,
	).length;
	const { assessmentDetails, overview, areasToImprove, cvComparison } =
		viewModel;
	const expiryLabel = assessmentDetails.cvStatus.expiresAt
		? formatIsoTimestampInDhaka(assessmentDetails.cvStatus.expiresAt)
		: null;

	const descriptionText =
		activePanel === "map"
			? `${viewModel.skillCoverage.totalAreasCount} skills in this track. The test covered ${coveredAreasCount} of them.`
			: activePanel === "qs"
				? `${overview.answeredCount} answered · ${overview.skippedCount} skipped`
				: activePanel === "cv"
					? "How your uploaded CV relates to this Skill Test."
					: activePanel === "how"
						? "Criteria, evaluation method, and current scope."
						: "";

	return (
		<Sheet open={activePanel !== null} onOpenChange={onOpenChange}>
			<SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[510px]">
				{activePanel ? (
					<>
						<SheetHeader className="border-b border-border px-5 py-5 pr-12 sm:px-7">
							<SheetTitle className="text-[19px] font-bold tracking-[-0.03em]">
								{SHEET_TITLES[activePanel]}
							</SheetTitle>
							<SheetDescription className="text-sm text-muted-foreground">
								{descriptionText}
							</SheetDescription>
						</SheetHeader>

						<div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
							{activePanel === "map" ? (
								<div>
									{skillMapPartialError ? (
										<div className="mb-4 flex items-center justify-between gap-3 border border-border bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
											<span>
												Showing report snapshot — full skill map could not be
												refreshed.
											</span>
											<Button
												type="button"
												variant="outline"
												size="xs"
												onClick={onRetrySkillMap}
											>
												<RefreshCwIcon
													data-icon="inline-start"
													aria-hidden="true"
												/>
												Retry
											</Button>
										</div>
									) : null}

									<div className="divide-y divide-border">
										{viewModel.skillCoverage.rows.map((row) => (
											<SkillMapSheetRow
												key={`${row.areaId}-${row.skillId}`}
												row={row}
											/>
										))}
									</div>

									<p className="mt-4 text-xs/relaxed text-muted-foreground">
										Skipped, unrated and untested skills have no score.
									</p>
								</div>
							) : null}

							{activePanel === "qs" ? (
								<div>
									{viewModel.questionFeedback.items.length > 0 ? (
										<Accordion
											type="multiple"
											value={expandedQuestions}
											onValueChange={onExpandedQuestionsChange}
											className="divide-y divide-border border-b border-border"
										>
											{viewModel.questionFeedback.items.map((item) => {
												const value = `question-${item.questionNumber}`;
												const isUnrated = unratedSet.has(item.questionNumber);
												return (
													<AccordionItem
														key={item.questionId}
														id={`sheet-${value}`}
														value={value}
														className="border-border data-[state=open]:bg-surface"
													>
														<AccordionTrigger className="px-2 py-4 text-sm font-bold text-foreground hover:text-primary hover:no-underline">
															<span className="flex min-w-0 flex-wrap items-center gap-2 pr-2">
																<span>
																	Q{item.questionNumber} · {item.topic}
																</span>
																{item.status === "unassessed" ? (
																	<ResultStatusBadge
																		label={isUnrated ? "No result" : "Skipped"}
																		tone="neutral"
																	/>
																) : null}
															</span>
														</AccordionTrigger>
														<AccordionContent className="px-2 pb-4">
															<QuestionFeedbackAccordionBody
																item={item}
																isAnsweredWithoutRating={isUnrated}
															/>
														</AccordionContent>
													</AccordionItem>
												);
											})}
										</Accordion>
									) : (
										<p className="text-sm text-muted-foreground">
											No per-question feedback is available for this attempt.
										</p>
									)}

									{areasToImprove.communication ? (
										<div className="mt-6">
											<h3 className="text-[15px] font-bold tracking-tight text-foreground">
												Written communication
											</h3>
											<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
												{areasToImprove.communication.detail}
											</p>
										</div>
									) : null}
								</div>
							) : null}

							{activePanel === "cv" ? (
								<div className="space-y-5">
									<div>
										<h3 className="text-[15px] font-bold tracking-tight text-foreground">
											Your background
										</h3>
										<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
											During setup, your CV provides context about skills you
											have listed. A skill listed on your CV never earns points
											or overrides your Skill Test answers.
										</p>
									</div>

									<div>
										<h3 className="text-[15px] font-bold tracking-tight text-foreground">
											This assessment
										</h3>
										<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
											{cvComparison.note}
										</p>
										{assessmentDetails.cvStatus.fileName ? (
											<p className="mt-2 text-xs text-muted-foreground">
												Current file:{" "}
												<strong className="font-semibold text-foreground">
													{assessmentDetails.cvStatus.fileName}
												</strong>
												{assessmentDetails.cvStatus.isExpired
													? " · Expired"
													: expiryLabel
														? ` · Temporarily retained until ${expiryLabel}`
														: ""}
											</p>
										) : null}
									</div>

									<div>
										<h3 className="text-[15px] font-bold tracking-tight text-foreground">
											CV feedback & privacy
										</h3>
										<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
											Uploaded diagnostic CVs expire automatically and raw CV
											text is never stored permanently in the database. Full CV
											critique and tailoring belong to CV Studio.
										</p>
									</div>
								</div>
							) : null}

							{activePanel === "how" ? (
								<div className="space-y-5">
									<div>
										<h3 className="text-[15px] font-bold tracking-tight text-foreground">
											Test answers
										</h3>
										<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
											Submitted answers are evaluated against the requirements
											for {assessmentDetails.careerTrackTitle}
											{assessmentDetails.packVersion
												? ` (pack v${assessmentDetails.packVersion})`
												: ""}
											. Skipped questions do not lower your results.
										</p>
									</div>

									<div>
										<h3 className="text-[15px] font-bold tracking-tight text-foreground">
											Evaluation method
										</h3>
										<p className="mt-1.5 text-sm font-semibold text-foreground">
											{assessmentDetails.evaluationMethodLabel}
										</p>
										<p className="mt-1 text-sm/relaxed text-muted-foreground">
											{assessmentDetails.evaluationMethodDescription}
										</p>
									</div>

									<div>
										<h3 className="text-[15px] font-bold tracking-tight text-foreground">
											Scope
										</h3>
										<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
											{assessmentDetails.disclaimer}
										</p>
									</div>

									<button
										type="button"
										onClick={() => onSwitchPanel("cv")}
										className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition-colors hover:underline hover:underline-offset-4"
									>
										<span>How was my CV used?</span>
										<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
									</button>
								</div>
							) : null}
						</div>
					</>
				) : null}
			</SheetContent>
		</Sheet>
	);
}

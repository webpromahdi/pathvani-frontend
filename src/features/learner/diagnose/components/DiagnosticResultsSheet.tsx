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
	getCvComparisonTestBadge,
	getSkillMapLevelIndicator,
	sortSkillCoverageForPreview,
} from "@/features/learner/diagnose/lib/results-presentation";
import type {
	UnifiedDiagnosticResultsViewModel,
	UnifiedQuestionFeedbackItem,
	UnifiedSkillCoverageRow,
} from "@/features/learner/diagnose/lib/unified-results";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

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
	map: "Initial Skill Map",
	qs: "Question feedback",
	cv: "Extracted CV details",
	how: "How your results were assessed",
};

function SkillMapSheetRow({ row }: { row: UnifiedSkillCoverageRow }) {
	const indicator = getSkillMapLevelIndicator(row);
	const topics = row.hierarchy?.topics ?? [];

	const levelNode = (
		<span className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-foreground">
			<span
				aria-hidden="true"
				className={cn("size-2 shrink-0 rounded-full", indicator.dotClassName)}
			/>
			<span>{indicator.label}</span>
		</span>
	);

	if (topics.length === 0) {
		return (
			<div className="flex items-center justify-between gap-3 py-3">
				<span className="text-sm font-bold text-foreground">{row.title}</span>
				{levelNode}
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
				{levelNode}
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

function CvDetailsSectionList({
	title,
	items,
}: {
	title: string;
	items: readonly string[];
}) {
	if (items.length === 0) return null;

	return (
		<div>
			<h3 className="text-sm font-bold tracking-tight text-foreground">
				{title}
			</h3>
			<ul className="mt-2 space-y-1.5 border-l border-border pl-3 text-xs/relaxed text-muted-foreground">
				{items.map((item) => (
					<li key={item}>{item}</li>
				))}
			</ul>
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

	const sortedSkillRows = sortSkillCoverageForPreview(
		viewModel.skillCoverage.rows,
	);
	const coveredAreasCount = viewModel.skillCoverage.rows.filter(
		(row) => row.totalQuestions > 0,
	).length;
	const { assessmentDetails, overview, areasToImprove, cvComparison } =
		viewModel;
	const extractedDetails = cvComparison.extractedDetails;
	const expiryLabel = assessmentDetails.cvStatus.expiresAt
		? formatIsoTimestampInDhaka(assessmentDetails.cvStatus.expiresAt)
		: null;

	const descriptionText =
		activePanel === "map"
			? `${viewModel.skillCoverage.totalAreasCount} skills in this track (${viewModel.skillCoverage.assessedAreasCount} assessed · ${coveredAreasCount} covered by test).`
			: activePanel === "qs"
				? `${overview.answeredCount} answered · ${overview.skippedCount} skipped`
				: activePanel === "cv"
					? "Information parsed from your uploaded CV compared with your Skill Test."
					: activePanel === "how"
						? "Criteria, evaluation method, and initial estimate scope."
						: "";

	return (
		<Sheet open={activePanel !== null} onOpenChange={onOpenChange}>
			<SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[520px]">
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
										{sortedSkillRows.map((row) => (
											<SkillMapSheetRow
												key={`${row.areaId}-${row.skillId}`}
												row={row}
											/>
										))}
									</div>

									<p className="mt-4 text-xs/relaxed text-muted-foreground">
										{viewModel.skillCoverage.disclaimer} Skipped and untested
										skills remain marked as Not assessed and never lower your
										results.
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
								<div className="space-y-6">
									{assessmentDetails.cvStatus.fileName ? (
										<div className="border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
											<p className="font-semibold text-foreground">
												{assessmentDetails.cvStatus.fileName}
											</p>
											<p className="mt-1">
												{assessmentDetails.cvStatus.isExpired
													? "Temporary file expired"
													: expiryLabel
														? `Temporarily retained until ${expiryLabel}`
														: "Attached to this enrollment"}
											</p>
										</div>
									) : null}

									{cvComparison.items.length > 0 ? (
										<div>
											<h3 className="text-[15px] font-bold tracking-tight text-foreground">
												Skills extracted from your CV
											</h3>
											<p className="mt-1 text-xs/relaxed text-muted-foreground">
												Skills listed on your CV are separated from your Skill
												Test proficiency. Only your test answers determine skill
												levels.
											</p>

											<div className="mt-3 divide-y divide-border border-y border-border">
												<div className="flex items-center justify-between gap-2 py-2 text-[11px] font-medium text-muted-foreground uppercase">
													<span>Listed on CV</span>
													<span>Skill Test result</span>
												</div>
												{cvComparison.items.map((item) => {
													const badge = getCvComparisonTestBadge(
														item.testResult,
													);
													return (
														<div
															key={`${item.skill}-${item.matchedAreaId ?? "unmatched"}`}
															className="flex items-center justify-between gap-3 py-2.5"
														>
															<div className="min-w-0">
																<p className="text-sm font-semibold text-foreground">
																	{item.skill}
																</p>
																{item.matchedAreaTitle ? (
																	<p className="text-[11px] text-muted-foreground">
																		Mapped area: {item.matchedAreaTitle}
																	</p>
																) : null}
															</div>
															<ResultStatusBadge
																label={badge.label}
																tone={badge.tone}
															/>
														</div>
													);
												})}
											</div>
										</div>
									) : (
										<div>
											<h3 className="text-[15px] font-bold tracking-tight text-foreground">
												CV extraction status
											</h3>
											<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
												{cvComparison.note}
											</p>
										</div>
									)}

									{extractedDetails ? (
										<>
											<CvDetailsSectionList
												title="Education"
												items={extractedDetails.education}
											/>
											<CvDetailsSectionList
												title="Experience"
												items={extractedDetails.experience}
											/>
											<CvDetailsSectionList
												title="Projects"
												items={extractedDetails.projects}
											/>
											<CvDetailsSectionList
												title="Certifications"
												items={extractedDetails.certifications}
											/>
										</>
									) : null}

									<div className="border-t border-border pt-4">
										<h3 className="text-sm font-bold tracking-tight text-foreground">
											CV privacy &amp; assessment separation
										</h3>
										<p className="mt-1.5 text-xs/relaxed text-muted-foreground">
											A skill written on your CV never earns points or overrides
											your Skill Test answers. Uploaded diagnostic CVs expire
											automatically and raw CV text is never stored permanently
											in the database.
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
											. Skipped questions remain unassessed and never lower your
											results.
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
											Initial estimate scope
										</h3>
										<p className="mt-1.5 text-sm/relaxed text-muted-foreground">
											{assessmentDetails.disclaimer}
										</p>
									</div>

									<div className="flex flex-wrap gap-4 border-t border-border pt-4">
										<button
											type="button"
											onClick={() => onSwitchPanel("cv")}
											className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary transition-colors hover:underline hover:underline-offset-4"
										>
											<span>View extracted CV details</span>
											<ArrowUpRightIcon
												className="size-3.5"
												aria-hidden="true"
											/>
										</button>

										<button
											type="button"
											onClick={() => onSwitchPanel("qs")}
											className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary transition-colors hover:underline hover:underline-offset-4"
										>
											<span>Inspect question feedback</span>
											<ArrowUpRightIcon
												className="size-3.5"
												aria-hidden="true"
											/>
										</button>
									</div>
								</div>
							) : null}
						</div>
					</>
				) : null}
			</SheetContent>
		</Sheet>
	);
}

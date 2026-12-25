import type { DiagnosticCvComparisonTestResult } from "@/api/contracts/learner/diagnostic";
import type {
	UnifiedDiagnosticResultsViewModel,
	UnifiedSkillCoverageRow,
} from "@/features/learner/diagnose/lib/unified-results";

export type ResultBadgeTone = "good" | "warn" | "neutral";

export type DiagnosticSheetPanel = "map" | "qs" | "cv" | "how";

export interface SkillMapLevelIndicator {
	label: string;
	dotClassName: string;
	tone: ResultBadgeTone;
}

export interface SkillGapReportItem {
	id: string;
	title: string;
	detail: string;
	questionNumbers: number[];
}

export interface CvCardSummary {
	statusLabel: string;
	statusTone: ResultBadgeTone;
	skills: string[];
	skillsCount: number;
	distinctionNote: string;
	hasExtractedDetails: boolean;
}

export function getSkillMapBadge(row: UnifiedSkillCoverageRow): {
	label: string;
	tone: ResultBadgeTone;
} {
	switch (row.proficiency) {
		case "proficient":
		case "mastered":
			return { label: "Proficient", tone: "good" };
		case "needs_improvement":
			return { label: "Needs improvement", tone: "warn" };
		case "developing":
			return { label: "Developing", tone: "warn" };
		case "not_assessed":
			if (row.answeredQuestions > 0) {
				return { label: "No result", tone: "neutral" };
			}
			if (row.unassessedQuestionNumbers.length > 0) {
				return { label: "Skipped", tone: "neutral" };
			}
			return { label: "Not covered", tone: "neutral" };
	}
}

export function getSkillMapLevelIndicator(
	row: UnifiedSkillCoverageRow,
): SkillMapLevelIndicator {
	switch (row.proficiency) {
		case "proficient":
		case "mastered":
			return {
				label: "Proficient",
				dotClassName: "bg-success",
				tone: "good",
			};
		case "developing":
			return {
				label: "Developing",
				dotClassName: "bg-chart-2",
				tone: "warn",
			};
		case "needs_improvement":
			return {
				label: "Needs improvement",
				dotClassName: "bg-warning",
				tone: "warn",
			};
		case "not_assessed":
			if (row.answeredQuestions > 0) {
				return {
					label: "No result",
					dotClassName: "bg-muted-foreground/45",
					tone: "neutral",
				};
			}
			return {
				label: "Not assessed",
				dotClassName: "bg-muted-foreground/45",
				tone: "neutral",
			};
	}
}

/**
 * Places assessed skills first so the preview table immediately highlights
 * evaluated skills before unassessed track skills, while preserving stable order.
 */
export function sortSkillCoverageForPreview(
	rows: readonly UnifiedSkillCoverageRow[],
): UnifiedSkillCoverageRow[] {
	const assessed: UnifiedSkillCoverageRow[] = [];
	const unassessed: UnifiedSkillCoverageRow[] = [];

	for (const row of rows) {
		if (row.proficiency !== "not_assessed") {
			assessed.push(row);
		} else {
			unassessed.push(row);
		}
	}

	return [...assessed, ...unassessed];
}

export function getCvComparisonTestBadge(
	testResult: DiagnosticCvComparisonTestResult,
): {
	label: string;
	tone: ResultBadgeTone;
} {
	switch (testResult) {
		case "proficient":
			return { label: "Proficient", tone: "good" };
		case "developing":
			return { label: "Developing", tone: "warn" };
		case "needs_improvement":
			return { label: "Needs improvement", tone: "warn" };
		case "skipped":
			return { label: "Skipped", tone: "neutral" };
		case "no_result":
			return { label: "No result", tone: "neutral" };
		case "not_tested":
			return { label: "Not tested", tone: "neutral" };
	}
}

export function buildOverviewSubtitle(
	viewModel: UnifiedDiagnosticResultsViewModel,
): string {
	const { overview, incompleteReport } = viewModel;
	const unratedCount = incompleteReport.missingEvaluationQuestionNumbers.length;

	if (overview.answeredCount === 0) {
		return "No questions were answered yet. Skipped questions don't count against you.";
	}

	if (unratedCount > 0) {
		const ratedCount = Math.max(0, overview.answeredCount - unratedCount);
		const ratedPhrase =
			ratedCount === 1 ? "one rated answer" : `${ratedCount} rated answers`;
		return `These results are based on ${ratedPhrase} (${unratedCount} more awaiting evaluation). Skipped questions don't count against you.`;
	}

	const answerPhrase =
		overview.answeredCount === 1
			? "one answer"
			: overview.skippedCount === 0 && overview.totalQuestions > 0
				? `all ${overview.answeredCount} answers`
				: `${overview.answeredCount} answers`;

	if (overview.skippedCount > 0) {
		return `These results are based on ${answerPhrase}. Skipped questions don't count against you.`;
	}

	return `These results are based on ${answerPhrase}.`;
}

export function buildSkillGapItems(
	viewModel: UnifiedDiagnosticResultsViewModel,
): SkillGapReportItem[] {
	const items: SkillGapReportItem[] = [];
	const seenTitles = new Set<string>();

	const pushItem = (item: SkillGapReportItem) => {
		const key = item.title.trim().toLowerCase();
		if (!key || seenTitles.has(key)) return;
		seenTitles.add(key);
		items.push(item);
	};

	// Prefer backend-synthesized, concept-level skillGapItems whenever present
	if (viewModel.areasToImprove.hasAuthoritativeSkillGapItems) {
		for (const gap of viewModel.areasToImprove.skillGapItems) {
			pushItem({
				id: gap.id,
				title: gap.title,
				detail: gap.detail,
				questionNumbers: gap.questionNumbers,
			});
		}
		return items;
	}

	for (const priority of viewModel.areasToImprove.items) {
		pushItem({
			id: `gap-${priority.id}`,
			title: priority.title,
			detail: priority.whatToImprove,
			questionNumbers: priority.questionNumbers,
		});
	}

	for (const obs of viewModel.areasToImprove.additionalObservations) {
		pushItem({
			id: `gap-obs-${obs.kind}-${obs.headline}`,
			title: obs.headline,
			detail: obs.detail,
			questionNumbers: obs.questionNumbers,
		});
	}

	// If no priorities/additional observations were populated, check assessed question feedback directly
	if (items.length === 0) {
		for (const fb of viewModel.questionFeedback.items) {
			if (fb.status !== "assessed") continue;
			const detail =
				fb.improvementNote?.trim() ||
				(fb.missingOrIncorrect.length > 0
					? `Your answer did not yet cover ${fb.missingOrIncorrect.join(", ")}.`
					: "");
			if (!detail) continue;
			pushItem({
				id: `gap-q-${fb.questionNumber}`,
				title: fb.areaTitle || fb.topic,
				detail,
				questionNumbers: [fb.questionNumber],
			});
		}
	}

	return items;
}

export function buildCvCardSummary(
	viewModel: UnifiedDiagnosticResultsViewModel,
): CvCardSummary {
	const { cvComparison, assessmentDetails } = viewModel;
	const { cvStatus } = assessmentDetails;

	const skillSet = new Set<string>();
	for (const item of cvComparison.items) {
		if (item.skill.trim()) skillSet.add(item.skill.trim());
	}
	for (const skill of cvComparison.extractedDetails?.skills ?? []) {
		if (skill.trim()) skillSet.add(skill.trim());
	}
	const skills = Array.from(skillSet);

	const extractedDetails = cvComparison.extractedDetails;
	const hasExtractedDetails =
		skills.length > 0 ||
		Boolean(extractedDetails?.education.length) ||
		Boolean(extractedDetails?.experience.length) ||
		Boolean(extractedDetails?.projects.length) ||
		Boolean(extractedDetails?.certifications.length);

	const isProcessed =
		cvComparison.cvTextExtracted === true ||
		cvStatus.extractionStatus === "extracted" ||
		cvComparison.status === "compared" ||
		cvComparison.status === "no_cv_skills_detected";

	let statusLabel = "CV attached";
	let statusTone: ResultBadgeTone = "neutral";

	if (cvStatus.isExpired && !isProcessed) {
		statusLabel = "CV expired";
		statusTone = "warn";
	} else if (
		cvComparison.status === "cv_text_unavailable" ||
		cvStatus.extractionStatus === "unavailable"
	) {
		statusLabel = "CV text unavailable";
		statusTone = "warn";
	} else if (isProcessed) {
		statusLabel = "CV successfully processed";
		statusTone = "good";
	} else if (!cvStatus.hasCurrentCv) {
		statusLabel = "No CV uploaded";
		statusTone = "neutral";
	}

	const assessedCvItems = cvComparison.items.filter(
		(item) =>
			item.testResult === "proficient" ||
			item.testResult === "developing" ||
			item.testResult === "needs_improvement",
	);

	let distinctionNote: string;
	if (!isProcessed) {
		distinctionNote = cvComparison.note;
	} else if (skills.length === 0) {
		distinctionNote =
			"Your CV was processed, but no specific technical skills were detected. Only your Skill Test answers determine skill levels.";
	} else if (assessedCvItems.length === 0) {
		distinctionNote =
			"These skills were listed on your CV and weren't assessed in this test.";
	} else if (assessedCvItems.length === cvComparison.items.length) {
		distinctionNote =
			"These skills were listed on your CV and compared with your test answers. Only your test answers determine skill levels.";
	} else {
		distinctionNote = `${assessedCvItems.length} of these CV skills were covered in your test answers; the rest weren't assessed. Only your test answers determine skill levels.`;
	}

	return {
		statusLabel,
		statusTone,
		skills,
		skillsCount: skills.length,
		distinctionNote,
		hasExtractedDetails,
	};
}

export function buildOverviewHeadline(
	viewModel: UnifiedDiagnosticResultsViewModel,
): {
	primaryLine: string;
	skippedLine: string | null;
} {
	const {
		overview,
		strengths,
		areasToImprove,
		questionFeedback,
		incompleteReport,
	} = viewModel;
	const unratedQuestionNumbers =
		incompleteReport.missingEvaluationQuestionNumbers;
	const skippedLine =
		overview.skippedCount > 0
			? `You skipped ${overview.skippedCount} ${overview.skippedCount === 1 ? "question" : "questions"}.`
			: null;

	if (overview.answeredCount === 0) {
		return {
			primaryLine: "No questions were answered yet.",
			skippedLine,
		};
	}

	if (unratedQuestionNumbers.length > 0 && areasToImprove.items.length === 0) {
		const assessedQuestionsCount = questionFeedback.items.filter(
			(item) => item.status === "assessed",
		).length;
		const unratedCount = unratedQuestionNumbers.length;
		return {
			primaryLine: `${assessedQuestionsCount} ${assessedQuestionsCount === 1 ? "answer has" : "answers have"} results. ${unratedCount} more ${unratedCount === 1 ? "has" : "have"} no rating.`,
			skippedLine,
		};
	}

	const strengthCount = strengths.items.length;
	const improveCount = areasToImprove.items.length;

	if (strengthCount > 0 && improveCount > 0) {
		return {
			primaryLine: `${strengthCount} ${strengthCount === 1 ? "strength" : "strengths"} and ${improveCount} ${improveCount === 1 ? "area" : "areas"} to improve.`,
			skippedLine,
		};
	}

	if (
		areasToImprove.emptyReason === "no_priority_gaps" &&
		overview.assessedAreasCount > 0
	) {
		return {
			primaryLine: `All ${overview.assessedAreasCount} assessed ${overview.assessedAreasCount === 1 ? "skill is" : "skills are"} proficient.`,
			skippedLine,
		};
	}

	if (improveCount > 0) {
		return {
			primaryLine: `${improveCount} ${improveCount === 1 ? "area" : "areas"} to improve identified.`,
			skippedLine,
		};
	}

	if (strengthCount > 0) {
		return {
			primaryLine: `${strengthCount} ${strengthCount === 1 ? "strength" : "strengths"} identified from your answers.`,
			skippedLine,
		};
	}

	return {
		primaryLine: overview.summary,
		skippedLine,
	};
}

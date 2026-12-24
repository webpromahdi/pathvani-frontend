import type { DiagnosticCvComparisonTestResult } from "@/api/contracts/learner/diagnostic";
import type {
	UnifiedDiagnosticResultsViewModel,
	UnifiedSkillCoverageRow,
} from "@/features/learner/diagnose/lib/unified-results";

export type ResultBadgeTone = "good" | "warn" | "neutral";

export type DiagnosticSheetPanel = "map" | "qs" | "cv" | "how";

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

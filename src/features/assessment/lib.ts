import type {
	AssessmentQuestion,
	AssessmentResponse,
	QuestionFormat,
	ResponseMap,
} from "@/api/contracts/assessment";

export const questionFormatLabels: Record<QuestionFormat, string> = {
	multiple_choice: "Multiple choice",
	short_explanation: "Short answer",
	conceptual_comparison: "Short answer",
	technical_reasoning: "Short answer",
	code_analysis: "Code analysis",
	role_scenario: "Practical scenario",
};

export function isAnswered(response: AssessmentResponse | undefined) {
	if (!response) return false;
	return response.type === "single_choice"
		? Boolean(response.optionId)
		: response.text.trim().length > 0;
}

export function countAnswered(
	questions: AssessmentQuestion[],
	responses: ResponseMap,
) {
	return questions.filter((question) => isAnswered(responses[question.id]))
		.length;
}

export function getUnansweredQuestionNumbers(
	questions: AssessmentQuestion[],
	responses: ResponseMap,
): number[] {
	const numbers: number[] = [];
	questions.forEach((question, index) => {
		if (!isAnswered(responses[question.id])) numbers.push(index + 1);
	});
	return numbers;
}

export function getFlaggedQuestionNumbers(
	questions: AssessmentQuestion[],
	flaggedQuestionIds: readonly string[],
): number[] {
	const flaggedSet = new Set(flaggedQuestionIds);
	const numbers: number[] = [];
	questions.forEach((question, index) => {
		if (flaggedSet.has(question.id)) numbers.push(index + 1);
	});
	return numbers;
}

export const countWords = (text: string) =>
	text.trim().split(/\s+/).filter(Boolean).length;

export function resolveAnalysisStepIndex(
	analysisStage?: string | null,
	analysisStatus?: string | null,
): number {
	if (analysisStatus === "completed" || analysisStage === "completed") {
		return 3;
	}
	if (analysisStage === "building_skill_map") {
		return 2;
	}
	if (analysisStage === "evaluating_responses") {
		return 1;
	}
	return 0;
}

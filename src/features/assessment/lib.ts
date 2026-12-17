import type {
	AssessmentQuestion,
	AssessmentResponse,
	QuestionFormat,
	ResponseMap,
} from "@/api/contracts/assessment";

export const questionFormatLabels: Record<QuestionFormat, string> = {
	multiple_choice: "Multiple choice",
	short_explanation: "Short explanation",
	conceptual_comparison: "Conceptual comparison",
	technical_reasoning: "Technical reasoning",
	code_analysis: "Code analysis",
	role_scenario: "Role scenario",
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

export const countWords = (text: string) =>
	text.trim().split(/\s+/).filter(Boolean).length;

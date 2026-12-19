/*
 * Reusable assessment question contracts. Shared by the Diagnose assessment and,
 * in later phases, Quest Missions and Chapter Checkpoints.
 */

export type QuestionFormat =
	| "multiple_choice"
	| "short_explanation"
	| "conceptual_comparison"
	| "technical_reasoning"
	| "code_analysis"
	| "role_scenario";

export interface CodeSnippet {
	language: string;
	content: string;
}

export type ResponseSpec =
	| { type: "single_choice"; options: { id: string; label: string }[] }
	| {
			type: "text";
			placeholder?: string;
			minWords?: number;
			maxLength?: number;
	  };

export interface AssessmentQuestion {
	id: string;
	skillId: string;
	/** Matches a role-specific `CareerTrackAssessmentArea.id` for the Initial Skill Map. */
	areaId?: string;
	topic: string;
	format: QuestionFormat;
	prompt: string;
	scenario?: string;
	code?: CodeSnippet;
	response: ResponseSpec;
}

export type AssessmentResponse =
	| {
			questionId: string;
			type: "single_choice";
			optionId: string;
			updatedAt: string;
	  }
	| { questionId: string; type: "text"; text: string; updatedAt: string };

export type ResponseMap = Record<string, AssessmentResponse>;

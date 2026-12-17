import type {
	AssessmentQuestion,
	AssessmentResponse,
	QuestionFormat,
	ResponseMap,
} from "@/api/contracts/assessment";

export type DiagnosticQuestion = AssessmentQuestion;
export type DiagnosticResponse = AssessmentResponse;

export interface DiagnosticAssessment {
	id: string;
	careerTrackSlug: string;
	title: string;
	version: string;
	description: string;
	estimatedMinutes: number;
	/** Null means the assessment is untimed. */
	timeLimitMinutes: number | null;
	skillCategories: { id: string; name: string; description: string }[];
	questionFormats: QuestionFormat[];
	questions: DiagnosticQuestion[];
}

export type DiagnosticAttemptStatus = "draft" | "submitted";

export interface DiagnosticAttempt {
	id: string;
	enrollmentId: string;
	assessmentId: string;
	assessmentVersion: string;
	status: DiagnosticAttemptStatus;
	responses: ResponseMap;
	currentIndex: number;
	startedAt: string;
	lastSavedAt: string;
	submittedAt: string | null;
}

export type DiagnosticStatus = "not_started" | "draft" | "submitted";

export interface DiagnosticStatusSummary {
	status: DiagnosticStatus;
	attemptId: string | null;
	answeredCount: number;
	totalQuestions: number;
	submittedAt: string | null;
}

export type ProficiencyLevel =
	| "not_assessed"
	| "needs_improvement"
	| "developing"
	| "proficient"
	| "mastered";

export interface ConceptAssessment {
	concept: string;
	topic: string;
	proficiency: ProficiencyLevel;
	note: string;
}

export interface SkillAssessment {
	skillId: string;
	skillName: string;
	/** Diagnostic estimate from 0–100. Null when the skill was not assessed. */
	estimate: number | null;
	proficiency: ProficiencyLevel;
	strengths: string[];
	improvementAreas: string[];
	concepts: ConceptAssessment[];
}

export interface PreparationRecommendation {
	id: string;
	skillId: string;
	title: string;
	whatToImprove: string;
	whyItMatters: string;
	practiceNext: string;
}

export interface SkillGapReport {
	id: string;
	attemptId: string;
	enrollmentId: string;
	careerTrackSlug: string;
	completedAt: string;
	generatedAt: string;
	status: "initial_estimate";
	/** Identifies the generator. The prototype uses deterministic sample rules, not a live AI model. */
	generator: "mock_deterministic";
	summary: string;
	skills: SkillAssessment[];
	strengths: string[];
	weakConcepts: string[];
	missingKnowledge: string[];
	communication: string[];
	priorities: PreparationRecommendation[];
}

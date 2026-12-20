import type {
	AssessmentQuestion,
	AssessmentResponse,
	QuestionFormat,
	ResponseMap,
} from "@/api/contracts/assessment";
import type {
	AssessmentAreaIcon,
	CareerTrackIcon,
} from "@/api/contracts/career-track";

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
	flaggedQuestionIds: string[];
	currentIndex: number;
	startedAt: string;
	lastSavedAt: string;
	submittedAt: string | null;
}

export type DiagnosticStatus = "not_started" | "draft" | "submitted";

export type DiagnosticAnalysisStatus =
	| "not_started"
	| "processing"
	| "completed";

export interface DiagnosticStatusSummary {
	status: DiagnosticStatus;
	analysisStatus: DiagnosticAnalysisStatus;
	attemptId: string | null;
	answeredCount: number;
	flaggedCount: number;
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

export type ReportFindingKind =
	| "strengths"
	| "needs_improvement"
	| "missing_concept"
	| "communication";

export interface SkillGapFinding {
	kind: ReportFindingKind;
	label: string;
	headline: string;
	detail: string;
	questionNumbers?: number[];
}

export interface InitialSkillMapNode {
	areaId: string;
	skillId: string;
	title: string;
	icon: AssessmentAreaIcon;
	proficiency: ProficiencyLevel;
	/** Diagnostic estimate from 0–100. Null when no questions in this area were answered. */
	estimate: number | null;
	questionNumbers: number[];
	answeredQuestionNumbers: number[];
	unassessedQuestionNumbers: number[];
}

export interface UnassessedAreaNotice {
	areaId: string;
	areaTitle: string;
	questionNumbers: number[];
}

export interface PreparationRecommendation {
	id: string;
	skillId: string;
	areaId?: string;
	title: string;
	whatToImprove: string;
	whyItMatters: string;
	practiceNext: string;
	questionNumbers?: number[];
}

export interface SkillGapReport {
	id: string;
	attemptId: string;
	enrollmentId: string;
	careerTrackSlug: string;
	careerTrackTitle: string;
	careerTrackIcon: CareerTrackIcon;
	answeredCount: number;
	totalQuestions: number;
	skippedQuestionNumbers: number[];
	completedAt: string;
	generatedAt: string;
	status: "initial_estimate";
	/** Identifies the generator. The prototype uses deterministic sample rules, not a live AI model. */
	generator: "mock_deterministic";
	summary: string;
	skills: SkillAssessment[];
	skillMapNodes: InitialSkillMapNode[];
	findings: {
		strengths: SkillGapFinding;
		needsImprovement: SkillGapFinding;
		missingConcept: SkillGapFinding;
		communication: SkillGapFinding;
	};
	unassessedAreas: UnassessedAreaNotice[];
	unassessedReportNote: string | null;
	unassessedRankingNote: string | null;
	strengths: string[];
	weakConcepts: string[];
	missingKnowledge: string[];
	communication: string[];
	priorities: PreparationRecommendation[];
}

import type {
	AssessmentQuestion,
	AssessmentResponse,
	QuestionFormat,
	ResponseMap,
	ResponseSpec,
} from "@/api/contracts/assessment";
import {
	type AssessmentAreaIcon,
	type CareerTrackAssessmentArea,
	type CareerTrackIcon,
	normalizeAssessmentAreaIcon,
	normalizeCareerTrackIcon,
} from "@/api/contracts/career-track";

export type DiagnosticQuestion = AssessmentQuestion;
export type DiagnosticResponse = AssessmentResponse;

export type FreeDiagnosticEntitlementReasonCode =
	| "ELIGIBLE"
	| "ONBOARDING_INCOMPLETE"
	| "IN_PROGRESS"
	| "PROCESSING"
	| "ANALYSIS_FAILED"
	| "ALREADY_COMPLETED"
	| "FREE_QUOTA_USED_ON_OTHER_TRACK";

export interface FreeDiagnosticEntitlement {
	totalFreeAttemptsAllowed: 1;
	freeAttemptsUsed: 0 | 1;
	remainingFreeAttempts: 0 | 1;
	eligibleForFreeDiagnostic: boolean;
	usedOnEnrollmentId: string | null;
	reasonCode: FreeDiagnosticEntitlementReasonCode;
}

export type DiagnosticLifecycleStatus =
	| "not_started"
	| "in_progress"
	| "processing"
	| "failed"
	| "completed";

export type DiagnosticDraftStage = "brief" | "challenge" | "review";

export interface DiagnosticAssessment {
	id: string;
	careerTrackId?: string;
	careerTrackSlug: string;
	title: string;
	version: string;
	packId?: string;
	packVersion?: string;
	description: string;
	estimatedMinutes: number;
	/** Null means the assessment is untimed. */
	timeLimitMinutes: number | null;
	instructions?: string[];
	questionCount?: number;
	assessmentAreas?: CareerTrackAssessmentArea[];
	skillCategories: { id: string; name: string; description: string }[];
	questionFormats: QuestionFormat[];
	questions: DiagnosticQuestion[];
}

export type DiagnosticAttemptStatus =
	| "draft"
	| "in_progress"
	| "submitted"
	| "evaluated";

export interface DiagnosticAttempt {
	id: string;
	enrollmentId: string;
	assessmentId: string;
	assessmentVersion: string;
	packId?: string;
	attemptNumber?: number;
	status: DiagnosticAttemptStatus;
	currentStage?: string;
	responses: ResponseMap;
	flaggedQuestionIds: string[];
	currentIndex: number;
	answeredCount?: number;
	flaggedCount?: number;
	totalQuestions?: number;
	version?: number;
	startedAt: string;
	lastSavedAt: string;
	submittedAt: string | null;
}

export type DiagnosticStatus = "not_started" | DiagnosticAttemptStatus;

export type DiagnosticAnalysisStatus =
	| "not_started"
	| "processing"
	| "completed"
	| "failed";

export interface DiagnosticStatusSummary {
	status: DiagnosticStatus;
	lifecycleStatus?: DiagnosticLifecycleStatus;
	analysisStatus: DiagnosticAnalysisStatus;
	analysisStage?: string | null;
	attemptId: string | null;
	currentStage?: string | null;
	answeredCount: number;
	flaggedCount: number;
	totalQuestions: number;
	startedAt?: string | null;
	submittedAt: string | null;
	retryEligible?: boolean;
}

export interface DiagnosticSession {
	assessment: DiagnosticAssessment;
	attempt: DiagnosticAttempt | null;
	onboardingCompleted?: boolean;
	entitlement?: FreeDiagnosticEntitlement;
}

export interface StartDiagnosticAttemptResult {
	resumed: boolean;
	attempt: DiagnosticAttempt;
	assessment: DiagnosticAssessment;
	hasCvAttached: boolean;
}

export interface DiagnosticStatusDetails {
	enrollmentId: string;
	careerTrackId: string;
	accessTier: "free" | "paid_pass";
	status: DiagnosticLifecycleStatus;
	analysisStatus: "processing" | "completed" | "failed" | null;
	analysisStage: string | null;
	freeAttemptUsed: boolean;
	attemptId: string | null;
	currentStage: string | null;
	answeredCount: number;
	flaggedCount: number;
	totalQuestions: number;
	hasCvAttached: boolean;
	intakeProfileCompleted: boolean;
	onboardingCompleted: boolean;
	entitlement: FreeDiagnosticEntitlement;
	retryEligible: boolean;
	reportAvailable: boolean;
	startedAt: string | null;
	submittedAt: string | null;
}

export interface DiagnosticReviewQuestionItem {
	questionNumber: number;
	questionId: string;
	topic: string;
	areaId: string;
	answered: boolean;
	flagged: boolean;
	answerPreview: string | null;
}

export interface DiagnosticReviewSummary {
	attemptId: string;
	status: DiagnosticAttemptStatus;
	version: number;
	totalQuestions: number;
	answeredCount: number;
	unansweredCount: number;
	flaggedCount: number;
	unansweredQuestionNumbers: number[];
	flaggedQuestionNumbers: number[];
	canSubmit: true;
	warningMessage: string;
	questions: DiagnosticReviewQuestionItem[];
}

export interface DiagnosticSubmissionResult {
	status: "processing" | "completed" | "failed";
	attemptId: string;
	reportId: string;
	analysisStatus: "processing" | "completed" | "failed";
	analysisStage: string;
	answeredCount: number;
	totalQuestions: number;
	missingEvaluationQuestionNumbers?: number[];
	retryEligible: boolean;
	reportAvailable: boolean;
	generatorMode?: "live_ai" | "dev_deterministic_adapter";
}

export interface DiagnosticAnalysisStatusView {
	attemptId: string;
	reportId: string;
	analysisStatus: "processing" | "completed" | "failed";
	analysisStage: string;
	analysisAttempts: number;
	answeredCount: number;
	totalQuestions: number;
	missingEvaluationQuestionNumbers?: number[];
	retryEligible: boolean;
	generatorMode: "live_ai" | "dev_deterministic_adapter";
	error: { code: string; message: string } | null;
	reportAvailable: boolean;
}

export interface DiagnosticRetryAnalysisResult {
	id: string;
	attemptId: string;
	enrollmentId: string;
	analysisStatus: "processing" | "completed" | "failed";
	analysisStage: string;
	analysisAttempts?: number;
	answeredCount?: number;
	totalQuestions?: number;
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

export interface DiagnosticReportFeedbackItem {
	title: string;
	detail: string;
	category?:
		| "weak_concept"
		| "missing_knowledge"
		| "incorrect_understanding"
		| "practical_gap";
	skillNodeId?: string | null;
	areaId?: string | null;
	questionNumbers?: number[];
}

export type DiagnosticSkillAssessmentStatus =
	| "assessed"
	| "skipped"
	| "outside_test_coverage"
	| "insufficient_evidence";

export interface InitialSkillMapNode {
	areaId: string;
	skillId: string;
	title: string;
	displayName?: string;
	description?: string;
	keyTopics?: string[];
	icon: AssessmentAreaIcon;
	proficiency: ProficiencyLevel;
	/** Diagnostic estimate from 0–100. Null when no questions in this area were answered. */
	estimate: number | null;
	assessmentStatus?: DiagnosticSkillAssessmentStatus;
	feedback?: string | null;
	unassessedReason?: string | null;
	isMustHave?: boolean;
	questionNumbers: number[];
	answeredQuestionNumbers: number[];
	unassessedQuestionNumbers: number[];
}

export interface UnassessedAreaNotice {
	areaId: string;
	areaTitle: string;
	skillNodeId?: string | null;
	questionNumbers: number[];
}

export interface PreparationRecommendation {
	id: string;
	rank?: number;
	skillId: string;
	areaId?: string;
	title: string;
	whatToImprove: string;
	whyItMatters: string;
	practiceNext: string;
	questionNumbers?: number[];
	isMustHave?: boolean;
}

export type DiagnosticPriorityEmptyReason =
	| "none"
	| "no_answers"
	| "no_priority_gaps"
	| "no_rankable_evidence";

export interface DiagnosticQuestionFeedback {
	questionNumber: number;
	questionId: string;
	topic: string;
	skillNodeId: string | null;
	areaId: string;
	status: "assessed" | "unassessed";
	score: number | null;
	correctlyExplained: string[];
	missingOrIncorrect: string[];
	strengthNote: string | null;
	improvementNote: string | null;
	communicationNote: string | null;
}

export interface DiagnosticSkillHierarchyConcept {
	conceptNodeId: string;
	name: string;
	slug: string;
}

export interface DiagnosticSkillHierarchyTopic {
	topicNodeId: string;
	name: string;
	slug: string;
	isCheckpointRequired: boolean;
	checkpointPassed: boolean;
	concepts: DiagnosticSkillHierarchyConcept[];
}

export interface DiagnosticSkillHierarchyItem {
	skillNodeId: string;
	name: string;
	slug: string;
	weight: number;
	isMustHave: boolean;
	status: ProficiencyLevel;
	assessmentsCount: number;
	checkpointPassed: boolean;
	requiredCheckpointTopicsCount: number;
	passedCheckpointTopicsCount: number;
	topics: DiagnosticSkillHierarchyTopic[];
}

export interface DiagnosticReadinessBaseline {
	overallMastery: number;
	preMentorScore: number;
	preMentorMaxPoints: number;
	readinessScore: number;
	mentorStatus: "pending" | "final";
}

export interface DiagnosticRecommendedJourney {
	currentAccessTier: "free" | "paid_pass";
	hasActivePaidPass: boolean;
	nextSteps: string[];
	prioritySkillIds: string[];
	requiredCheckpointsRemaining: number;
}

export interface DiagnosticSkillMapView {
	enrollmentId: string;
	attemptId: string | null;
	careerTrack: {
		id: string;
		slug: string;
		name: string;
		title: string;
		icon: CareerTrackIcon;
		packId: string;
		packVersion: string;
	};
	isInitialEstimate: true;
	disclaimer: string;
	verificationBoundary: {
		mentorStatus: "pending";
		isProfessionallyVerified: false;
		qualifyingProfessionalInterviews: number;
	};
	summary: {
		overallMastery: number;
		assessedAreasCount: number;
		totalAreasCount: number;
		unassessedAreasCount: number;
		coveredAreasCount?: number;
	};
	skillMapNodes: InitialSkillMapNode[];
	hierarchy: DiagnosticSkillHierarchyItem[];
}

export interface DiagnosticPrioritiesView {
	enrollmentId: string;
	attemptId: string;
	reportId: string;
	careerTrack: {
		id: string;
		slug: string;
		title: string;
		packVersion: string;
	};
	generatedAt: string;
	answeredCount?: number;
	totalQuestions?: number;
	emptyReason?: DiagnosticPriorityEmptyReason;
	priorities: PreparationRecommendation[];
	unassessedAreas: UnassessedAreaNotice[];
	unassessedRankingNote: string | null;
	returnToOverview: {
		stage: string;
		enrollmentId: string;
	};
}

export type DiagnosticCvComparisonTestResult =
	| "proficient"
	| "developing"
	| "needs_improvement"
	| "skipped"
	| "not_tested"
	| "no_result";

export type DiagnosticCvComparisonStatus =
	| "compared"
	| "cv_text_unavailable"
	| "cv_not_used"
	| "no_cv_skills_detected"
	| "legacy_unconfirmed";

export interface DiagnosticCvComparisonItem {
	skill: string;
	matchedAreaId: string | null;
	matchedSkillNodeId: string | null;
	matchedAreaTitle: string | null;
	testResult: DiagnosticCvComparisonTestResult;
	questionNumbers: number[];
}

export interface DiagnosticCvExtractedDetails {
	skills: string[];
	education: string[];
	experience: string[];
	projects: string[];
	certifications: string[];
	detectedSections: string[];
}

export type DiagnosticCvDocumentStatus =
	| "processed"
	| "insufficient_info"
	| "incorrect_document"
	| "parsing_failed"
	| "expired"
	| "not_uploaded";

export type DiagnosticCvAlignmentLevel =
	| "strong_alignment"
	| "partial_overlap"
	| "limited_overlap"
	| "unrelated_background"
	| "early_stage"
	| "unable_to_assess";

export interface DiagnosticCvSkillCategories {
	relevant: string[];
	transferable: string[];
	other: string[];
}

export interface DiagnosticCvSourceFile {
	fileName: string;
	uploadedAt: string;
	expiresAt?: string | null;
	extractionStatus?: "extracted" | "unavailable" | null;
}

export interface DiagnosticCvOverview {
	documentStatus: DiagnosticCvDocumentStatus;
	processingLabel: string;
	alignmentLevel: DiagnosticCvAlignmentLevel;
	alignmentLabel: string;
	professionalBackground: string | null;
	targetTrackName: string;
	alignmentExplanation: string;
	isCareerTransition: boolean;
	isFreshGraduate: boolean;
	skillCategories: DiagnosticCvSkillCategories;
	skillsToExplore: string[];
	skillsToExploreNote: string | null;
	totalSkillsCount: number;
	packId?: string | null;
	packVersion?: string | null;
	analyzedAt?: string;
}

export interface DiagnosticCvComparison {
	status: DiagnosticCvComparisonStatus;
	cvTextExtracted: boolean | null;
	cvUsedInAnalysis: boolean | null;
	items: DiagnosticCvComparisonItem[];
	extractedDetails?: DiagnosticCvExtractedDetails;
	overview?: DiagnosticCvOverview;
	sourceFile?: DiagnosticCvSourceFile | null;
	note: string;
}

export interface SkillGapReport {
	id: string;
	attemptId: string;
	enrollmentId: string;
	careerTrackId?: string;
	careerTrackSlug: string;
	careerTrackTitle: string;
	careerTrackIcon: CareerTrackIcon;
	packId?: string;
	packVersion?: string;
	answeredCount: number;
	totalQuestions: number;
	skippedQuestionNumbers: number[];
	missingEvaluationQuestionNumbers?: number[];
	retryEligible?: boolean;
	overallScore?: number | null;
	completedAt: string | null;
	submittedAt?: string | null;
	generatedAt: string;
	status: "initial_estimate";
	generator:
		| "live_ai"
		| "dev_deterministic_adapter"
		| "mock_deterministic"
		| "unknown";
	disclaimer?: string;
	summary: string;
	questionFeedback?: DiagnosticQuestionFeedback[];
	skills: SkillAssessment[];
	skillMapNodes: InitialSkillMapNode[];
	findings: {
		strengths: SkillGapFinding;
		needsImprovement: SkillGapFinding;
		missingConcept: SkillGapFinding;
		communication: SkillGapFinding;
		strengthItems?: DiagnosticReportFeedbackItem[];
		skillGapItems?: DiagnosticReportFeedbackItem[];
	};
	unassessedAreas: UnassessedAreaNotice[];
	unassessedReportNote: string | null;
	unassessedRankingNote: string | null;
	strengths: string[];
	weakConcepts: string[];
	missingKnowledge: string[];
	communication: string[];
	priorities: PreparationRecommendation[];
	cvComparison?: DiagnosticCvComparison | null;
	readinessBaseline?: DiagnosticReadinessBaseline;
	recommendedJourney?: DiagnosticRecommendedJourney;
	cvAsset?: {
		fileName: string;
		fileSize?: number;
		mimeType?: string;
		extractionStatus?: "extracted" | "unavailable" | null;
		uploadedAt: string;
		expiresAt: string;
	} | null;
}

/* -------------------------------------------------------------------------- */
/* Backend REST DTOs & mappers (`/api/v1/diagnose/enrollments/:enrollmentId`) */
/* -------------------------------------------------------------------------- */

export interface BackendDiagnosticResponseSpec {
	type: "text" | "single_choice";
	placeholder?: string;
	minWords?: number;
	maxLength?: number;
	options?: string[];
}

export interface BackendLearnerDiagnosticQuestion {
	id: string;
	questionNumber: number;
	skillNodeId: string | null;
	areaId: string;
	topic: string;
	format: QuestionFormat;
	prompt: string;
	scenario?: string;
	code?: {
		language: string;
		content: string;
	};
	response: BackendDiagnosticResponseSpec;
	maxPoints: number;
}

export interface BackendLearnerDiagnosticAssessment {
	id: string;
	careerTrackId: string;
	careerTrackSlug: string;
	title: string;
	version: string;
	packId: string;
	packVersion: string;
	description: string;
	estimatedMinutes: number;
	timeLimitMinutes: number | null;
	instructions: string[];
	questionCount: number;
	questionFormats: QuestionFormat[];
	assessmentAreas: Array<{
		id: string;
		skillNodeId: string | null;
		title: string;
		description: string;
		icon: string;
	}>;
	questions: BackendLearnerDiagnosticQuestion[];
}

export type BackendCanonicalDiagnosticResponse =
	| {
			questionId: string;
			type: "text";
			text: string;
			updatedAt?: string;
	  }
	| {
			questionId: string;
			type: "single_choice";
			optionId: string;
			updatedAt?: string;
	  };

export interface BackendDiagnosticAttemptSummary {
	id: string;
	enrollmentId: string;
	missionId: string;
	packId: string;
	attemptNumber: number;
	status: "in_progress" | "submitted" | "evaluated";
	currentStage: string;
	responses: Record<string, BackendCanonicalDiagnosticResponse>;
	flaggedQuestionIds: string[];
	currentIndex: number;
	answeredCount?: number;
	flaggedCount?: number;
	totalQuestions?: number;
	version: number;
	lastSavedAt: string | null;
	startedAt: string;
	submittedAt?: string | null;
}

export interface BackendDiagnosticSessionResponse {
	assessment: BackendLearnerDiagnosticAssessment;
	attempt: BackendDiagnosticAttemptSummary | null;
	onboardingCompleted: boolean;
	entitlement: FreeDiagnosticEntitlement;
}

export interface BackendStartDiagnosticResponse {
	resumed: boolean;
	attempt: BackendDiagnosticAttemptSummary;
	assessment: BackendLearnerDiagnosticAssessment;
	hasCvAttached: boolean;
}

export interface BackendSaveDiagnosticDraftResponse {
	attemptId: string;
	status: "in_progress" | "submitted" | "evaluated";
	currentStage: string;
	currentIndex: number;
	flaggedQuestionIds: string[];
	answeredCount: number;
	flaggedCount: number;
	totalChallenges: number;
	totalQuestions: number;
	responses: Record<string, BackendCanonicalDiagnosticResponse>;
	lastSavedAt: string;
	updatedAt: string;
	version: number;
}

export interface BackendDiagnosticSkillMapNode {
	areaId: string;
	skillNodeId: string | null;
	title: string;
	displayName?: string;
	description?: string;
	keyTopics?: string[];
	icon: string;
	proficiency: ProficiencyLevel;
	estimate: number | null;
	assessmentStatus?: DiagnosticSkillAssessmentStatus;
	feedback?: string | null;
	unassessedReason?: string | null;
	isMustHave?: boolean;
	questionNumbers: number[];
	answeredQuestionNumbers: number[];
	unassessedQuestionNumbers: number[];
}

export interface BackendDiagnosticPriority {
	id: string;
	rank: number;
	skillNodeId: string;
	areaId: string;
	title: string;
	whatToImprove: string;
	whyItMatters: string;
	practiceNext: string;
	questionNumbers: number[];
	isMustHave: boolean;
}

export interface BackendDiagnosticQuestionFeedback {
	questionNumber: number;
	questionId: string;
	topic: string;
	skillNodeId: string | null;
	areaId: string;
	status: "assessed" | "unassessed";
	score: number | null;
	correctlyExplained: string[];
	missingOrIncorrect: string[];
	strengthNote: string | null;
	improvementNote: string | null;
	communicationNote: string | null;
	referenceExplanation?: string | null;
}

export interface BackendDiagnosticSkillHierarchyItem {
	skillNodeId: string;
	name: string;
	slug: string;
	weight?: number;
	isMustHave?: boolean;
	status: ProficiencyLevel;
	assessmentsCount?: number;
	checkpointPassed?: boolean;
	requiredCheckpointTopicsCount?: number;
	passedCheckpointTopicsCount?: number;
	topics?: Array<{
		topicNodeId: string;
		name: string;
		slug: string;
		isCheckpointRequired?: boolean;
		checkpointPassed?: boolean;
		concepts?: Array<{
			conceptNodeId: string;
			name: string;
			slug: string;
		}>;
	}>;
}

export interface BackendMappedDiagnosticReport {
	id: string;
	enrollmentId: string;
	attemptId: string;
	careerTrack: {
		id: string;
		name: string;
		title?: string;
		slug: string;
		icon: string;
		packId: string;
		packVersion: string;
	};
	status: "initial_estimate";
	isInitialEstimate: true;
	generatorMode?: "live_ai" | "dev_deterministic_adapter" | null;
	disclaimer: string;
	answeredCount: number;
	totalQuestions: number;
	skippedQuestionNumbers: number[];
	missingEvaluationQuestionNumbers?: number[];
	retryEligible?: boolean;
	overallScore: number | null;
	summary: string | null;
	completedAt: string | null;
	generatedAt: string;
	submittedAt: string | null;
	findings: {
		strengths: SkillGapFinding;
		needsImprovement: SkillGapFinding;
		missingConcept: SkillGapFinding;
		communication: SkillGapFinding;
		strengthItems?: DiagnosticReportFeedbackItem[];
		skillGapItems?: DiagnosticReportFeedbackItem[];
	};
	unassessedAreas: UnassessedAreaNotice[];
	unassessedReportNote: string | null;
	unassessedRankingNote: string | null;
	questionFeedback?: BackendDiagnosticQuestionFeedback[];
	skills: Array<{
		skillNodeId: string;
		slug: string;
		name: string;
		areaId?: string;
		weight: number;
		isMustHave: boolean;
		status: ProficiencyLevel;
		seededScore: number | null;
		answeredQuestions: number;
		totalQuestions: number;
		conceptNotes: string[];
	}>;
	skillMapNodes: BackendDiagnosticSkillMapNode[];
	priorities: BackendDiagnosticPriority[];
	cvComparison?: DiagnosticCvComparison | null;
	skillGapReport: {
		strengths: string[];
		weakConcepts: string[];
		missingKnowledge: string[];
		communicationNotes: string[];
		recommendedPriorities: string[];
		skillSeedScores: Record<string, number>;
	};
	readinessBaseline?: DiagnosticReadinessBaseline;
	recommendedJourney?: DiagnosticRecommendedJourney;
	cvAsset?: {
		fileName: string;
		fileSize?: number;
		mimeType?: string;
		extractionStatus?: "extracted" | "unavailable" | null;
		uploadedAt: string;
		expiresAt: string;
	} | null;
}

export interface BackendDiagnosticSkillMapResponse {
	enrollmentId: string;
	attemptId: string | null;
	careerTrack: {
		id: string;
		slug: string;
		name: string;
		title: string;
		icon: string;
		packId: string;
		packVersion: string;
	};
	isInitialEstimate: true;
	disclaimer: string;
	verificationBoundary: {
		mentorStatus: "pending";
		isProfessionallyVerified: false;
		qualifyingProfessionalInterviews: number;
	};
	summary: {
		overallMastery: number;
		assessedAreasCount: number;
		totalAreasCount: number;
		unassessedAreasCount: number;
		coveredAreasCount?: number;
	};
	skillMapNodes: BackendDiagnosticSkillMapNode[];
	hierarchy?: BackendDiagnosticSkillHierarchyItem[];
}

export interface BackendDiagnosticPrioritiesResponse {
	enrollmentId: string;
	attemptId: string;
	reportId: string;
	careerTrack: {
		id: string;
		slug: string;
		title: string;
		packVersion: string;
	};
	generatedAt: string;
	answeredCount?: number;
	totalQuestions?: number;
	emptyReason?: DiagnosticPriorityEmptyReason;
	priorities: BackendDiagnosticPriority[];
	unassessedAreas: UnassessedAreaNotice[];
	unassessedRankingNote: string | null;
	returnToOverview: {
		stage: string;
		enrollmentId: string;
	};
}

export interface SaveDiagnosticDraftInput {
	responses?: ResponseMap;
	clearedQuestionIds?: string[];
	currentIndex?: number;
	currentStage?: DiagnosticDraftStage;
	flaggedQuestionIds?: string[];
	expectedVersion?: number;
}

export interface SubmitDiagnosticInput {
	responses?: ResponseMap;
	clearedQuestionIds?: string[];
	flaggedQuestionIds?: string[];
	confirmFinalSubmission?: boolean;
}

function mapBackendResponseSpec(
	spec: BackendDiagnosticResponseSpec,
): ResponseSpec {
	if (spec.type === "single_choice") {
		const options = (spec.options ?? []).map((option) => ({
			id: option,
			label: option,
		}));
		return {
			type: "single_choice",
			options,
		};
	}
	return {
		type: "text",
		...(spec.placeholder !== undefined
			? { placeholder: spec.placeholder }
			: {}),
		...(spec.minWords !== undefined ? { minWords: spec.minWords } : {}),
		...(spec.maxLength !== undefined ? { maxLength: spec.maxLength } : {}),
	};
}

export function mapBackendResponses(
	raw: Record<string, BackendCanonicalDiagnosticResponse> | null | undefined,
	fallbackUpdatedAt: string,
): ResponseMap {
	if (!raw) return {};
	const mapped: ResponseMap = {};
	for (const [key, value] of Object.entries(raw)) {
		if (!value) continue;
		const updatedAt = value.updatedAt ?? fallbackUpdatedAt;
		if (value.type === "single_choice") {
			mapped[key] = {
				questionId: value.questionId || key,
				type: "single_choice",
				optionId: value.optionId,
				updatedAt,
			};
		} else {
			mapped[key] = {
				questionId: value.questionId || key,
				type: "text",
				text: value.text,
				updatedAt,
			};
		}
	}
	return mapped;
}

export function mapBackendDiagnosticAssessment(
	raw: BackendLearnerDiagnosticAssessment,
): DiagnosticAssessment {
	const assessmentAreas: CareerTrackAssessmentArea[] = (
		raw.assessmentAreas ?? []
	).map((area) => ({
		id: area.id,
		skillNodeId: area.skillNodeId,
		title: area.title,
		description: area.description,
		icon: normalizeAssessmentAreaIcon(area.icon),
	}));

	return {
		id: raw.id,
		careerTrackId: raw.careerTrackId,
		careerTrackSlug: raw.careerTrackSlug,
		title: raw.title,
		version: raw.version,
		packId: raw.packId,
		packVersion: raw.packVersion,
		description: raw.description,
		estimatedMinutes: raw.estimatedMinutes,
		timeLimitMinutes: raw.timeLimitMinutes ?? null,
		instructions: Array.isArray(raw.instructions) ? [...raw.instructions] : [],
		questionCount: raw.questionCount ?? raw.questions.length,
		assessmentAreas,
		skillCategories: assessmentAreas.map((area) => ({
			id: area.id,
			name: area.title,
			description: area.description,
		})),
		questionFormats: Array.isArray(raw.questionFormats)
			? [...raw.questionFormats]
			: [],
		questions: raw.questions.map((question) => ({
			id: question.id,
			skillId: question.skillNodeId ?? question.areaId,
			areaId: question.areaId,
			topic: question.topic,
			format: question.format,
			prompt: question.prompt,
			...(question.scenario !== undefined
				? { scenario: question.scenario }
				: {}),
			...(question.code !== undefined ? { code: question.code } : {}),
			response: mapBackendResponseSpec(question.response),
		})),
	};
}

export function mapBackendDiagnosticAttempt(
	raw: BackendDiagnosticAttemptSummary,
	assessmentVersion: string,
	totalQuestions?: number,
): DiagnosticAttempt {
	const lastSavedAt = raw.lastSavedAt ?? raw.startedAt;
	return {
		id: raw.id,
		enrollmentId: raw.enrollmentId,
		assessmentId: raw.missionId,
		assessmentVersion,
		packId: raw.packId,
		attemptNumber: raw.attemptNumber,
		status: raw.status,
		currentStage: raw.currentStage,
		responses: mapBackendResponses(raw.responses, lastSavedAt),
		flaggedQuestionIds: Array.isArray(raw.flaggedQuestionIds)
			? [...raw.flaggedQuestionIds]
			: [],
		currentIndex: raw.currentIndex ?? 0,
		answeredCount: raw.answeredCount,
		flaggedCount: raw.flaggedCount ?? raw.flaggedQuestionIds?.length ?? 0,
		totalQuestions: raw.totalQuestions ?? totalQuestions,
		version: raw.version ?? 1,
		startedAt: raw.startedAt,
		lastSavedAt,
		submittedAt: raw.submittedAt ?? null,
	};
}

export function mapBackendDiagnosticSession(
	raw: BackendDiagnosticSessionResponse,
): DiagnosticSession {
	const assessment = mapBackendDiagnosticAssessment(raw.assessment);
	return {
		assessment,
		attempt: raw.attempt
			? mapBackendDiagnosticAttempt(
					raw.attempt,
					assessment.version,
					assessment.questions.length,
				)
			: null,
		onboardingCompleted: raw.onboardingCompleted,
		entitlement: raw.entitlement,
	};
}

export function mapBackendStartDiagnostic(
	raw: BackendStartDiagnosticResponse,
): StartDiagnosticAttemptResult {
	const assessment = mapBackendDiagnosticAssessment(raw.assessment);
	const attempt = mapBackendDiagnosticAttempt(
		raw.attempt,
		assessment.version,
		assessment.questions.length,
	);
	return {
		resumed: raw.resumed,
		attempt,
		assessment,
		hasCvAttached: raw.hasCvAttached,
	};
}

export function mapBackendSaveDraftResult(
	raw: BackendSaveDiagnosticDraftResponse,
	enrollmentId: string,
): DiagnosticAttempt {
	const lastSavedAt = raw.lastSavedAt ?? raw.updatedAt;
	return {
		id: raw.attemptId,
		enrollmentId,
		assessmentId: "",
		assessmentVersion: "",
		status: raw.status,
		currentStage: raw.currentStage,
		responses: mapBackendResponses(raw.responses, lastSavedAt),
		flaggedQuestionIds: Array.isArray(raw.flaggedQuestionIds)
			? [...raw.flaggedQuestionIds]
			: [],
		currentIndex: raw.currentIndex,
		answeredCount: raw.answeredCount,
		flaggedCount: raw.flaggedCount,
		totalQuestions: raw.totalQuestions,
		version: raw.version,
		startedAt: lastSavedAt,
		lastSavedAt,
		submittedAt: null,
	};
}

function serializeResponsesForBackend(
	responses?: ResponseMap,
	clearedQuestionIds?: string[],
): Record<string, BackendCanonicalDiagnosticResponse | string> | undefined {
	if (!responses && (!clearedQuestionIds || clearedQuestionIds.length === 0)) {
		return undefined;
	}
	const out: Record<string, BackendCanonicalDiagnosticResponse | string> = {};
	for (const [questionId, response] of Object.entries(responses ?? {})) {
		if (response.type === "single_choice") {
			if (response.optionId.trim()) {
				out[questionId] = {
					questionId,
					type: "single_choice",
					optionId: response.optionId.trim(),
					...(response.updatedAt ? { updatedAt: response.updatedAt } : {}),
				};
			}
		} else {
			out[questionId] = {
				questionId,
				type: "text",
				text: response.text.slice(0, 4000),
				...(response.updatedAt ? { updatedAt: response.updatedAt } : {}),
			};
		}
	}
	for (const clearedId of clearedQuestionIds ?? []) {
		if (!(clearedId in out)) {
			out[clearedId] = "";
		}
	}
	return out;
}

/**
 * Builds a strict payload for `PATCH /api/v1/diagnose/enrollments/:enrollmentId/draft`
 * matching backend `saveDiagnosticDraftBodySchema.strict()`.
 */
export function buildSaveDiagnosticDraftPayload(
	input: SaveDiagnosticDraftInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	const serialized = serializeResponsesForBackend(
		input.responses,
		input.clearedQuestionIds,
	);
	if (serialized !== undefined) {
		body.responses = serialized;
	}
	if (input.flaggedQuestionIds !== undefined) {
		body.flaggedQuestionIds = Array.from(new Set(input.flaggedQuestionIds));
	}
	if (input.currentIndex !== undefined) {
		body.currentIndex = input.currentIndex;
	}
	if (input.currentStage !== undefined) {
		body.currentStage = input.currentStage;
	}
	if (input.expectedVersion !== undefined) {
		body.expectedVersion = input.expectedVersion;
	}
	return body;
}

/**
 * Builds a strict payload for `POST /api/v1/diagnose/enrollments/:enrollmentId/submit`
 * matching backend `submitDiagnosticBodySchema.strict()`.
 */
export function buildSubmitDiagnosticPayload(
	input: SubmitDiagnosticInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {
		confirmFinalSubmission: input.confirmFinalSubmission ?? true,
	};
	const serialized = serializeResponsesForBackend(
		input.responses,
		input.clearedQuestionIds,
	);
	if (serialized !== undefined) {
		body.responses = serialized;
	}
	if (input.flaggedQuestionIds !== undefined) {
		body.flaggedQuestionIds = Array.from(new Set(input.flaggedQuestionIds));
	}
	return body;
}

export function mapBackendSkillMapNode(
	node: BackendDiagnosticSkillMapNode,
): InitialSkillMapNode {
	return {
		areaId: node.areaId,
		skillId: node.skillNodeId ?? node.areaId,
		title: node.title,
		...(node.displayName !== undefined
			? { displayName: node.displayName }
			: {}),
		...(node.description !== undefined
			? { description: node.description }
			: {}),
		...(Array.isArray(node.keyTopics) ? { keyTopics: node.keyTopics } : {}),
		icon: normalizeAssessmentAreaIcon(node.icon),
		proficiency: node.proficiency,
		estimate: node.estimate,
		...(node.assessmentStatus !== undefined
			? { assessmentStatus: node.assessmentStatus }
			: {}),
		...(node.feedback !== undefined ? { feedback: node.feedback } : {}),
		...(node.unassessedReason !== undefined
			? { unassessedReason: node.unassessedReason }
			: {}),
		...(typeof node.isMustHave === "boolean"
			? { isMustHave: node.isMustHave }
			: {}),
		questionNumbers: node.questionNumbers ?? [],
		answeredQuestionNumbers: node.answeredQuestionNumbers ?? [],
		unassessedQuestionNumbers: node.unassessedQuestionNumbers ?? [],
	};
}

export function mapBackendPriority(
	priority: BackendDiagnosticPriority,
): PreparationRecommendation {
	return {
		id: priority.id,
		rank: priority.rank,
		skillId: priority.skillNodeId,
		areaId: priority.areaId,
		title: priority.title,
		whatToImprove: priority.whatToImprove,
		whyItMatters: priority.whyItMatters,
		practiceNext: priority.practiceNext,
		questionNumbers: priority.questionNumbers ?? [],
		isMustHave: priority.isMustHave,
	};
}

const VALID_PRIORITY_EMPTY_REASONS: ReadonlySet<DiagnosticPriorityEmptyReason> =
	new Set(["none", "no_answers", "no_priority_gaps", "no_rankable_evidence"]);

export function mapBackendQuestionFeedback(
	item: BackendDiagnosticQuestionFeedback,
): DiagnosticQuestionFeedback {
	// Intentionally omit `referenceExplanation`: backend sandbox copies
	// `referenceAnswer` into it, so we never expose it to learner views.
	return {
		questionNumber: item.questionNumber,
		questionId: item.questionId,
		topic: item.topic,
		skillNodeId: item.skillNodeId ?? null,
		areaId: item.areaId,
		status: item.status,
		score: item.score ?? null,
		correctlyExplained: Array.isArray(item.correctlyExplained)
			? item.correctlyExplained.filter(Boolean)
			: [],
		missingOrIncorrect: Array.isArray(item.missingOrIncorrect)
			? item.missingOrIncorrect.filter(Boolean)
			: [],
		strengthNote: item.strengthNote ?? null,
		improvementNote: item.improvementNote ?? null,
		communicationNote: item.communicationNote ?? null,
	};
}

export function mapBackendSkillHierarchyItem(
	item: BackendDiagnosticSkillHierarchyItem,
): DiagnosticSkillHierarchyItem {
	return {
		skillNodeId: item.skillNodeId,
		name: item.name,
		slug: item.slug,
		weight: item.weight ?? 0,
		isMustHave: Boolean(item.isMustHave),
		status: item.status,
		assessmentsCount: item.assessmentsCount ?? 0,
		checkpointPassed: Boolean(item.checkpointPassed),
		requiredCheckpointTopicsCount: item.requiredCheckpointTopicsCount ?? 0,
		passedCheckpointTopicsCount: item.passedCheckpointTopicsCount ?? 0,
		topics: (item.topics ?? []).map((topic) => ({
			topicNodeId: topic.topicNodeId,
			name: topic.name,
			slug: topic.slug,
			isCheckpointRequired: Boolean(topic.isCheckpointRequired),
			checkpointPassed: Boolean(topic.checkpointPassed),
			concepts: (topic.concepts ?? []).map((concept) => ({
				conceptNodeId: concept.conceptNodeId,
				name: concept.name,
				slug: concept.slug,
			})),
		})),
	};
}

export function mapBackendDiagnosticReport(
	raw: BackendMappedDiagnosticReport,
): SkillGapReport {
	const generator =
		raw.generatorMode === "live_ai" ||
		raw.generatorMode === "dev_deterministic_adapter"
			? raw.generatorMode
			: "unknown";

	return {
		id: raw.id,
		attemptId: raw.attemptId,
		enrollmentId: raw.enrollmentId,
		careerTrackId: raw.careerTrack.id,
		careerTrackSlug: raw.careerTrack.slug,
		careerTrackTitle: raw.careerTrack.title || raw.careerTrack.name,
		careerTrackIcon: normalizeCareerTrackIcon(raw.careerTrack.icon),
		packId: raw.careerTrack.packId,
		packVersion: raw.careerTrack.packVersion,
		answeredCount: raw.answeredCount,
		totalQuestions: raw.totalQuestions,
		skippedQuestionNumbers: raw.skippedQuestionNumbers ?? [],
		...(Array.isArray(raw.missingEvaluationQuestionNumbers)
			? {
					missingEvaluationQuestionNumbers:
						raw.missingEvaluationQuestionNumbers,
				}
			: {}),
		...(typeof raw.retryEligible === "boolean"
			? { retryEligible: raw.retryEligible }
			: {}),
		overallScore: raw.overallScore ?? null,
		completedAt: raw.completedAt ?? null,
		submittedAt: raw.submittedAt ?? null,
		generatedAt: raw.generatedAt,
		status: "initial_estimate",
		generator,
		disclaimer: raw.disclaimer,
		summary: raw.summary ?? "",
		questionFeedback: (raw.questionFeedback ?? []).map(
			mapBackendQuestionFeedback,
		),
		skills: (raw.skills ?? []).map((skill) => ({
			skillId: skill.skillNodeId,
			skillName: skill.name,
			estimate: skill.seededScore,
			proficiency: skill.status,
			strengths: [],
			improvementAreas: [],
			concepts: (skill.conceptNotes ?? []).map((note, idx) => ({
				concept: `${skill.name} ${idx + 1}`,
				topic: skill.name,
				proficiency: skill.status,
				note,
			})),
		})),
		skillMapNodes: (raw.skillMapNodes ?? []).map(mapBackendSkillMapNode),
		findings: raw.findings,
		unassessedAreas: raw.unassessedAreas ?? [],
		unassessedReportNote: raw.unassessedReportNote ?? null,
		unassessedRankingNote: raw.unassessedRankingNote ?? null,
		strengths: raw.skillGapReport?.strengths ?? [],
		weakConcepts: raw.skillGapReport?.weakConcepts ?? [],
		missingKnowledge: raw.skillGapReport?.missingKnowledge ?? [],
		communication: raw.skillGapReport?.communicationNotes ?? [],
		priorities: (raw.priorities ?? []).map(mapBackendPriority),
		cvComparison: raw.cvComparison ?? null,
		readinessBaseline: raw.readinessBaseline,
		recommendedJourney: raw.recommendedJourney,
		cvAsset: raw.cvAsset ?? null,
	};
}

export function mapBackendDiagnosticSkillMap(
	raw: BackendDiagnosticSkillMapResponse,
): DiagnosticSkillMapView {
	return {
		enrollmentId: raw.enrollmentId,
		attemptId: raw.attemptId,
		careerTrack: {
			id: raw.careerTrack.id,
			slug: raw.careerTrack.slug,
			name: raw.careerTrack.name,
			title: raw.careerTrack.title || raw.careerTrack.name,
			icon: normalizeCareerTrackIcon(raw.careerTrack.icon),
			packId: raw.careerTrack.packId,
			packVersion: raw.careerTrack.packVersion,
		},
		isInitialEstimate: true,
		disclaimer: raw.disclaimer,
		verificationBoundary: raw.verificationBoundary,
		summary: raw.summary,
		skillMapNodes: (raw.skillMapNodes ?? []).map(mapBackendSkillMapNode),
		hierarchy: (raw.hierarchy ?? []).map(mapBackendSkillHierarchyItem),
	};
}

export function mapBackendDiagnosticPriorities(
	raw: BackendDiagnosticPrioritiesResponse,
): DiagnosticPrioritiesView {
	const emptyReason =
		raw.emptyReason && VALID_PRIORITY_EMPTY_REASONS.has(raw.emptyReason)
			? raw.emptyReason
			: undefined;

	return {
		enrollmentId: raw.enrollmentId,
		attemptId: raw.attemptId,
		reportId: raw.reportId,
		careerTrack: raw.careerTrack,
		generatedAt: raw.generatedAt,
		...(typeof raw.answeredCount === "number"
			? { answeredCount: raw.answeredCount }
			: {}),
		...(typeof raw.totalQuestions === "number"
			? { totalQuestions: raw.totalQuestions }
			: {}),
		...(emptyReason ? { emptyReason } : {}),
		priorities: (raw.priorities ?? []).map(mapBackendPriority),
		unassessedAreas: raw.unassessedAreas ?? [],
		unassessedRankingNote: raw.unassessedRankingNote ?? null,
		returnToOverview: raw.returnToOverview,
	};
}

export function isDiagnosticAttemptInProgress(
	status: DiagnosticAttemptStatus | undefined | null,
): boolean {
	return status === "in_progress" || status === "draft";
}

export function isDiagnosticAttemptSubmitted(
	status: DiagnosticAttemptStatus | undefined | null,
): boolean {
	return status === "submitted" || status === "evaluated";
}

export function isDiagnosticVersionConflictError(
	code: string | undefined,
): boolean {
	return (
		code === "DRAFT_VERSION_CONFLICT" || code === "ATTEMPT_VERSION_CONFLICT"
	);
}

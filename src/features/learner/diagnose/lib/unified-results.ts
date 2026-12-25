import type { CodeSnippet } from "@/api/contracts/assessment";
import type { CareerTrackIcon } from "@/api/contracts/career-track";
import type {
	DiagnosticCvComparison,
	DiagnosticPrioritiesView,
	DiagnosticPriorityEmptyReason,
	DiagnosticQuestionFeedback,
	DiagnosticReadinessBaseline,
	DiagnosticRecommendedJourney,
	DiagnosticSession,
	DiagnosticSkillAssessmentStatus,
	DiagnosticSkillHierarchyItem,
	DiagnosticSkillMapView,
	InitialSkillMapNode,
	ProficiencyLevel,
	SkillGapFinding,
	SkillGapReport,
	UnassessedAreaNotice,
} from "@/api/contracts/learner/diagnostic";
import type { GetDiagnosticCvResult } from "@/api/contracts/learner/enrollment";
import type { NextPreparationActionDto } from "@/api/contracts/learner/learner";

export type DiagnosticSectionAnchor =
	| "report"
	| "strengths"
	| "priorities"
	| "skill-map"
	| "question-feedback"
	| "assessment-details";

export interface ResolvedDeepLinkTarget {
	sectionId: string;
	questionNumber?: number;
}

export interface UnifiedStrengthItem {
	id: string;
	title: string;
	detail: string;
	explainedPoints: string[];
	questionNumbers: number[];
}

export interface UnifiedSkillGapItem {
	id: string;
	title: string;
	detail: string;
	category?:
		| "weak_concept"
		| "missing_knowledge"
		| "incorrect_understanding"
		| "practical_gap";
	questionNumbers: number[];
}

export interface UnifiedImprovementItem {
	id: string;
	rank: number;
	skillId: string;
	areaId: string;
	title: string;
	proficiency: Exclude<ProficiencyLevel, "not_assessed"> | null;
	isMustHave: boolean;
	whatToImprove: string;
	missingPoints: string[];
	whyItMatters: string;
	practiceNext: string;
	questionNumbers: number[];
}

export interface UnifiedAdditionalObservation {
	kind: "needs_improvement" | "missing_concept";
	label: string;
	headline: string;
	detail: string;
	questionNumbers: number[];
}

export interface UnifiedCommunicationFeedback {
	headline: string;
	detail: string;
	questionNumbers: number[];
	questionNotes: Array<{ questionNumber: number; note: string }>;
}

export interface UnifiedSkillCoverageRow {
	areaId: string;
	skillId: string;
	title: string;
	displayName: string;
	description: string | null;
	keyTopics: string[];
	proficiency: ProficiencyLevel;
	assessmentStatus: DiagnosticSkillAssessmentStatus;
	feedback: string | null;
	unassessedReason: string | null;
	questionNumbers: number[];
	answeredQuestionNumbers: number[];
	unassessedQuestionNumbers: number[];
	totalQuestions: number;
	answeredQuestions: number;
	isMustHave: boolean;
	hierarchy: DiagnosticSkillHierarchyItem | null;
}

export interface UnifiedQuestionFeedbackItem {
	questionNumber: number;
	questionId: string;
	topic: string;
	areaId: string;
	areaTitle: string | null;
	status: "assessed" | "unassessed";
	prompt: string | null;
	scenario: string | null;
	code: CodeSnippet | null;
	submittedAnswer: string | null;
	correctlyExplained: string[];
	missingOrIncorrect: string[];
	strengthNote: string | null;
	improvementNote: string | null;
	communicationNote: string | null;
	skippedMessage: string | null;
}

export interface UnifiedAssessmentDetails {
	careerTrackTitle: string;
	packVersion: string | null;
	completedAt: string | null;
	submittedAt: string | null;
	answeredCount: number;
	skippedCount: number;
	totalQuestions: number;
	assessedAreasCount: number;
	totalAreasCount: number;
	evaluationMethodLabel: "AI-assisted evaluation" | "Automated evaluation";
	evaluationMethodDescription: string;
	cvStatus: {
		hasCurrentCv: boolean;
		fileName: string | null;
		isExpired: boolean;
		expiresAt: string | null;
		extractionStatus: "extracted" | "unavailable" | "unknown";
		note: string;
	};
	disclaimer: string;
	isProfessionallyVerified: false;
}

export interface UnifiedDiagnosticResultsViewModel {
	enrollmentId: string;
	attemptId: string;
	reportId: string;
	overview: {
		careerTrackTitle: string;
		careerTrackIcon: CareerTrackIcon;
		completedAt: string | null;
		answeredCount: number;
		skippedCount: number;
		totalQuestions: number;
		assessedAreasCount: number;
		totalAreasCount: number;
		summary: string;
		disclaimer: string;
	};
	strengths: {
		summaryFinding: SkillGapFinding | null;
		items: UnifiedStrengthItem[];
		emptyMessage: string;
	};
	areasToImprove: {
		items: UnifiedImprovementItem[];
		skillGapItems: UnifiedSkillGapItem[];
		hasAuthoritativeSkillGapItems: boolean;
		emptyReason: DiagnosticPriorityEmptyReason;
		emptyMessage: string | null;
		unassessedAreas: UnassessedAreaNotice[];
		unassessedRankingNote: string | null;
		additionalObservations: UnifiedAdditionalObservation[];
		communication: UnifiedCommunicationFeedback | null;
	};
	skillCoverage: {
		rows: UnifiedSkillCoverageRow[];
		assessedAreasCount: number;
		totalAreasCount: number;
		unassessedAreasCount: number;
		coveredAreasCount: number;
		unassessedReportNote: string | null;
		disclaimer: string;
	};
	questionFeedback: {
		items: UnifiedQuestionFeedbackItem[];
		hasQuestionText: boolean;
		hasSubmittedAnswers: boolean;
	};
	assessmentDetails: UnifiedAssessmentDetails;
	cvComparison: DiagnosticCvComparison;
	incompleteReport: {
		missingEvaluationQuestionNumbers: number[];
		retryEligible: boolean;
	};
	nextStep: {
		action: NextPreparationActionDto | null;
		recommendedJourney: DiagnosticRecommendedJourney | null;
		readinessBaseline: DiagnosticReadinessBaseline | null;
	};
	dataIntegrity: {
		usedDedicatedSkillMap: boolean;
		usedDedicatedPriorities: boolean;
		usedMatchingSession: boolean;
	};
}

export interface BuildUnifiedDiagnosticResultsInput {
	report: SkillGapReport;
	skillMap?: DiagnosticSkillMapView | null;
	priorities?: DiagnosticPrioritiesView | null;
	session?: DiagnosticSession | null;
	cv?: GetDiagnosticCvResult | null;
	nextPreparationAction?: NextPreparationActionDto | null;
}

const DEFAULT_DISCLAIMER =
	"This is an initial baseline estimate from your Skill Test, not a professionally verified assessment.";

const PLACEHOLDER_FINDING_PATTERNS: readonly RegExp[] = [
	/\bprompt\s+responsiveness\b/i,
	/\bdirect\s+responses?\s+to\s+(?:the\s+)?(?:diagnostic\s+)?prompt\b/i,
	/\bprovided\s+(?:a\s+)?(?:direct\s+)?response\b/i,
	/\bresponsive(?:ness)?\s+to\s+(?:the\s+)?(?:diagnostic\s+)?(?:prompt|question)\b/i,
	/\battempted\s+(?:to\s+)?(?:answer|respond|reason\s+through)\b/i,
	/^no\s+assessed\s+strengths?\b/i,
	/^no\s+strengths?\b/i,
	/^no\s+technical\s+strengths?\b/i,
	/^initial\s+technical\s+strengths?$/i,
	/^no\s+weakness\s+ranking\b/i,
	/^no\s+major\s+(?:gaps?|weaknesses?)\b/i,
	/^no\s+missing\s+concepts?\b/i,
	/^no\s+communication\s+(?:review|findings?)\b/i,
	/^no\s+strength\s+finding\s+was\s+persisted/i,
	/^no\s+improvement\s+finding\s+was\s+persisted/i,
	/^no\s+missing-concept\s+finding\s+was\s+persisted/i,
	/^no\s+observable\s+communication\s+finding\s+was\s+persisted/i,
	/^not\s+assessed\b/i,
	/^none$/i,
	/^n\/a$/i,
];

const UNASSESSED_STRENGTH_NOTE_PATTERN =
	/^no\s+response\s+submitted.*not\s+assessed/i;

export function isPlaceholderFinding(
	finding: Pick<SkillGapFinding, "headline" | "detail"> | null | undefined,
): boolean {
	if (!finding) return true;
	const headline = finding.headline.trim();
	const detail = finding.detail.trim();
	if (!headline && !detail) return true;
	return (
		PLACEHOLDER_FINDING_PATTERNS.some((pattern) => pattern.test(headline)) ||
		PLACEHOLDER_FINDING_PATTERNS.some((pattern) => pattern.test(detail))
	);
}

export function getPriorityEmptyStateMessage(
	emptyReason: DiagnosticPriorityEmptyReason,
): string | null {
	switch (emptyReason) {
		case "no_answers":
			return "No questions were answered, so we couldn't identify preparation priorities.";
		case "no_priority_gaps":
			return "No priority skill gaps were identified in your assessed areas.";
		case "no_rankable_evidence":
			return "There isn't enough evaluation evidence to recommend specific preparation priorities.";
		case "none":
			return null;
	}
}

export function resolveDiagnosticDeepLink(params: {
	tabParam?: string | null;
	hash?: string | null;
}): ResolvedDeepLinkTarget | null {
	const rawHash = params.hash?.replace(/^#/, "").trim().toLowerCase() ?? "";
	const rawTab = params.tabParam?.trim().toLowerCase() ?? "";

	const questionMatch = /^question-(\d+)$/.exec(rawHash);
	if (questionMatch?.[1]) {
		const questionNumber = Number.parseInt(questionMatch[1], 10);
		if (Number.isInteger(questionNumber) && questionNumber > 0) {
			return {
				sectionId: `question-${questionNumber}`,
				questionNumber,
			};
		}
	}

	const key = rawTab || rawHash;
	switch (key) {
		case "report":
			return { sectionId: "report" };
		case "strengths":
			return { sectionId: "strengths" };
		case "priorities":
			return { sectionId: "priorities" };
		case "skill-map":
			return { sectionId: "skill-map" };
		case "question-feedback":
		case "feedback":
			return { sectionId: "question-feedback" };
		case "assessment-details":
			return { sectionId: "assessment-details" };
		default:
			return null;
	}
}

function normalizeKey(value: string | null | undefined): string {
	return (value ?? "").trim().toLowerCase();
}

function dedupeStrings(
	values: readonly (string | null | undefined)[],
): string[] {
	const seen = new Set<string>();
	const result: string[] = [];
	for (const raw of values) {
		const trimmed = raw?.trim();
		if (!trimmed) continue;
		const key = trimmed.toLowerCase();
		if (!seen.has(key)) {
			seen.add(key);
			result.push(trimmed);
		}
	}
	return result;
}

function clampDiagnosticProficiency(level: ProficiencyLevel): ProficiencyLevel {
	// Diagnostic evidence alone cannot award Mastered status.
	return level === "mastered" ? "proficient" : level;
}

function unescapeText(value: string | null | undefined): string {
	if (!value) return "";
	return value
		.replace(/\\+([\\`*_{}[\]()#+\-.!|:<>'&])/g, "$1")
		.replace(/\s+/g, " ")
		.trim();
}

function resolveFallbackAssessmentStatus(params: {
	proficiency: ProficiencyLevel;
	estimate: number | null;
	questionNumbers: readonly number[];
	answeredQuestionNumbers: readonly number[];
}): DiagnosticSkillAssessmentStatus {
	if (
		params.proficiency !== "not_assessed" &&
		params.estimate !== null &&
		params.answeredQuestionNumbers.length > 0
	) {
		return "assessed";
	}
	if (params.questionNumbers.length === 0) {
		return "outside_test_coverage";
	}
	if (params.answeredQuestionNumbers.length === 0) {
		return "skipped";
	}
	return "insufficient_evidence";
}

function resolveFallbackUnassessedReason(params: {
	assessmentStatus: DiagnosticSkillAssessmentStatus;
	questionNumbers: readonly number[];
	answeredQuestionNumbers: readonly number[];
	unassessedQuestionNumbers: readonly number[];
}): string | null {
	switch (params.assessmentStatus) {
		case "assessed":
			return null;
		case "outside_test_coverage":
			return "This area wasn't covered in your initial Skill Test.";
		case "skipped": {
			const count =
				params.unassessedQuestionNumbers.length > 0
					? params.unassessedQuestionNumbers.length
					: params.questionNumbers.length;
			return count === 1
				? "You skipped the question for this area."
				: `You skipped all ${count} questions for this area.`;
		}
		case "insufficient_evidence":
			return params.answeredQuestionNumbers.length <= 1
				? "Your answer didn't provide enough assessment evidence to estimate a level yet."
				: "Your answers didn't provide enough assessment evidence to estimate a level yet.";
	}
}

function deriveFallbackKeyTopicsFromHierarchy(
	hierarchy: DiagnosticSkillHierarchyItem | null,
): string[] {
	if (!hierarchy) return [];
	const candidates: string[] = [];
	for (const topic of hierarchy.topics) {
		for (const concept of topic.concepts) {
			const clean = unescapeText(concept.name);
			if (clean) candidates.push(clean);
		}
		if (topic.concepts.length === 0 && !/—\s*Core Chapter$/i.test(topic.name)) {
			const clean = unescapeText(topic.name);
			if (clean) candidates.push(clean);
		}
	}
	return dedupeStrings(candidates).slice(0, 4);
}

function deriveFallbackSkillFeedback(params: {
	assessmentStatus: DiagnosticSkillAssessmentStatus;
	proficiency: ProficiencyLevel;
	areaId: string;
	skillId: string;
	questionNumbers: readonly number[];
	reportFeedback: readonly DiagnosticQuestionFeedback[];
}): string | null {
	if (params.assessmentStatus !== "assessed") {
		return null;
	}
	const areaKey = normalizeKey(params.areaId);
	const questionSet = new Set(params.questionNumbers);
	const matching = params.reportFeedback.filter(
		(fb) =>
			fb.status === "assessed" &&
			(normalizeKey(fb.areaId) === areaKey ||
				(fb.skillNodeId && fb.skillNodeId === params.skillId) ||
				questionSet.has(fb.questionNumber)),
	);

	for (const fb of matching) {
		const note =
			params.proficiency === "proficient"
				? fb.strengthNote?.trim()
				: fb.improvementNote?.trim();
		if (
			note &&
			!UNASSESSED_STRENGTH_NOTE_PATTERN.test(note) &&
			!isPlaceholderFinding({ headline: fb.topic, detail: note })
		) {
			return note;
		}
	}

	const explained = dedupeStrings(
		matching.flatMap((fb) => fb.correctlyExplained),
	).slice(0, 2);
	const missing = dedupeStrings(
		matching.flatMap((fb) => fb.missingOrIncorrect),
	).slice(0, 2);

	if (params.proficiency === "proficient") {
		if (explained.length > 0) {
			return `You clearly explained ${explained.join(" and ")}.`;
		}
		return "Your answer showed solid foundational understanding in this area.";
	}

	if (missing.length > 0) {
		return `Your answer didn't yet cover ${missing.join(" or ")}.`;
	}
	if (explained.length > 0) {
		return `You covered ${explained.join(" and ")}, with room to strengthen key details.`;
	}
	return params.proficiency === "developing"
		? "Your answer showed early familiarity, with room to strengthen key concepts in this area."
		: "Your answer showed key gaps in core concepts for this area.";
}

function resolveEvaluationMethod(generator: SkillGapReport["generator"]): {
	label: "AI-assisted evaluation" | "Automated evaluation";
	description: string;
} {
	if (generator === "live_ai") {
		return {
			label: "AI-assisted evaluation",
			description:
				"Your submitted responses were reviewed with AI-assisted evaluation against your Career Track criteria.",
		};
	}
	if (generator === "dev_deterministic_adapter") {
		return {
			label: "Automated evaluation",
			description:
				"Your submitted responses were evaluated using an automated rule-based check rather than live AI.",
		};
	}
	return {
		label: "Automated evaluation",
		description:
			"Detailed evaluation mode information was not recorded for this attempt.",
	};
}

function resolveCvDetails(
	cv: GetDiagnosticCvResult | null | undefined,
	reportCvAsset: SkillGapReport["cvAsset"],
	sourceFile?: SkillGapReport["cvComparison"] extends infer C
		? C extends { sourceFile?: infer S }
			? S
			: never
		: never,
): UnifiedAssessmentDetails["cvStatus"] {
	const currentCv = cv?.cv ?? null;

	if (currentCv) {
		const isExpired = Boolean(currentCv.isExpired);
		const extractionStatus: "extracted" | "unavailable" | "unknown" =
			cv?.extractedPlainTextCached === true ||
			currentCv.extractionStatus === "extracted"
				? "extracted"
				: cv?.extractedPlainTextCached === false ||
						currentCv.extractionStatus === "unavailable"
					? "unavailable"
					: "unknown";

		const note = isExpired
			? "Your previously uploaded CV has expired. Temporary CV files are automatically deleted after their retention period."
			: extractionStatus === "extracted"
				? "Your uploaded CV text was extracted and redacted for diagnostic context. Standalone CV review belongs to CV Studio."
				: extractionStatus === "unavailable"
					? "Your CV file was uploaded, but readable text could not be extracted. Only your Skill Test answers determine skill levels."
					: "Your CV file is attached to this enrollment. Standalone CV review belongs to CV Studio.";

		return {
			hasCurrentCv: true,
			fileName: currentCv.fileName,
			isExpired,
			expiresAt: currentCv.expiresAt,
			extractionStatus,
			note,
		};
	}

	if (reportCvAsset) {
		const extractionStatus: "extracted" | "unavailable" | "unknown" =
			reportCvAsset.extractionStatus === "extracted"
				? "extracted"
				: reportCvAsset.extractionStatus === "unavailable"
					? "unavailable"
					: "unknown";
		return {
			hasCurrentCv: true,
			fileName: reportCvAsset.fileName,
			isExpired: Boolean(
				reportCvAsset.expiresAt &&
					Date.parse(reportCvAsset.expiresAt) <= Date.now(),
			),
			expiresAt: reportCvAsset.expiresAt,
			extractionStatus,
			note:
				extractionStatus === "unavailable"
					? "Readable text could not be extracted from your CV. Only your Skill Test answers determine skill levels."
					: "CV metadata is attached to this enrollment. Standalone CV review belongs to CV Studio.",
		};
	}

	if (sourceFile?.fileName) {
		const extractionStatus: "extracted" | "unavailable" | "unknown" =
			sourceFile.extractionStatus === "extracted"
				? "extracted"
				: sourceFile.extractionStatus === "unavailable"
					? "unavailable"
					: "unknown";
		const isExpired = sourceFile.expiresAt
			? Date.parse(sourceFile.expiresAt) <= Date.now()
			: true;
		return {
			hasCurrentCv: true,
			fileName: sourceFile.fileName,
			isExpired,
			expiresAt: sourceFile.expiresAt ?? null,
			extractionStatus,
			note: isExpired
				? "Your previously uploaded CV has expired. Temporary CV files are automatically deleted after their retention period."
				: "CV metadata is attached to this enrollment. Standalone CV review belongs to CV Studio.",
		};
	}

	return {
		hasCurrentCv: false,
		fileName: null,
		isExpired: false,
		expiresAt: null,
		extractionStatus: "unknown",
		note: "No CV file is currently attached to your enrollment. Standalone CV review belongs to CV Studio.",
	};
}

function resolveCvComparison(
	report: SkillGapReport,
	cvDetails: UnifiedAssessmentDetails["cvStatus"],
): DiagnosticCvComparison {
	if (report.cvComparison) {
		return report.cvComparison;
	}
	if (cvDetails.extractionStatus === "unavailable") {
		return {
			status: "cv_text_unavailable",
			cvTextExtracted: false,
			cvUsedInAnalysis: false,
			items: [],
			note: "Readable text could not be extracted from your uploaded CV. Your Skill Test answers still determine your skill levels.",
		};
	}
	return {
		status: "legacy_unconfirmed",
		cvTextExtracted: cvDetails.extractionStatus === "extracted" ? true : null,
		cvUsedInAnalysis: null,
		items: [],
		note: "This report does not confirm whether your CV text was used during evaluation.",
	};
}

export function buildUnifiedDiagnosticResults(
	input: BuildUnifiedDiagnosticResultsInput,
): UnifiedDiagnosticResultsViewModel {
	const { report, skillMap, priorities, session, cv, nextPreparationAction } =
		input;

	// 1. Strict enrollment + attempt + report identifier isolation
	const validSkillMap =
		skillMap &&
		skillMap.enrollmentId === report.enrollmentId &&
		(!skillMap.attemptId || skillMap.attemptId === report.attemptId)
			? skillMap
			: null;

	const validPriorities =
		priorities &&
		priorities.enrollmentId === report.enrollmentId &&
		priorities.attemptId === report.attemptId &&
		priorities.reportId === report.id
			? priorities
			: null;

	const validSession =
		session?.attempt &&
		session.attempt.enrollmentId === report.enrollmentId &&
		session.attempt.id === report.attemptId
			? session
			: null;

	// 2. Authoritative counts (preferring /priorities when recovered, falling back to /report)
	const totalQuestions = Math.max(
		validPriorities?.totalQuestions ?? 0,
		report.totalQuestions,
		report.questionFeedback?.length ?? 0,
	);
	const answeredCount =
		validPriorities?.answeredCount !== undefined
			? validPriorities.answeredCount
			: report.answeredCount;
	const skippedCount = Math.max(0, totalQuestions - answeredCount);

	// 3. Authoritative skill coverage nodes (preserving read-time recovery beyond 6 nodes)
	const rawSkillNodes: InitialSkillMapNode[] =
		validSkillMap && validSkillMap.skillMapNodes.length > 0
			? validSkillMap.skillMapNodes
			: report.skillMapNodes;

	const hierarchyList = validSkillMap?.hierarchy ?? [];
	const hierarchyBySkillId = new Map<string, DiagnosticSkillHierarchyItem>(
		hierarchyList.map((item) => [item.skillNodeId, item]),
	);
	const hierarchyBySlug = new Map<string, DiagnosticSkillHierarchyItem>(
		hierarchyList.map((item) => [normalizeKey(item.slug), item]),
	);
	const hierarchyByName = new Map<string, DiagnosticSkillHierarchyItem>(
		hierarchyList.map((item) => [normalizeKey(item.name), item]),
	);

	const reportFeedbackList: DiagnosticQuestionFeedback[] =
		report.questionFeedback ?? [];

	const skillCoverageRows: UnifiedSkillCoverageRow[] = rawSkillNodes.map(
		(node) => {
			const matchedHierarchy =
				hierarchyBySkillId.get(node.skillId) ??
				hierarchyBySlug.get(normalizeKey(node.areaId)) ??
				hierarchyByName.get(normalizeKey(node.title)) ??
				null;

			const answeredQuestionNumbers = [
				...(node.answeredQuestionNumbers ?? []),
			].sort((a, b) => a - b);
			const unassessedQuestionNumbers = [
				...(node.unassessedQuestionNumbers ?? []),
			].sort((a, b) => a - b);
			const questionNumbers =
				node.questionNumbers && node.questionNumbers.length > 0
					? [...node.questionNumbers].sort((a, b) => a - b)
					: Array.from(
							new Set([
								...answeredQuestionNumbers,
								...unassessedQuestionNumbers,
							]),
						).sort((a, b) => a - b);

			const clampedProficiency: ProficiencyLevel =
				node.estimate === null && answeredQuestionNumbers.length === 0
					? "not_assessed"
					: clampDiagnosticProficiency(node.proficiency);

			const assessmentStatus: DiagnosticSkillAssessmentStatus =
				node.assessmentStatus ??
				resolveFallbackAssessmentStatus({
					proficiency: clampedProficiency,
					estimate: node.estimate,
					questionNumbers,
					answeredQuestionNumbers,
				});

			const effectiveProficiency: ProficiencyLevel =
				assessmentStatus === "assessed" ? clampedProficiency : "not_assessed";

			const cleanTitle = unescapeText(node.title) || node.title;
			const displayName = unescapeText(node.displayName) || cleanTitle;
			const description = unescapeText(node.description) || null;
			const keyTopics =
				node.keyTopics && node.keyTopics.length > 0
					? dedupeStrings(node.keyTopics.map(unescapeText))
					: deriveFallbackKeyTopicsFromHierarchy(matchedHierarchy);

			const feedback =
				assessmentStatus === "assessed"
					? unescapeText(node.feedback) ||
						deriveFallbackSkillFeedback({
							assessmentStatus,
							proficiency: effectiveProficiency,
							areaId: node.areaId,
							skillId: node.skillId,
							questionNumbers,
							reportFeedback: reportFeedbackList,
						})
					: null;

			const unassessedReason =
				assessmentStatus === "assessed"
					? null
					: unescapeText(node.unassessedReason) ||
						resolveFallbackUnassessedReason({
							assessmentStatus,
							questionNumbers,
							answeredQuestionNumbers,
							unassessedQuestionNumbers,
						});

			return {
				areaId: node.areaId,
				skillId: node.skillId,
				title: cleanTitle,
				displayName,
				description,
				keyTopics,
				proficiency: effectiveProficiency,
				assessmentStatus,
				feedback,
				unassessedReason,
				questionNumbers,
				answeredQuestionNumbers,
				unassessedQuestionNumbers,
				totalQuestions: questionNumbers.length,
				answeredQuestions: answeredQuestionNumbers.length,
				isMustHave: Boolean(node.isMustHave || matchedHierarchy?.isMustHave),
				hierarchy: matchedHierarchy,
			};
		},
	);

	const assessedAreasCount = skillCoverageRows.filter(
		(row) => row.assessmentStatus === "assessed",
	).length;
	const totalAreasCount = skillCoverageRows.length;
	const unassessedAreasCount = Math.max(
		0,
		totalAreasCount - assessedAreasCount,
	);
	const coveredAreasCount =
		typeof validSkillMap?.summary.coveredAreasCount === "number"
			? validSkillMap.summary.coveredAreasCount
			: skillCoverageRows.filter((row) => row.totalQuestions > 0).length;

	const areaById = new Map<string, UnifiedSkillCoverageRow>(
		skillCoverageRows.map((row) => [normalizeKey(row.areaId), row]),
	);
	const areaBySkillId = new Map<string, UnifiedSkillCoverageRow>();
	for (const row of skillCoverageRows) {
		if (row.skillId && !areaBySkillId.has(row.skillId)) {
			areaBySkillId.set(row.skillId, row);
		}
	}

	// 4. Question-by-question feedback (all questions including Q7, Q8+)
	const sessionQuestionById = new Map(
		(validSession?.assessment.questions ?? []).map((q) => [q.id, q]),
	);
	const sessionResponses = validSession?.attempt?.responses ?? {};

	const feedbackList: DiagnosticQuestionFeedback[] = [
		...(report.questionFeedback ?? []),
	].sort((a, b) => a.questionNumber - b.questionNumber);

	const questionItems: UnifiedQuestionFeedbackItem[] = feedbackList.map(
		(fb) => {
			const sessionQuestion = sessionQuestionById.get(fb.questionId);
			const sessionResponse = sessionResponses[fb.questionId];
			let submittedAnswer: string | null = null;
			if (sessionResponse) {
				if (sessionResponse.type === "text" && sessionResponse.text.trim()) {
					submittedAnswer = sessionResponse.text.trim();
				} else if (
					sessionResponse.type === "single_choice" &&
					sessionResponse.optionId.trim()
				) {
					submittedAnswer = sessionResponse.optionId.trim();
				}
			}

			const matchedArea =
				areaById.get(normalizeKey(fb.areaId)) ??
				(fb.skillNodeId ? areaBySkillId.get(fb.skillNodeId) : undefined);

			const isUnassessed = fb.status === "unassessed";
			const cleanedStrengthNote =
				!isUnassessed &&
				fb.strengthNote &&
				!UNASSESSED_STRENGTH_NOTE_PATTERN.test(fb.strengthNote.trim())
					? fb.strengthNote.trim()
					: null;

			return {
				questionNumber: fb.questionNumber,
				questionId: fb.questionId,
				topic: fb.topic,
				areaId: fb.areaId,
				areaTitle: matchedArea?.title ?? null,
				status: fb.status,
				prompt: sessionQuestion?.prompt ?? null,
				scenario: sessionQuestion?.scenario ?? null,
				code: sessionQuestion?.code ?? null,
				submittedAnswer,
				correctlyExplained: isUnassessed ? [] : fb.correctlyExplained,
				missingOrIncorrect: isUnassessed ? [] : fb.missingOrIncorrect,
				strengthNote: cleanedStrengthNote,
				improvementNote: isUnassessed
					? null
					: fb.improvementNote?.trim() || null,
				communicationNote: isUnassessed
					? null
					: fb.communicationNote?.trim() || null,
				skippedMessage: isUnassessed
					? "Not assessed — this question was skipped."
					: null,
			};
		},
	);

	const assessedQuestions = questionItems.filter(
		(item) => item.status === "assessed",
	);
	const assessedQuestionNumberSet = new Set(
		assessedQuestions.map((item) => item.questionNumber),
	);

	// 5. Section 02 — Your Strengths (prefer backend-synthesized strengthItems; fall back cleanly for legacy reports)
	const hasAuthoritativeStrengthItems = Array.isArray(
		report.findings?.strengthItems,
	);
	let strengthItems: UnifiedStrengthItem[] = [];

	if (hasAuthoritativeStrengthItems && answeredCount > 0) {
		const seenTitles = new Set<string>();
		for (const [idx, item] of (report.findings.strengthItems ?? []).entries()) {
			const title = item.title.trim();
			const detail = item.detail.trim();
			if (
				!title ||
				!detail ||
				isPlaceholderFinding({ headline: title, detail })
			) {
				continue;
			}
			const key = normalizeKey(title);
			if (seenTitles.has(key)) continue;
			seenTitles.add(key);
			strengthItems.push({
				id: `strength-item-${idx}-${key}`,
				title,
				detail,
				explainedPoints: [],
				questionNumbers: (item.questionNumbers ?? []).filter(
					(num) =>
						assessedQuestionNumberSet.size === 0 ||
						assessedQuestionNumberSet.has(num),
				),
			});
		}
	} else if (answeredCount > 0) {
		const strengthsByKey = new Map<
			string,
			{
				title: string;
				notes: string[];
				explainedPoints: string[];
				questionNumbers: Set<number>;
			}
		>();

		for (const item of assessedQuestions) {
			const hasEvidence =
				item.correctlyExplained.length > 0 ||
				(Boolean(item.strengthNote) &&
					!isPlaceholderFinding({
						headline: item.topic,
						detail: item.strengthNote ?? "",
					}));
			if (!hasEvidence) continue;

			const key = normalizeKey(item.areaTitle || item.topic || item.areaId);
			const title = item.areaTitle || item.topic;
			const existing = strengthsByKey.get(key);
			if (existing) {
				if (item.strengthNote) existing.notes.push(item.strengthNote);
				existing.explainedPoints.push(...item.correctlyExplained);
				existing.questionNumbers.add(item.questionNumber);
			} else {
				strengthsByKey.set(key, {
					title,
					notes: item.strengthNote ? [item.strengthNote] : [],
					explainedPoints: [...item.correctlyExplained],
					questionNumbers: new Set([item.questionNumber]),
				});
			}
		}

		strengthItems = Array.from(strengthsByKey.entries()).map(
			([key, bucket]) => {
				const explainedPoints = dedupeStrings(bucket.explainedPoints);
				const notes = dedupeStrings(bucket.notes);
				const detail =
					notes[0] ??
					(explainedPoints.length > 0
						? `You correctly explained ${explainedPoints.slice(0, 3).join(", ")}.`
						: "");
				return {
					id: `strength-${key}`,
					title: bucket.title,
					detail,
					explainedPoints,
					questionNumbers: Array.from(bucket.questionNumbers).sort(
						(a, b) => a - b,
					),
				};
			},
		);
	}

	const rawStrengthFinding = report.findings?.strengths;
	const validStrengthFinding =
		answeredCount > 0 && !isPlaceholderFinding(rawStrengthFinding)
			? {
					...rawStrengthFinding,
					questionNumbers: (rawStrengthFinding.questionNumbers ?? []).filter(
						(num) =>
							assessedQuestionNumberSet.size === 0 ||
							assessedQuestionNumberSet.has(num),
					),
				}
			: null;

	// Legacy fallback only when backend did not supply authoritative `strengthItems`
	if (
		!hasAuthoritativeStrengthItems &&
		strengthItems.length === 0 &&
		validStrengthFinding
	) {
		strengthItems.push({
			id: "strength-finding",
			title: validStrengthFinding.headline,
			detail: validStrengthFinding.detail,
			explainedPoints: [],
			questionNumbers: validStrengthFinding.questionNumbers ?? [],
		});
	}

	const strengthsEmptyMessage =
		answeredCount === 0
			? "No strengths were identified because no questions were answered in this Skill Test."
			: "Not enough evidence yet to identify clear technical strengths from your submitted answers.";

	// 6. Section 03 — Areas to Improve (authoritative /priorities + unmatched findings + communication)
	const rawPriorities = validPriorities
		? validPriorities.priorities
		: report.priorities;

	let emptyReason: DiagnosticPriorityEmptyReason;
	if (rawPriorities.length > 0) {
		emptyReason = "none";
	} else if (
		validPriorities?.emptyReason &&
		validPriorities.emptyReason !== "none"
	) {
		emptyReason = validPriorities.emptyReason;
	} else if (answeredCount <= 0) {
		emptyReason = "no_answers";
	} else {
		// Conservative fallback when /priorities is unavailable or inconsistent:
		// never infer zero answers and never assume proficiency without proof.
		emptyReason = "no_rankable_evidence";
	}

	const improvementItems: UnifiedImprovementItem[] = rawPriorities.map(
		(priority, index) => {
			const matchedNode =
				(priority.skillId ? areaBySkillId.get(priority.skillId) : undefined) ??
				(priority.areaId
					? areaById.get(normalizeKey(priority.areaId))
					: undefined);

			const rawQuestionNums = (priority.questionNumbers ?? []).filter(
				(num) =>
					assessedQuestionNumberSet.size === 0 ||
					assessedQuestionNumberSet.has(num),
			);
			const supportingFeedback = assessedQuestions.filter(
				(fb) =>
					rawQuestionNums.includes(fb.questionNumber) ||
					(priority.areaId &&
						normalizeKey(fb.areaId) === normalizeKey(priority.areaId)),
			);

			const missingPoints = dedupeStrings(
				supportingFeedback.flatMap((fb) => fb.missingOrIncorrect),
			);
			const questionNumbers = Array.from(
				new Set(
					rawQuestionNums.length > 0
						? rawQuestionNums
						: supportingFeedback.map((fb) => fb.questionNumber),
				),
			).sort((a, b) => a - b);

			const mappedProficiency =
				matchedNode && matchedNode.proficiency !== "not_assessed"
					? matchedNode.proficiency
					: null;

			return {
				id: priority.id,
				rank: priority.rank ?? index + 1,
				skillId: priority.skillId,
				areaId: priority.areaId ?? matchedNode?.areaId ?? "",
				title: priority.title,
				proficiency: mappedProficiency,
				isMustHave: Boolean(priority.isMustHave || matchedNode?.isMustHave),
				whatToImprove: priority.whatToImprove,
				missingPoints,
				whyItMatters: priority.whyItMatters,
				practiceNext: priority.practiceNext,
				questionNumbers,
			};
		},
	);

	// Synthesized backend skillGapItems (when provided by v2.2+ analysis or mapper)
	const hasAuthoritativeSkillGapItems = Array.isArray(
		report.findings?.skillGapItems,
	);
	const synthesizedSkillGapItems: UnifiedSkillGapItem[] = [];
	if (answeredCount > 0 && hasAuthoritativeSkillGapItems) {
		const seenGapTitles = new Set<string>();
		for (const [idx, item] of (report.findings.skillGapItems ?? []).entries()) {
			const title = item.title.trim();
			const detail = item.detail.trim();
			if (
				!title ||
				!detail ||
				isPlaceholderFinding({ headline: title, detail })
			) {
				continue;
			}
			const key = normalizeKey(title);
			if (seenGapTitles.has(key)) continue;
			seenGapTitles.add(key);
			synthesizedSkillGapItems.push({
				id: `skill-gap-item-${idx}-${key}`,
				title,
				detail,
				...(item.category ? { category: item.category } : {}),
				questionNumbers: (item.questionNumbers ?? []).filter(
					(num) =>
						assessedQuestionNumberSet.size === 0 ||
						assessedQuestionNumberSet.has(num),
				),
			});
		}
	}

	// Preserve genuine non-placeholder findings that were not already represented in ranked priorities
	const coveredPriorityQuestions = new Set(
		improvementItems.flatMap((item) => item.questionNumbers),
	);
	const coveredPriorityTitles = new Set(
		improvementItems.map((item) => normalizeKey(item.title)),
	);
	const additionalObservations: UnifiedAdditionalObservation[] = [];

	const candidateFindings: Array<{
		kind: "needs_improvement" | "missing_concept";
		finding: SkillGapFinding | undefined;
	}> = [
		{ kind: "needs_improvement", finding: report.findings?.needsImprovement },
		{ kind: "missing_concept", finding: report.findings?.missingConcept },
	];

	for (const { kind, finding } of candidateFindings) {
		if (answeredCount <= 0 || !finding || isPlaceholderFinding(finding)) {
			continue;
		}
		const findingNums = (finding.questionNumbers ?? []).filter(
			(num) =>
				assessedQuestionNumberSet.size === 0 ||
				assessedQuestionNumberSet.has(num),
		);
		const alreadyCoveredByQuestions =
			findingNums.length > 0 &&
			findingNums.every((num) => coveredPriorityQuestions.has(num));
		const alreadyCoveredByTitle = coveredPriorityTitles.has(
			normalizeKey(finding.headline),
		);
		if (alreadyCoveredByQuestions || alreadyCoveredByTitle) {
			continue;
		}
		additionalObservations.push({
			kind,
			label: finding.label,
			headline: finding.headline,
			detail: finding.detail,
			questionNumbers: findingNums,
		});
	}

	// Written communication feedback: include ONLY when supported by submitted written responses
	const questionCommunicationNotes = assessedQuestions
		.filter((item) => Boolean(item.communicationNote))
		.map((item) => ({
			questionNumber: item.questionNumber,
			note: item.communicationNote as string,
		}));

	const hasSessionWrittenResponse = validSession
		? Object.values(sessionResponses).some(
				(resp) => resp.type === "text" && resp.text.trim().length > 0,
			)
		: null;

	const rawCommFinding = report.findings?.communication;
	const commFindingValid =
		answeredCount > 0 &&
		rawCommFinding &&
		!isPlaceholderFinding(rawCommFinding);
	const commFindingNumbers = (rawCommFinding?.questionNumbers ?? []).filter(
		(num) =>
			assessedQuestionNumberSet.size === 0 ||
			assessedQuestionNumberSet.has(num),
	);

	// If session explicitly tells us zero written responses were submitted, suppress communication feedback
	const supportsWrittenCommunication =
		hasSessionWrittenResponse === false
			? false
			: questionCommunicationNotes.length > 0 ||
				hasSessionWrittenResponse === true ||
				(commFindingValid && commFindingNumbers.length > 0);

	const communication: UnifiedCommunicationFeedback | null =
		supportsWrittenCommunication &&
		(commFindingValid || questionCommunicationNotes.length > 0)
			? {
					headline: commFindingValid
						? rawCommFinding.headline
						: "Written explanation clarity",
					detail: commFindingValid
						? rawCommFinding.detail
						: (questionCommunicationNotes[0]?.note ?? ""),
					questionNumbers:
						commFindingNumbers.length > 0
							? commFindingNumbers
							: questionCommunicationNotes.map((n) => n.questionNumber),
					questionNotes: questionCommunicationNotes,
				}
			: null;

	const baseUnassessedAreas = validPriorities
		? validPriorities.unassessedAreas
		: report.unassessedAreas;
	const recoveredUnassessedAreas: UnassessedAreaNotice[] = skillCoverageRows
		.filter(
			(row) =>
				row.answeredQuestions === 0 && row.unassessedQuestionNumbers.length > 0,
		)
		.map((row) => ({
			areaId: row.areaId,
			areaTitle: row.title,
			skillNodeId: row.skillId,
			questionNumbers: row.unassessedQuestionNumbers,
		}));

	const unassessedByKey = new Map<string, UnassessedAreaNotice>();
	for (const area of [...baseUnassessedAreas, ...recoveredUnassessedAreas]) {
		const key = normalizeKey(area.areaId);
		if (!key || unassessedByKey.has(key)) continue;
		unassessedByKey.set(key, area);
	}
	const unassessedAreas = Array.from(unassessedByKey.values());

	const unassessedRankingNote = validPriorities
		? validPriorities.unassessedRankingNote
		: report.unassessedRankingNote;

	// 7. Assessment details, CV comparison & incomplete evaluation detection
	const evalMethod = resolveEvaluationMethod(report.generator);
	const cvDetails = resolveCvDetails(
		cv,
		report.cvAsset,
		report.cvComparison?.sourceFile,
	);
	const cvComparison = resolveCvComparison(report, cvDetails);

	const answeredInSkillMap = new Set<number>(
		skillCoverageRows.flatMap((row) => row.answeredQuestionNumbers),
	);
	const detectedMissing = new Set<number>(
		report.missingEvaluationQuestionNumbers ?? [],
	);
	for (const item of questionItems) {
		if (item.status !== "unassessed") continue;
		if (
			answeredInSkillMap.has(item.questionNumber) ||
			item.submittedAnswer !== null
		) {
			detectedMissing.add(item.questionNumber);
		}
	}
	const missingEvaluationQuestionNumbers = Array.from(detectedMissing).sort(
		(a, b) => a - b,
	);
	const retryEligible = Boolean(
		report.retryEligible || missingEvaluationQuestionNumbers.length > 0,
	);

	const disclaimer =
		validSkillMap?.disclaimer || report.disclaimer || DEFAULT_DISCLAIMER;
	const overviewSummary =
		report.summary.trim() ||
		(answeredCount === 0
			? "No answers were submitted, so no skills were assessed yet."
			: `Evaluated ${answeredCount} of ${totalQuestions} questions across ${assessedAreasCount} of ${totalAreasCount} skill areas.`);

	return {
		enrollmentId: report.enrollmentId,
		attemptId: report.attemptId,
		reportId: report.id,
		overview: {
			careerTrackTitle:
				validSkillMap?.careerTrack.title || report.careerTrackTitle,
			careerTrackIcon:
				validSkillMap?.careerTrack.icon ?? report.careerTrackIcon,
			completedAt:
				report.completedAt ?? report.submittedAt ?? report.generatedAt,
			answeredCount,
			skippedCount,
			totalQuestions,
			assessedAreasCount,
			totalAreasCount,
			summary: overviewSummary,
			disclaimer,
		},
		strengths: {
			summaryFinding:
				validStrengthFinding &&
				strengthItems.length > 0 &&
				strengthItems[0]?.id !== "strength-finding"
					? validStrengthFinding
					: null,
			items: strengthItems,
			emptyMessage: strengthsEmptyMessage,
		},
		areasToImprove: {
			items: improvementItems,
			skillGapItems: synthesizedSkillGapItems,
			hasAuthoritativeSkillGapItems,
			emptyReason,
			emptyMessage: getPriorityEmptyStateMessage(emptyReason),
			unassessedAreas,
			unassessedRankingNote,
			additionalObservations,
			communication,
		},
		skillCoverage: {
			rows: skillCoverageRows,
			assessedAreasCount,
			totalAreasCount,
			unassessedAreasCount,
			coveredAreasCount,
			unassessedReportNote: report.unassessedReportNote,
			disclaimer,
		},
		questionFeedback: {
			items: questionItems,
			hasQuestionText: questionItems.some((item) => item.prompt !== null),
			hasSubmittedAnswers: questionItems.some(
				(item) => item.submittedAnswer !== null,
			),
		},
		assessmentDetails: {
			careerTrackTitle:
				validSkillMap?.careerTrack.title || report.careerTrackTitle,
			packVersion:
				validSkillMap?.careerTrack.packVersion ??
				validPriorities?.careerTrack.packVersion ??
				report.packVersion ??
				null,
			completedAt: report.completedAt,
			submittedAt: report.submittedAt ?? null,
			answeredCount,
			skippedCount,
			totalQuestions,
			assessedAreasCount,
			totalAreasCount,
			evaluationMethodLabel: evalMethod.label,
			evaluationMethodDescription: evalMethod.description,
			cvStatus: cvDetails,
			disclaimer,
			isProfessionallyVerified: false,
		},
		cvComparison,
		incompleteReport: {
			missingEvaluationQuestionNumbers,
			retryEligible,
		},
		nextStep: {
			action: nextPreparationAction ?? null,
			recommendedJourney: report.recommendedJourney ?? null,
			readinessBaseline: report.readinessBaseline ?? null,
		},
		dataIntegrity: {
			usedDedicatedSkillMap: Boolean(validSkillMap),
			usedDedicatedPriorities: Boolean(validPriorities),
			usedMatchingSession: Boolean(validSession),
		},
	};
}

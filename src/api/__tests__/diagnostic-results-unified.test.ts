import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { diagnosticClient } from "@/api/clients/learner/diagnostic.client";
import {
	type BackendDiagnosticPrioritiesResponse,
	type BackendDiagnosticSkillMapResponse,
	type BackendMappedDiagnosticReport,
	type DiagnosticPrioritiesView,
	type DiagnosticSession,
	type DiagnosticSkillMapView,
	mapBackendDiagnosticPriorities,
	mapBackendDiagnosticReport,
	mapBackendDiagnosticSkillMap,
	type SkillGapReport,
} from "@/api/contracts/learner/diagnostic";
import type { GetDiagnosticCvResult } from "@/api/contracts/learner/enrollment";
import type {
	DiagnosticSummaryDto,
	NextPreparationActionDto,
} from "@/api/contracts/learner/learner";
import { setHttpClientFetchForTests } from "@/api/http-client";
import { buildCompletedDiagnosticHighlightsFromSummary } from "@/features/career-tracks/lib/completed-results";
import {
	buildCvCardSummary,
	buildCvOverviewPresentation,
	buildOverviewHeadline,
	buildOverviewSubtitle,
	buildSkillGapItems,
	buildSkillMapSheetSubtitle,
	buildSkillMapUnassessedSummaryNote,
	formatCvDetailsAccordionTitle,
	getCvComparisonTestBadge,
	getSkillMapBadge,
	getSkillMapLevelIndicator,
	selectRepresentativeAssessedSkills,
	sortSkillCoverageForPreview,
} from "@/features/learner/diagnose/lib/results-presentation";
import {
	buildUnifiedDiagnosticResults,
	getPriorityEmptyStateMessage,
	resolveDiagnosticDeepLink,
} from "@/features/learner/diagnose/lib/unified-results";
import {
	CV_EXTRACTION_MESSAGES,
	getCvExtractionFeedbackMessage,
} from "@/lib/cv-validation";

const BASE_URL = "http://localhost:5000";
const ENROLLMENT_ID = "77777777-7777-4777-8777-777777777777";
const OTHER_ENROLLMENT_ID = "99999999-9999-4999-8999-999999999999";
const TRACK_ID = "11111111-1111-4111-8111-111111111111";
const PACK_ID = "22222222-2222-4222-8222-222222222222";
const ATTEMPT_ID = "44444444-4444-4444-8444-444444444444";
const OTHER_ATTEMPT_ID = "45555555-5555-4555-8555-555555555555";
const REPORT_ID = "55555555-5555-4555-8555-555555555555";

const SKILL_IDS = Array.from(
	{ length: 8 },
	(_, idx) => `66666666-6666-4666-8666-00000000000${idx + 1}`,
);

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function makeBaseReport(
	overrides: Partial<SkillGapReport> = {},
): SkillGapReport {
	return {
		id: REPORT_ID,
		attemptId: ATTEMPT_ID,
		enrollmentId: ENROLLMENT_ID,
		careerTrackId: TRACK_ID,
		careerTrackSlug: "backend-developer",
		careerTrackTitle: "Backend Developer",
		careerTrackIcon: "server",
		packId: PACK_ID,
		packVersion: "1.0.0",
		answeredCount: 6,
		totalQuestions: 8,
		skippedQuestionNumbers: [5, 6],
		overallScore: 78,
		completedAt: "2026-12-21T09:10:00.000Z",
		submittedAt: "2026-12-21T09:05:00.000Z",
		generatedAt: "2026-12-21T09:10:00.000Z",
		status: "initial_estimate",
		generator: "live_ai",
		disclaimer:
			"This diagnostic result is an initial baseline estimate, not a professionally verified assessment.",
		summary:
			"Strong baseline across assessed backend areas; two areas were skipped.",
		questionFeedback: [
			{
				questionNumber: 1,
				questionId: "q1",
				topic: "Runtime validation",
				skillNodeId: SKILL_IDS[0] ?? null,
				areaId: "area-1",
				status: "assessed",
				score: 85,
				correctlyExplained: ["TypeScript types erased at runtime"],
				missingOrIncorrect: [],
				strengthNote: "Clear explanation of runtime schema parsing.",
				improvementNote: null,
				communicationNote: "Concise and well-structured response.",
			},
			{
				questionNumber: 2,
				questionId: "q2",
				topic: "HTTP status codes",
				skillNodeId: SKILL_IDS[1] ?? null,
				areaId: "area-2",
				status: "assessed",
				score: 80,
				correctlyExplained: ["401 vs 403 distinction"],
				missingOrIncorrect: [],
				strengthNote: "Accurately differentiated status codes.",
				improvementNote: null,
				communicationNote: null,
			},
			{
				questionNumber: 3,
				questionId: "q3",
				topic: "Composite indexes",
				skillNodeId: SKILL_IDS[2] ?? null,
				areaId: "area-3",
				status: "assessed",
				score: 75,
				correctlyExplained: ["Leftmost-prefix rule"],
				missingOrIncorrect: [],
				strengthNote: "Correct B-Tree column ordering.",
				improvementNote: null,
				communicationNote: null,
			},
			{
				questionNumber: 4,
				questionId: "q4",
				topic: "Parameterized SQL",
				skillNodeId: SKILL_IDS[3] ?? null,
				areaId: "area-4",
				status: "assessed",
				score: 82,
				correctlyExplained: ["Parameterized queries prevent SQL injection"],
				missingOrIncorrect: [],
				strengthNote: "Identified IDOR and SQL injection cleanly.",
				improvementNote: null,
				communicationNote: null,
			},
			{
				questionNumber: 5,
				questionId: "q5",
				topic: "Caching patterns",
				skillNodeId: SKILL_IDS[4] ?? null,
				areaId: "area-5",
				status: "unassessed",
				score: null,
				correctlyExplained: [],
				missingOrIncorrect: [],
				strengthNote:
					"No response submitted, so this question was not assessed.",
				improvementNote: null,
				communicationNote: null,
			},
			{
				questionNumber: 6,
				questionId: "q6",
				topic: "Database migrations",
				skillNodeId: SKILL_IDS[5] ?? null,
				areaId: "area-6",
				status: "unassessed",
				score: null,
				correctlyExplained: [],
				missingOrIncorrect: [],
				strengthNote:
					"No response submitted, so this question was not assessed.",
				improvementNote: null,
				communicationNote: null,
			},
			{
				questionNumber: 7,
				questionId: "q7",
				topic: "Observability",
				skillNodeId: SKILL_IDS[6] ?? null,
				areaId: "area-7",
				status: "assessed",
				score: 74,
				correctlyExplained: ["Structured logging"],
				missingOrIncorrect: [],
				strengthNote: "Good correlation ID reasoning.",
				improvementNote: null,
				communicationNote: null,
			},
			{
				questionNumber: 8,
				questionId: "q8",
				topic: "Idempotent jobs",
				skillNodeId: SKILL_IDS[7] ?? null,
				areaId: "area-8",
				status: "assessed",
				score: 72,
				correctlyExplained: ["Safe retry semantics"],
				missingOrIncorrect: [],
				strengthNote: "Solid idempotency explanation.",
				improvementNote: null,
				communicationNote: null,
			},
		],
		skills: [],
		skillMapNodes: [
			{
				areaId: "area-1",
				skillId: SKILL_IDS[0] ?? "area-1",
				title: "Node.js & TypeScript",
				icon: "code",
				proficiency: "proficient",
				estimate: 85,
				questionNumbers: [1],
				answeredQuestionNumbers: [1],
				unassessedQuestionNumbers: [],
			},
			{
				areaId: "area-2",
				skillId: SKILL_IDS[1] ?? "area-2",
				title: "REST APIs",
				icon: "globe",
				proficiency: "proficient",
				estimate: 80,
				questionNumbers: [2],
				answeredQuestionNumbers: [2],
				unassessedQuestionNumbers: [],
			},
			{
				areaId: "area-3",
				skillId: SKILL_IDS[2] ?? "area-3",
				title: "PostgreSQL & SQL",
				icon: "database",
				proficiency: "proficient",
				estimate: 75,
				questionNumbers: [3],
				answeredQuestionNumbers: [3],
				unassessedQuestionNumbers: [],
			},
			{
				areaId: "area-4",
				skillId: SKILL_IDS[3] ?? "area-4",
				title: "Auth & Security",
				icon: "shield",
				proficiency: "proficient",
				estimate: 82,
				questionNumbers: [4],
				answeredQuestionNumbers: [4],
				unassessedQuestionNumbers: [],
			},
			{
				areaId: "area-5",
				skillId: SKILL_IDS[4] ?? "area-5",
				title: "Caching",
				icon: "layers",
				proficiency: "not_assessed",
				estimate: null,
				questionNumbers: [5],
				answeredQuestionNumbers: [],
				unassessedQuestionNumbers: [5],
			},
			{
				areaId: "area-6",
				skillId: SKILL_IDS[5] ?? "area-6",
				title: "Migrations",
				icon: "git-branch",
				proficiency: "not_assessed",
				estimate: null,
				questionNumbers: [6],
				answeredQuestionNumbers: [],
				unassessedQuestionNumbers: [6],
			},
		],
		findings: {
			strengths: {
				kind: "strengths",
				label: "Your strengths",
				headline: "Core backend fundamentals",
				detail: "Clear reasoning across runtime validation and API design.",
				questionNumbers: [1, 2, 4],
			},
			needsImprovement: {
				kind: "needs_improvement",
				label: "Needs improvement",
				headline: "No weakness ranking",
				detail: "Assessed answers met baseline proficiency.",
				questionNumbers: [],
			},
			missingConcept: {
				kind: "missing_concept",
				label: "Missing concept",
				headline: "No missing concepts inferred",
				detail: "No major concept gaps observed in answered questions.",
				questionNumbers: [],
			},
			communication: {
				kind: "communication",
				label: "Communication",
				headline: "Structured written explanations",
				detail: "Responses were concise and clear.",
				questionNumbers: [1, 2],
			},
		},
		unassessedAreas: [
			{
				areaId: "area-5",
				areaTitle: "Caching",
				skillNodeId: SKILL_IDS[4],
				questionNumbers: [5],
			},
			{
				areaId: "area-6",
				areaTitle: "Migrations",
				skillNodeId: SKILL_IDS[5],
				questionNumbers: [6],
			},
		],
		unassessedReportNote:
			"Caching was not assessed because question 5 was skipped; Migrations was not assessed because question 6 was skipped.",
		unassessedRankingNote:
			"Caching was left out of this ranking because question 5 was unanswered; Migrations was left out of this ranking because question 6 was unanswered.",
		strengths: [],
		weakConcepts: [],
		missingKnowledge: [],
		communication: [],
		priorities: [],
		...overrides,
	};
}

function makeSkillMap(
	overrides: Partial<DiagnosticSkillMapView> = {},
): DiagnosticSkillMapView {
	return {
		enrollmentId: ENROLLMENT_ID,
		attemptId: ATTEMPT_ID,
		careerTrack: {
			id: TRACK_ID,
			slug: "backend-developer",
			name: "Backend Developer",
			title: "Backend Developer",
			icon: "server",
			packId: PACK_ID,
			packVersion: "1.0.0",
		},
		isInitialEstimate: true,
		disclaimer:
			"This map is an initial estimate based on your Skill Test, not a professionally verified assessment.",
		verificationBoundary: {
			mentorStatus: "pending",
			isProfessionallyVerified: false,
			qualifyingProfessionalInterviews: 0,
		},
		summary: {
			overallMastery: 78,
			assessedAreasCount: 6,
			totalAreasCount: 8,
			unassessedAreasCount: 2,
		},
		skillMapNodes: [
			...makeBaseReport().skillMapNodes,
			{
				areaId: "area-7",
				skillId: SKILL_IDS[6] ?? "area-7",
				title: "Observability",
				icon: "code",
				proficiency: "proficient",
				estimate: 74,
				questionNumbers: [7],
				answeredQuestionNumbers: [7],
				unassessedQuestionNumbers: [],
			},
			{
				areaId: "area-8",
				skillId: SKILL_IDS[7] ?? "area-8",
				title: "Background Jobs",
				icon: "layers",
				proficiency: "proficient",
				estimate: 72,
				questionNumbers: [8],
				answeredQuestionNumbers: [8],
				unassessedQuestionNumbers: [],
			},
		],
		hierarchy: [
			{
				skillNodeId: SKILL_IDS[0] ?? "",
				name: "Node.js & TypeScript",
				slug: "area-1",
				weight: 20,
				isMustHave: true,
				status: "proficient",
				assessmentsCount: 1,
				checkpointPassed: false,
				requiredCheckpointTopicsCount: 1,
				passedCheckpointTopicsCount: 0,
				topics: [
					{
						topicNodeId: "t-1",
						name: "Runtime Validation",
						slug: "runtime-validation",
						isCheckpointRequired: true,
						checkpointPassed: false,
						concepts: [
							{
								conceptNodeId: "c-1",
								name: "Schema Parsing",
								slug: "schema-parsing",
							},
						],
					},
				],
			},
		],
		...overrides,
	};
}

function makePriorities(
	overrides: Partial<DiagnosticPrioritiesView> = {},
): DiagnosticPrioritiesView {
	return {
		enrollmentId: ENROLLMENT_ID,
		attemptId: ATTEMPT_ID,
		reportId: REPORT_ID,
		careerTrack: {
			id: TRACK_ID,
			slug: "backend-developer",
			title: "Backend Developer",
			packVersion: "1.0.0",
		},
		generatedAt: "2026-12-21T09:10:00.000Z",
		answeredCount: 6,
		totalQuestions: 8,
		emptyReason: "no_priority_gaps",
		priorities: [],
		unassessedAreas: makeBaseReport().unassessedAreas,
		unassessedRankingNote: makeBaseReport().unassessedRankingNote,
		returnToOverview: {
			stage: "diagnosed",
			enrollmentId: ENROLLMENT_ID,
		},
		...overrides,
	};
}

afterEach(() => {
	setHttpClientFetchForTests(null);
});

describe("Unified Diagnostic Results — Priority Empty States & Legacy Recovery", () => {
	it("handles 6/8 answers with no priority gaps without ever claiming zero answered questions", () => {
		const report = makeBaseReport();
		const skillMap = makeSkillMap();
		const priorities = makePriorities({ emptyReason: "no_priority_gaps" });

		const vm = buildUnifiedDiagnosticResults({
			report,
			skillMap,
			priorities,
		});

		assert.equal(vm.overview.answeredCount, 6);
		assert.equal(vm.overview.skippedCount, 2);
		assert.equal(vm.overview.totalQuestions, 8);
		assert.equal(vm.overview.assessedAreasCount, 6);
		assert.equal(vm.overview.totalAreasCount, 8);
		assert.equal(vm.areasToImprove.emptyReason, "no_priority_gaps");
		assert.equal(
			vm.areasToImprove.emptyMessage,
			"No priority skill gaps were identified in your assessed areas.",
		);
		assert.ok(
			!vm.areasToImprove.emptyMessage?.toLowerCase().includes("no questions"),
		);
		assert.equal(vm.areasToImprove.unassessedAreas.length, 2);
		assert.equal(vm.skillCoverage.rows.length, 8);
	});

	it("preserves legacy report recovery from dedicated /skill-map and /priorities for Q7/Q8 weaknesses", () => {
		// Legacy /report has truncated 6 nodes and empty priorities, while Q7 & Q8 had weaknesses
		const report = makeBaseReport({
			priorities: [],
			questionFeedback: [
				...(makeBaseReport().questionFeedback ?? []).slice(0, 6),
				{
					questionNumber: 7,
					questionId: "q7",
					topic: "Observability & tracing",
					skillNodeId: SKILL_IDS[6] ?? null,
					areaId: "area-7",
					status: "assessed",
					score: 35,
					correctlyExplained: [],
					missingOrIncorrect: ["Correlation IDs", "Structured metrics"],
					strengthNote: null,
					improvementNote: "Explain distributed trace propagation.",
					communicationNote: null,
				},
				{
					questionNumber: 8,
					questionId: "q8",
					topic: "Idempotent jobs",
					skillNodeId: SKILL_IDS[7] ?? null,
					areaId: "area-8",
					status: "assessed",
					score: 45,
					correctlyExplained: ["Basic retry"],
					missingOrIncorrect: ["Deduplication keys"],
					strengthNote: null,
					improvementNote: "Add idempotency key design.",
					communicationNote: null,
				},
			],
		});
		const recoveredSkillMap = makeSkillMap({
			skillMapNodes: [
				...makeBaseReport().skillMapNodes,
				{
					areaId: "area-7",
					skillId: SKILL_IDS[6] ?? "area-7",
					title: "Observability",
					icon: "code",
					proficiency: "needs_improvement",
					estimate: 35,
					questionNumbers: [7],
					answeredQuestionNumbers: [7],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "area-8",
					skillId: SKILL_IDS[7] ?? "area-8",
					title: "Background Jobs",
					icon: "layers",
					proficiency: "developing",
					estimate: 45,
					questionNumbers: [8],
					answeredQuestionNumbers: [8],
					unassessedQuestionNumbers: [],
				},
			],
		});
		const recoveredPriorities = makePriorities({
			emptyReason: "none",
			priorities: [
				{
					id: "rec-7-1",
					rank: 1,
					skillId: SKILL_IDS[6] ?? "",
					areaId: "area-7",
					title: "Observability & tracing",
					whatToImprove: "Correlation IDs; Structured metrics",
					whyItMatters: "Essential for diagnosing production issues.",
					practiceNext: "Add trace IDs to a request pipeline.",
					questionNumbers: [7],
					isMustHave: true,
				},
				{
					id: "rec-8-2",
					rank: 2,
					skillId: SKILL_IDS[7] ?? "",
					areaId: "area-8",
					title: "Idempotent jobs",
					whatToImprove: "Deduplication keys",
					whyItMatters: "Prevents duplicate side effects on retries.",
					practiceNext: "Implement an idempotent queue worker.",
					questionNumbers: [8],
					isMustHave: false,
				},
			],
		});

		const vm = buildUnifiedDiagnosticResults({
			report,
			skillMap: recoveredSkillMap,
			priorities: recoveredPriorities,
		});

		assert.equal(vm.dataIntegrity.usedDedicatedSkillMap, true);
		assert.equal(vm.dataIntegrity.usedDedicatedPriorities, true);
		assert.equal(vm.skillCoverage.rows.length, 8);
		assert.equal(vm.areasToImprove.emptyReason, "none");
		assert.equal(vm.areasToImprove.items.length, 2);
		assert.equal(vm.areasToImprove.items[0]?.title, "Observability & tracing");
		assert.equal(vm.areasToImprove.items[0]?.proficiency, "needs_improvement");
		assert.deepEqual(vm.areasToImprove.items[0]?.questionNumbers, [7]);
		assert.equal(vm.areasToImprove.items[1]?.proficiency, "developing");
		assert.deepEqual(vm.areasToImprove.items[1]?.questionNumbers, [8]);
		assert.equal(vm.questionFeedback.items.length, 8);
		assert.equal(vm.questionFeedback.items[6]?.questionNumber, 7);
		assert.equal(vm.questionFeedback.items[7]?.questionNumber, 8);
	});

	it("handles zero answered questions truthfully across all sections", () => {
		const report = makeBaseReport({
			answeredCount: 0,
			totalQuestions: 8,
			skippedQuestionNumbers: [1, 2, 3, 4, 5, 6, 7, 8],
			overallScore: null,
			questionFeedback: Array.from({ length: 8 }, (_, idx) => ({
				questionNumber: idx + 1,
				questionId: `q${idx + 1}`,
				topic: `Topic ${idx + 1}`,
				skillNodeId: SKILL_IDS[idx] ?? null,
				areaId: `area-${idx + 1}`,
				status: "unassessed" as const,
				score: null,
				correctlyExplained: [],
				missingOrIncorrect: [],
				strengthNote:
					"No response submitted, so this question was not assessed.",
				improvementNote: null,
				communicationNote: null,
			})),
			skillMapNodes: makeSkillMap().skillMapNodes.map((n) => ({
				...n,
				proficiency: "not_assessed" as const,
				estimate: null,
				answeredQuestionNumbers: [],
				unassessedQuestionNumbers: n.questionNumbers,
			})),
			findings: {
				strengths: {
					kind: "strengths",
					label: "Your strengths",
					headline: "No assessed strengths yet",
					detail: "No questions were answered.",
					questionNumbers: [],
				},
				needsImprovement: {
					kind: "needs_improvement",
					label: "Needs improvement",
					headline: "No weakness ranking",
					detail: "Unanswered questions are unassessed.",
					questionNumbers: [],
				},
				missingConcept: {
					kind: "missing_concept",
					label: "Missing concept",
					headline: "No missing concepts inferred",
					detail: "No submitted responses.",
					questionNumbers: [],
				},
				communication: {
					kind: "communication",
					label: "Communication",
					headline: "No communication review",
					detail: "No written answers submitted.",
					questionNumbers: [],
				},
			},
		});
		const priorities = makePriorities({
			answeredCount: 0,
			emptyReason: "no_answers",
			priorities: [],
		});

		const vm = buildUnifiedDiagnosticResults({ report, priorities });

		assert.equal(vm.overview.answeredCount, 0);
		assert.equal(vm.overview.skippedCount, 8);
		assert.equal(vm.strengths.items.length, 0);
		assert.equal(vm.areasToImprove.emptyReason, "no_answers");
		assert.equal(
			vm.areasToImprove.emptyMessage,
			"No questions were answered, so we couldn't identify preparation priorities.",
		);
		assert.equal(vm.areasToImprove.communication, null);
		assert.equal(
			vm.questionFeedback.items[0]?.skippedMessage,
			"Not assessed — this question was skipped.",
		);
	});

	it("handles explicit no_rankable_evidence and conservative partial-failure fallback", () => {
		const report = makeBaseReport({ priorities: [] });
		const explicit = buildUnifiedDiagnosticResults({
			report,
			priorities: makePriorities({
				emptyReason: "no_rankable_evidence",
				priorities: [],
			}),
		});
		assert.equal(explicit.areasToImprove.emptyReason, "no_rankable_evidence");
		assert.equal(
			explicit.areasToImprove.emptyMessage,
			"There isn't enough evaluation evidence to recommend specific preparation priorities.",
		);

		// Partial failure: /priorities request failed (`priorities: null`) while answeredCount = 6
		const partialFallback = buildUnifiedDiagnosticResults({
			report,
			skillMap: null,
			priorities: null,
		});
		assert.equal(partialFallback.dataIntegrity.usedDedicatedPriorities, false);
		assert.equal(
			partialFallback.areasToImprove.emptyReason,
			"no_rankable_evidence",
		);
		assert.equal(
			partialFallback.areasToImprove.emptyMessage,
			getPriorityEmptyStateMessage("no_rankable_evidence"),
		);
	});

	it("handles multiple questions per area, unassessed null estimates, and diagnostic mastery cap", () => {
		const skillMap = makeSkillMap({
			skillMapNodes: [
				{
					areaId: "rest-apis",
					skillId: SKILL_IDS[0] ?? "rest-apis",
					title: "REST APIs",
					icon: "globe",
					proficiency: "mastered", // diagnostic-only must be clamped below mastered
					estimate: 90,
					questionNumbers: [1, 2],
					answeredQuestionNumbers: [1],
					unassessedQuestionNumbers: [2],
				},
				{
					areaId: "caching",
					skillId: SKILL_IDS[1] ?? "caching",
					title: "Caching",
					icon: "layers",
					proficiency: "not_assessed",
					estimate: null,
					questionNumbers: [3, 4],
					answeredQuestionNumbers: [],
					unassessedQuestionNumbers: [3, 4],
				},
			],
		});

		const vm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({ answeredCount: 1, totalQuestions: 4 }),
			skillMap,
			priorities: makePriorities({ answeredCount: 1, totalQuestions: 4 }),
		});

		const restRow = vm.skillCoverage.rows[0];
		const cachingRow = vm.skillCoverage.rows[1];
		assert.equal(restRow?.proficiency, "proficient");
		assert.equal(restRow?.answeredQuestions, 1);
		assert.equal(restRow?.totalQuestions, 2);
		assert.deepEqual(restRow?.unassessedQuestionNumbers, [2]);
		assert.equal(cachingRow?.proficiency, "not_assessed");
		assert.equal(cachingRow?.answeredQuestions, 0);
		assert.equal(vm.skillCoverage.assessedAreasCount, 1);
		assert.equal(vm.skillCoverage.unassessedAreasCount, 1);
	});
});

describe("Unified Diagnostic Results — DTO Mapping, Isolation & Evaluation Labels", () => {
	it("maps questionFeedback, hierarchy, and priorities emptyReason while never exposing referenceExplanation", async () => {
		const backendReport: BackendMappedDiagnosticReport = {
			id: REPORT_ID,
			enrollmentId: ENROLLMENT_ID,
			attemptId: ATTEMPT_ID,
			careerTrack: {
				id: TRACK_ID,
				name: "Backend Developer",
				title: "Backend Developer",
				slug: "backend-developer",
				icon: "server",
				packId: PACK_ID,
				packVersion: "1.0.0",
			},
			status: "initial_estimate",
			isInitialEstimate: true,
			generatorMode: "dev_deterministic_adapter",
			disclaimer: "Initial estimate.",
			answeredCount: 2,
			totalQuestions: 2,
			skippedQuestionNumbers: [],
			overallScore: 70,
			summary: "Baseline summary.",
			completedAt: "2026-12-21T10:00:00.000Z",
			generatedAt: "2026-12-21T10:00:00.000Z",
			submittedAt: "2026-12-21T09:58:00.000Z",
			findings: makeBaseReport().findings,
			unassessedAreas: [],
			unassessedReportNote: null,
			unassessedRankingNote: null,
			questionFeedback: [
				{
					questionNumber: 1,
					questionId: "q1",
					topic: "Validation",
					skillNodeId: SKILL_IDS[0] ?? null,
					areaId: "area-1",
					status: "assessed",
					score: 70,
					correctlyExplained: ["Runtime parsing"],
					missingOrIncorrect: ["Mass assignment"],
					strengthNote: "Good boundary reasoning.",
					improvementNote: "Mention mass assignment.",
					communicationNote: "Clear structure.",
					referenceExplanation: "SECRET REFERENCE ANSWER MUST NOT LEAK",
				},
			],
			skills: [],
			skillMapNodes: [],
			priorities: [],
			skillGapReport: {
				strengths: [],
				weakConcepts: [],
				missingKnowledge: [],
				communicationNotes: [],
				recommendedPriorities: [],
				skillSeedScores: {},
			},
		};

		const mapped = mapBackendDiagnosticReport(backendReport);
		assert.equal(mapped.questionFeedback?.length, 1);
		assert.equal(mapped.questionFeedback?.[0]?.topic, "Validation");
		assert.equal(
			"referenceExplanation" in (mapped.questionFeedback?.[0] ?? {}),
			false,
		);

		const mappedSkillMap = mapBackendDiagnosticSkillMap({
			enrollmentId: ENROLLMENT_ID,
			attemptId: ATTEMPT_ID,
			careerTrack: {
				id: TRACK_ID,
				slug: "backend-developer",
				name: "Backend Developer",
				title: "Backend Developer",
				icon: "server",
				packId: PACK_ID,
				packVersion: "1.0.0",
			},
			isInitialEstimate: true,
			disclaimer: "Initial estimate.",
			verificationBoundary: {
				mentorStatus: "pending",
				isProfessionallyVerified: false,
				qualifyingProfessionalInterviews: 0,
			},
			summary: {
				overallMastery: 70,
				assessedAreasCount: 1,
				totalAreasCount: 1,
				unassessedAreasCount: 0,
			},
			skillMapNodes: [],
			hierarchy: [
				{
					skillNodeId: SKILL_IDS[0] ?? "",
					name: "Node.js",
					slug: "nodejs",
					status: "proficient",
					topics: [
						{
							topicNodeId: "topic-1",
							name: "Event Loop",
							slug: "event-loop",
							isCheckpointRequired: true,
							concepts: [
								{
									conceptNodeId: "concept-1",
									name: "Non-blocking I/O",
									slug: "non-blocking-io",
								},
							],
						},
					],
				},
			],
		} as BackendDiagnosticSkillMapResponse);
		assert.equal(mappedSkillMap.hierarchy.length, 1);
		assert.equal(mappedSkillMap.hierarchy[0]?.topics[0]?.concepts.length, 1);

		const mappedPriorities = mapBackendDiagnosticPriorities({
			enrollmentId: ENROLLMENT_ID,
			attemptId: ATTEMPT_ID,
			reportId: REPORT_ID,
			careerTrack: {
				id: TRACK_ID,
				slug: "backend-developer",
				title: "Backend Developer",
				packVersion: "1.0.0",
			},
			generatedAt: "2026-12-21T10:00:00.000Z",
			answeredCount: 6,
			totalQuestions: 8,
			emptyReason: "no_priority_gaps",
			priorities: [],
			unassessedAreas: [],
			unassessedRankingNote: null,
			returnToOverview: { stage: "diagnosed", enrollmentId: ENROLLMENT_ID },
		} as BackendDiagnosticPrioritiesResponse);
		assert.equal(mappedPriorities.answeredCount, 6);
		assert.equal(mappedPriorities.totalQuestions, 8);
		assert.equal(mappedPriorities.emptyReason, "no_priority_gaps");

		// Verify live HTTP client parses the updated /priorities response
		setHttpClientFetchForTests(async () =>
			jsonResponse({
				success: true,
				message: "OK",
				data: {
					enrollmentId: ENROLLMENT_ID,
					attemptId: ATTEMPT_ID,
					reportId: REPORT_ID,
					careerTrack: {
						id: TRACK_ID,
						slug: "backend-developer",
						title: "Backend Developer",
						packVersion: "1.0.0",
					},
					generatedAt: "2026-12-21T10:00:00.000Z",
					answeredCount: 6,
					totalQuestions: 8,
					emptyReason: "no_priority_gaps",
					priorities: [],
					unassessedAreas: [],
					unassessedRankingNote: null,
					returnToOverview: {
						stage: "diagnosed",
						enrollmentId: ENROLLMENT_ID,
					},
				},
			}),
		);
		const fetchedPriorities = await diagnosticClient.getPriorities(
			ENROLLMENT_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(fetchedPriorities.emptyReason, "no_priority_gaps");
		assert.equal(fetchedPriorities.answeredCount, 6);
	});

	it("maps live_ai vs dev_deterministic_adapter vs unknown evaluation labels without exposing internal enums", () => {
		const liveVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({ generator: "live_ai" }),
		});
		assert.equal(
			liveVm.assessmentDetails.evaluationMethodLabel,
			"AI-assisted evaluation",
		);
		assert.ok(
			!liveVm.assessmentDetails.evaluationMethodDescription.includes("live_ai"),
		);

		const detVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({ generator: "dev_deterministic_adapter" }),
		});
		assert.equal(
			detVm.assessmentDetails.evaluationMethodLabel,
			"Automated evaluation",
		);
		assert.ok(
			detVm.assessmentDetails.evaluationMethodDescription
				.toLowerCase()
				.includes("rather than live ai"),
		);
		assert.ok(
			!detVm.assessmentDetails.evaluationMethodDescription.includes(
				"dev_deterministic_adapter",
			),
		);

		const unknownVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({ generator: "unknown" }),
		});
		assert.equal(
			unknownVm.assessmentDetails.evaluationMethodLabel,
			"Automated evaluation",
		);
	});

	it("enforces strict enrollment and attempt isolation when merging dedicated responses", () => {
		const report = makeBaseReport();
		const mismatchedSkillMap = makeSkillMap({
			enrollmentId: OTHER_ENROLLMENT_ID,
		});
		const mismatchedPriorities = makePriorities({
			attemptId: OTHER_ATTEMPT_ID,
			emptyReason: "no_answers",
		});
		const mismatchedSession: DiagnosticSession = {
			assessment: {
				id: "m1",
				careerTrackSlug: "backend-developer",
				title: "Test",
				version: "2.0.0",
				description: "Test",
				estimatedMinutes: 25,
				timeLimitMinutes: null,
				skillCategories: [],
				questionFormats: ["short_explanation"],
				questions: [
					{
						id: "q1",
						skillId: SKILL_IDS[0] ?? "area-1",
						areaId: "area-1",
						topic: "Validation",
						format: "short_explanation",
						prompt: "Stale prompt from another attempt",
						response: { type: "text" },
					},
				],
			},
			attempt: {
				id: OTHER_ATTEMPT_ID,
				enrollmentId: ENROLLMENT_ID,
				assessmentId: "m1",
				assessmentVersion: "2.0.0",
				status: "evaluated",
				responses: {
					q1: {
						questionId: "q1",
						type: "text",
						text: "Stale answer",
						updatedAt: "2026-12-20T00:00:00.000Z",
					},
				},
				flaggedQuestionIds: [],
				currentIndex: 0,
				startedAt: "2026-12-20T00:00:00.000Z",
				lastSavedAt: "2026-12-20T00:00:00.000Z",
				submittedAt: "2026-12-20T00:10:00.000Z",
			},
		};

		const vm = buildUnifiedDiagnosticResults({
			report,
			skillMap: mismatchedSkillMap,
			priorities: mismatchedPriorities,
			session: mismatchedSession,
		});

		assert.equal(vm.dataIntegrity.usedDedicatedSkillMap, false);
		assert.equal(vm.dataIntegrity.usedDedicatedPriorities, false);
		assert.equal(vm.dataIntegrity.usedMatchingSession, false);
		assert.equal(vm.questionFeedback.items[0]?.prompt, null);
		assert.equal(vm.questionFeedback.items[0]?.submittedAnswer, null);
		assert.notEqual(vm.areasToImprove.emptyReason, "no_answers");
	});
});

describe("CV Extraction Feedback, Deep Links & My Career Track Summary", () => {
	it("returns exact CV extraction feedback when known and neutral null after refresh", () => {
		assert.equal(
			getCvExtractionFeedbackMessage(true),
			CV_EXTRACTION_MESSAGES.extracted,
		);
		assert.equal(
			getCvExtractionFeedbackMessage(false),
			CV_EXTRACTION_MESSAGES.unavailable,
		);
		assert.equal(getCvExtractionFeedbackMessage(undefined), null);

		const afterRefreshCv: GetDiagnosticCvResult = {
			enrollmentId: ENROLLMENT_ID,
			cv: {
				fileName: "resume.pdf",
				fileSize: 1024,
				mimeType: "application/pdf",
				uploadedAt: "2026-12-21T08:00:00.000Z",
				expiresAt: "2026-12-22T08:00:00.000Z",
				accessMode: "sandbox",
				isExpired: false,
			},
			onboardingState: {
				careerTrackSelectedAt: "2026-12-20T08:00:00.000Z",
				profileCompletedAt: "2026-12-20T08:05:00.000Z",
				cvUploadedAt: "2026-12-21T08:00:00.000Z",
			},
		};
		const vm = buildUnifiedDiagnosticResults({
			report: makeBaseReport(),
			cv: afterRefreshCv,
		});
		assert.equal(vm.assessmentDetails.cvStatus.extractionStatus, "unknown");
		assert.equal(vm.assessmentDetails.cvStatus.hasCurrentCv, true);
	});

	it("maps all legacy ?tab= and #hash deep links to unified sections", () => {
		assert.deepEqual(resolveDiagnosticDeepLink({ tabParam: "report" }), {
			sectionId: "report",
		});
		assert.deepEqual(resolveDiagnosticDeepLink({ tabParam: "skill-map" }), {
			sectionId: "skill-map",
		});
		assert.deepEqual(resolveDiagnosticDeepLink({ tabParam: "priorities" }), {
			sectionId: "priorities",
		});
		assert.deepEqual(resolveDiagnosticDeepLink({ hash: "#skill-map" }), {
			sectionId: "skill-map",
		});
		assert.deepEqual(resolveDiagnosticDeepLink({ hash: "#priorities" }), {
			sectionId: "priorities",
		});
		assert.deepEqual(resolveDiagnosticDeepLink({ hash: "#question-7" }), {
			sectionId: "question-7",
			questionNumber: 7,
		});
		assert.equal(resolveDiagnosticDeepLink({ tabParam: "unknown" }), null);
	});

	it("preserves nextPreparationAction across states and builds concise My Career Track summary", () => {
		const action: NextPreparationActionDto = {
			state: "active_subscription_setup_sprint",
			heading: "Set up your weekly Sprint",
			description: "Choose your study days and goal to generate your plan.",
			ctaLabel: "Set Up Your Sprint",
			ctaHref: "/learner/sprint",
			helperNote: null,
		};
		const vm = buildUnifiedDiagnosticResults({
			report: makeBaseReport(),
			nextPreparationAction: action,
		});
		assert.deepEqual(vm.nextStep.action, action);

		const diagSummary: DiagnosticSummaryDto = {
			reportAvailable: true,
			reportId: REPORT_ID,
			answeredCount: 6,
			totalQuestions: 8,
			canRetryAnalysis: false,
			strongestSkill: {
				areaId: "area-1",
				title: "Node.js & TypeScript",
				estimate: 85,
			},
			skillMapCoverage: {
				assessedAreasCount: 6,
				totalAreasCount: 8,
				roleSubject: "backend",
			},
			topPriorities: [],
			summaryLines: {
				report: "Your strongest area is Node.js & TypeScript.",
				skillMap:
					"See your skill levels across eight backend areas (6 of 8 assessed).",
				priorities: "Review your Skill Test Results to see next steps.",
			},
		};
		const completed =
			buildCompletedDiagnosticHighlightsFromSummary(diagSummary);
		assert.equal(completed.resultsHref, "/learner/diagnose/report");
		assert.equal(completed.answeredCount, 6);
		assert.equal(completed.totalQuestions, 8);
		assert.equal(completed.assessedAreasCount, 6);
		assert.equal(completed.totalAreasCount, 8);
		assert.equal(completed.highlights.length, 3);
	});

	it("builds dynamic overview headlines, maps backend cvComparison without sample data, and detects missing evaluations for repair", () => {
		// Case 1: Answered Q6 & Q8 with no rating persisted in questionFeedback + backend cvComparison
		const reportWithUnrated = makeBaseReport({
			answeredCount: 6,
			totalQuestions: 8,
			missingEvaluationQuestionNumbers: [6, 8],
			retryEligible: true,
			priorities: [],
			cvComparison: {
				status: "compared",
				cvTextExtracted: true,
				cvUsedInAnalysis: true,
				items: [
					{
						skill: "Node.js",
						matchedAreaId: "area-1",
						matchedSkillNodeId: SKILL_IDS[0] ?? null,
						matchedAreaTitle: "Node.js & TypeScript",
						testResult: "proficient",
						questionNumbers: [1],
					},
					{
						skill: "REST APIs",
						matchedAreaId: "area-6",
						matchedSkillNodeId: SKILL_IDS[5] ?? null,
						matchedAreaTitle: "API development",
						testResult: "no_result",
						questionNumbers: [6],
					},
					{
						skill: "Docker",
						matchedAreaId: null,
						matchedSkillNodeId: null,
						matchedAreaTitle: null,
						testResult: "not_tested",
						questionNumbers: [],
					},
				],
				note: "Skills listed on your CV are compared with your Skill Test answers. Only your test answers determine skill levels.",
			},
			questionFeedback: [
				...(makeBaseReport().questionFeedback ?? []).slice(0, 4),
				{
					questionNumber: 5,
					questionId: "q5",
					topic: "Backend",
					skillNodeId: SKILL_IDS[4] ?? null,
					areaId: "area-5",
					status: "unassessed",
					score: null,
					correctlyExplained: [],
					missingOrIncorrect: [],
					strengthNote: null,
					improvementNote: null,
					communicationNote: null,
				},
				{
					questionNumber: 6,
					questionId: "q6",
					topic: "API development",
					skillNodeId: SKILL_IDS[5] ?? null,
					areaId: "area-6",
					status: "unassessed",
					score: null,
					correctlyExplained: [],
					missingOrIncorrect: [],
					strengthNote: null,
					improvementNote: null,
					communicationNote: null,
				},
				{
					questionNumber: 7,
					questionId: "q7",
					topic: "Database management",
					skillNodeId: SKILL_IDS[6] ?? null,
					areaId: "area-7",
					status: "unassessed",
					score: null,
					correctlyExplained: [],
					missingOrIncorrect: [],
					strengthNote: null,
					improvementNote: null,
					communicationNote: null,
				},
				{
					questionNumber: 8,
					questionId: "q8",
					topic: "Authentication and security",
					skillNodeId: SKILL_IDS[7] ?? null,
					areaId: "area-8",
					status: "unassessed",
					score: null,
					correctlyExplained: [],
					missingOrIncorrect: [],
					strengthNote: null,
					improvementNote: null,
					communicationNote: null,
				},
			],
		});

		const skillMapWithUnrated = makeSkillMap({
			skillMapNodes: [
				...makeBaseReport().skillMapNodes.slice(0, 4),
				{
					areaId: "area-5",
					skillId: SKILL_IDS[4] ?? "area-5",
					title: "Backend development",
					icon: "server",
					proficiency: "not_assessed",
					estimate: null,
					questionNumbers: [5],
					answeredQuestionNumbers: [],
					unassessedQuestionNumbers: [5],
				},
				{
					areaId: "area-6",
					skillId: SKILL_IDS[5] ?? "area-6",
					title: "API development",
					icon: "globe",
					proficiency: "not_assessed",
					estimate: null,
					questionNumbers: [6],
					answeredQuestionNumbers: [6],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "area-7",
					skillId: SKILL_IDS[6] ?? "area-7",
					title: "Database management",
					icon: "database",
					proficiency: "not_assessed",
					estimate: null,
					questionNumbers: [7],
					answeredQuestionNumbers: [],
					unassessedQuestionNumbers: [7],
				},
				{
					areaId: "area-8",
					skillId: SKILL_IDS[7] ?? "area-8",
					title: "Authentication and security",
					icon: "shield",
					proficiency: "not_assessed",
					estimate: null,
					questionNumbers: [8],
					answeredQuestionNumbers: [8],
					unassessedQuestionNumbers: [],
				},
			],
		});

		const vm = buildUnifiedDiagnosticResults({
			report: reportWithUnrated,
			skillMap: skillMapWithUnrated,
			priorities: makePriorities({
				emptyReason: "no_rankable_evidence",
				priorities: [],
			}),
		});

		assert.deepEqual(
			vm.incompleteReport.missingEvaluationQuestionNumbers,
			[6, 8],
		);
		assert.equal(vm.incompleteReport.retryEligible, true);

		const headline = buildOverviewHeadline(vm);
		assert.equal(
			headline.primaryLine,
			"4 answers have results. 2 more have no rating.",
		);
		assert.equal(headline.skippedLine, "You skipped 2 questions.");

		const apiRow = vm.skillCoverage.rows.find((r) => r.areaId === "area-6");
		const backendRow = vm.skillCoverage.rows.find((r) => r.areaId === "area-5");
		assert.ok(apiRow);
		assert.ok(backendRow);
		assert.deepEqual(getSkillMapBadge(apiRow), {
			label: "No result",
			tone: "neutral",
		});
		assert.deepEqual(getSkillMapBadge(backendRow), {
			label: "Skipped",
			tone: "neutral",
		});

		// Live backend cvComparison is passed straight through (no hardcoded sample rows)
		assert.equal(vm.cvComparison.status, "compared");
		assert.equal(vm.cvComparison.items.length, 3);
		assert.equal(vm.cvComparison.items[0]?.skill, "Node.js");
		assert.deepEqual(getCvComparisonTestBadge("proficient"), {
			label: "Proficient",
			tone: "good",
		});
		assert.deepEqual(getCvComparisonTestBadge("needs_improvement"), {
			label: "Needs improvement",
			tone: "warn",
		});
		assert.deepEqual(getCvComparisonTestBadge("not_tested"), {
			label: "Not tested",
			tone: "neutral",
		});

		// Legacy report without cvComparison returns truthful legacy_unconfirmed with zero fabricated items
		const legacyVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({ cvComparison: null }),
		});
		assert.equal(legacyVm.cvComparison.status, "legacy_unconfirmed");
		assert.equal(legacyVm.cvComparison.items.length, 0);
	});

	it("builds redesigned results presentation helpers (overview subtitle, CV card distinction, skill gaps, and preview skill map ordering)", () => {
		const report = makeBaseReport({
			careerTrackTitle: "Machine Learning Engineer",
			answeredCount: 1,
			totalQuestions: 8,
			skippedQuestionNumbers: [2, 3, 4, 5, 6, 7, 8],
			cvComparison: {
				status: "compared",
				cvTextExtracted: true,
				cvUsedInAnalysis: true,
				items: [
					{
						skill: "JavaScript",
						matchedAreaId: null,
						matchedSkillNodeId: null,
						matchedAreaTitle: null,
						testResult: "not_tested",
						questionNumbers: [],
					},
					{
						skill: "TypeScript",
						matchedAreaId: null,
						matchedSkillNodeId: null,
						matchedAreaTitle: null,
						testResult: "not_tested",
						questionNumbers: [],
					},
					{
						skill: "React.js",
						matchedAreaId: null,
						matchedSkillNodeId: null,
						matchedAreaTitle: null,
						testResult: "not_tested",
						questionNumbers: [],
					},
					{
						skill: "Next.js",
						matchedAreaId: null,
						matchedSkillNodeId: null,
						matchedAreaTitle: null,
						testResult: "not_tested",
						questionNumbers: [],
					},
					{
						skill: "Tailwind CSS",
						matchedAreaId: null,
						matchedSkillNodeId: null,
						matchedAreaTitle: null,
						testResult: "not_tested",
						questionNumbers: [],
					},
				],
				extractedDetails: {
					skills: [
						"JavaScript",
						"TypeScript",
						"React.js",
						"Next.js",
						"Tailwind CSS",
					],
					education: ["B.Sc. in Computer Science"],
					experience: ["Frontend Developer Intern"],
					projects: [],
					certifications: [],
					detectedSections: ["Skills", "Education", "Experience"],
				},
				note: "Skills listed on your CV are compared with your Skill Test answers. Only your test answers determine skill levels.",
			},
		});

		const skillMap = makeSkillMap({
			careerTrack: {
				id: TRACK_ID,
				slug: "machine-learning-engineer",
				name: "Machine Learning Engineer",
				title: "Machine Learning Engineer",
				icon: "cpu",
				packId: PACK_ID,
				packVersion: "1.0.0",
			},
			skillMapNodes: [
				{
					areaId: "python-programming",
					skillId: SKILL_IDS[2] ?? "python-programming",
					title: "Python programming",
					icon: "code",
					proficiency: "not_assessed",
					estimate: null,
					questionNumbers: [2],
					answeredQuestionNumbers: [],
					unassessedQuestionNumbers: [2],
				},
				{
					areaId: "checking-predictions",
					skillId: SKILL_IDS[0] ?? "checking-predictions",
					title: "Checking predictions",
					icon: "code",
					proficiency: "developing",
					estimate: 50,
					questionNumbers: [1],
					answeredQuestionNumbers: [1],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "defining-prediction-goal",
					skillId: SKILL_IDS[1] ?? "defining-prediction-goal",
					title: "Defining the prediction goal",
					icon: "code",
					proficiency: "needs_improvement",
					estimate: 30,
					questionNumbers: [1],
					answeredQuestionNumbers: [1],
					unassessedQuestionNumbers: [],
				},
			],
		});

		const priorities = makePriorities({
			answeredCount: 1,
			totalQuestions: 8,
			emptyReason: "none",
			priorities: [
				{
					id: "rec-1",
					rank: 1,
					skillId: SKILL_IDS[1] ?? "",
					areaId: "defining-prediction-goal",
					title: "Define a clear prediction goal",
					whatToImprove:
						"You didn't specify what the model should predict or how to measure its accuracy.",
					whyItMatters:
						"A clear goal helps you choose the right data and measure success.",
					practiceNext:
						"For a house price model, write down what you want to predict and how you'll measure the error.",
					questionNumbers: [1],
					isMustHave: true,
				},
			],
		});

		const vm = buildUnifiedDiagnosticResults({ report, skillMap, priorities });

		assert.equal(
			buildOverviewSubtitle(vm),
			"These results are based on one answer. Skipped questions don't count against you.",
		);

		const cvSummary = buildCvCardSummary(vm);
		assert.equal(cvSummary.statusLabel, "CV successfully processed");
		assert.equal(cvSummary.statusTone, "good");
		assert.equal(cvSummary.skillsCount, 5);
		assert.equal(
			cvSummary.distinctionNote,
			"These skills were listed on your CV and weren't assessed in this test.",
		);

		const gaps = buildSkillGapItems(vm);
		assert.equal(gaps.length, 1);
		assert.equal(gaps[0]?.title, "Define a clear prediction goal");

		const sorted = sortSkillCoverageForPreview(vm.skillCoverage.rows);
		const [firstSkill, secondSkill, thirdSkill] = sorted;
		assert.ok(firstSkill);
		assert.ok(secondSkill);
		assert.ok(thirdSkill);
		assert.equal(firstSkill.title, "Checking predictions");
		assert.equal(secondSkill.title, "Defining the prediction goal");
		assert.equal(thirdSkill.title, "Python programming");
		assert.equal(getSkillMapLevelIndicator(firstSkill).label, "Developing");
		assert.equal(
			getSkillMapLevelIndicator(secondSkill).label,
			"Needs improvement",
		);
		assert.equal(getSkillMapLevelIndicator(thirdSkill).label, "Not assessed");
	});

	it("suppresses generic 'Prompt Responsiveness' praise and renders authoritative strengthItems & skillGapItems cleanly", () => {
		// Case 1: Incorrect/insufficient answer where legacy finding had 'Prompt Responsiveness'
		const incorrectReport = makeBaseReport({
			answeredCount: 1,
			totalQuestions: 8,
			skippedQuestionNumbers: [2, 3, 4, 5, 6, 7, 8],
			questionFeedback: [
				{
					questionNumber: 1,
					questionId: "q1",
					topic: "Model Evaluation",
					skillNodeId: SKILL_IDS[0] ?? null,
					areaId: "area-1",
					status: "assessed",
					score: 0,
					correctlyExplained: [],
					missingOrIncorrect: ["precision and recall"],
					strengthNote: null,
					improvementNote:
						"You relied only on accuracy without considering other metrics that could help evaluate your model.",
					communicationNote: null,
				},
			],
			findings: {
				strengths: {
					kind: "strengths",
					label: "Your strengths",
					headline: "Prompt Responsiveness",
					detail: "Provided direct responses to the diagnostic prompt.",
					questionNumbers: [1],
				},
				needsImprovement: {
					kind: "needs_improvement",
					label: "Needs improvement",
					headline: "Model Evaluation",
					detail:
						"You relied only on accuracy without considering other metrics that could help evaluate your model.",
					questionNumbers: [1],
				},
				missingConcept: {
					kind: "missing_concept",
					label: "Missing concept",
					headline: "Model Evaluation",
					detail:
						"You relied only on accuracy without considering other metrics that could help evaluate your model.",
					questionNumbers: [1],
				},
				communication: {
					kind: "communication",
					label: "Communication",
					headline: "No communication review",
					detail: "Not enough written detail.",
					questionNumbers: [],
				},
				strengthItems: [],
				skillGapItems: [
					{
						title: "Model Evaluation",
						detail:
							"You relied only on accuracy without considering other metrics that could help evaluate your model.",
						category: "weak_concept",
						skillNodeId: SKILL_IDS[0] ?? null,
						areaId: "area-1",
						questionNumbers: [1],
					},
				],
			},
		});

		const incorrectVm = buildUnifiedDiagnosticResults({
			report: incorrectReport,
			priorities: makePriorities({
				answeredCount: 1,
				totalQuestions: 8,
				emptyReason: "none",
				priorities: [],
			}),
		});

		assert.equal(incorrectVm.strengths.items.length, 0);
		assert.match(incorrectVm.strengths.emptyMessage, /Not enough evidence/i);
		const gaps = buildSkillGapItems(incorrectVm);
		assert.equal(gaps.length, 1);
		assert.equal(gaps[0]?.title, "Model Evaluation");
		assert.equal(
			gaps[0]?.detail,
			"You relied only on accuracy without considering other metrics that could help evaluate your model.",
		);

		// Case 2: Complete assessment with structured strengthItems & skillGapItems
		const completeReport = makeBaseReport({
			answeredCount: 4,
			totalQuestions: 4,
			skippedQuestionNumbers: [],
			findings: {
				...makeBaseReport().findings,
				strengthItems: [
					{
						title: "Data Cleaning",
						detail:
							"You correctly explained how to identify missing values and remove duplicate records.",
						skillNodeId: SKILL_IDS[0] ?? null,
						areaId: "area-1",
						questionNumbers: [1, 2],
					},
				],
				skillGapItems: [
					{
						title: "Model Evaluation",
						detail:
							"You relied only on accuracy without considering other metrics that could help evaluate your model.",
						category: "weak_concept",
						skillNodeId: SKILL_IDS[1] ?? null,
						areaId: "area-2",
						questionNumbers: [3, 4],
					},
				],
			},
		});

		const completeVm = buildUnifiedDiagnosticResults({
			report: completeReport,
		});
		assert.equal(completeVm.strengths.items.length, 1);
		assert.equal(completeVm.strengths.items[0]?.title, "Data Cleaning");
		assert.equal(
			completeVm.strengths.items[0]?.detail,
			"You correctly explained how to identify missing values and remove duplicate records.",
		);
		const completeGaps = buildSkillGapItems(completeVm);
		assert.equal(completeGaps.length, 1);
		assert.equal(completeGaps[0]?.title, "Model Evaluation");

		// Case 3: More than 3 prioritized concept-level gaps preserved in order (for 3-item cap + expand)
		const multiGapReport = makeBaseReport({
			answeredCount: 4,
			totalQuestions: 4,
			skippedQuestionNumbers: [],
			findings: {
				...makeBaseReport().findings,
				strengthItems: [],
				skillGapItems: [
					{
						title: "Defining an ML Problem",
						detail:
							"You didn't clearly explain what your model should predict or what problem it should solve.",
						category: "missing_knowledge",
						questionNumbers: [1],
					},
					{
						title: "Selecting Evaluation Metrics",
						detail:
							"You didn't specify how you would measure the performance of your model.",
						category: "missing_knowledge",
						questionNumbers: [1],
					},
					{
						title: "Validating Model Results",
						detail:
							"You relied on manual inspection without explaining how you would systematically verify the results.",
						category: "practical_gap",
						questionNumbers: [1],
					},
					{
						title: "Handling Class Imbalance",
						detail:
							"You didn't explain how to evaluate or rebalance skewed target classes.",
						category: "weak_concept",
						questionNumbers: [2],
					},
				],
			},
		});

		const multiGapVm = buildUnifiedDiagnosticResults({
			report: multiGapReport,
		});
		const orderedGaps = buildSkillGapItems(multiGapVm);
		assert.equal(orderedGaps.length, 4);
		assert.deepEqual(
			orderedGaps.map((g) => g.title),
			[
				"Defining an ML Problem",
				"Selecting Evaluation Metrics",
				"Validating Model Results",
				"Handling Class Imbalance",
			],
		);

		// Case 4: Authoritative empty skillGapItems: [] does not fall back to priorities
		const noGapReport = makeBaseReport({
			answeredCount: 4,
			totalQuestions: 4,
			skippedQuestionNumbers: [],
			findings: {
				...makeBaseReport().findings,
				skillGapItems: [],
			},
		});
		const noGapVm = buildUnifiedDiagnosticResults({
			report: noGapReport,
			priorities: makePriorities({
				emptyReason: "no_priority_gaps",
				priorities: [],
			}),
		});
		assert.deepEqual(buildSkillGapItems(noGapVm), []);
	});

	it("builds Your CV Overview presentation accurately across career transition, expired, unrelated, incorrect, parsing failure, insufficient, and no-CV scenarios", () => {
		// 1. Career transition (Frontend CV -> Machine Learning Engineer) with expired original file
		const transitionReport = makeBaseReport({
			careerTrackSlug: "machine-learning-engineer",
			careerTrackTitle: "Machine Learning Engineer",
			cvAsset: null,
			cvComparison: {
				status: "compared",
				cvTextExtracted: true,
				cvUsedInAnalysis: true,
				items: [
					{
						skill: "JavaScript",
						matchedAreaId: null,
						matchedSkillNodeId: null,
						matchedAreaTitle: null,
						testResult: "not_tested",
						questionNumbers: [],
					},
				],
				extractedDetails: {
					skills: [
						"JavaScript",
						"TypeScript",
						"React.js",
						"Next.js",
						"Tailwind CSS",
					],
					education: ["B.Sc. in Computer Science, BRAC University (2024)"],
					experience: ["Frontend Developer at Acme Studio"],
					projects: ["Pathvani UI Dashboard"],
					certifications: [],
					detectedSections: ["Skills", "Education", "Experience", "Projects"],
				},
				sourceFile: {
					fileName: "Mahdi_Al_Hasan_Frontend_Developer_Resume.pdf",
					uploadedAt: "2026-12-10T10:00:00.000Z",
					expiresAt: "2026-12-12T10:00:00.000Z",
					extractionStatus: "extracted",
				},
				overview: {
					documentStatus: "processed",
					processingLabel: "CV processed",
					alignmentLevel: "limited_overlap",
					alignmentLabel: "Limited overlap",
					professionalBackground: "Frontend Development",
					targetTrackName: "Machine Learning Engineer",
					alignmentExplanation:
						"Your CV focuses on frontend development. If you're switching careers, you can keep this CV.",
					isCareerTransition: true,
					isFreshGraduate: false,
					skillCategories: {
						relevant: [],
						transferable: ["JavaScript", "TypeScript"],
						other: ["React.js", "Next.js", "Tailwind CSS"],
					},
					skillsToExplore: [
						"Python",
						"NumPy",
						"Pandas",
						"Statistics",
						"Machine Learning",
					],
					skillsToExploreNote:
						"We didn't find these in your CV. Only your test answers determine your skill levels.",
					totalSkillsCount: 5,
				},
				note: "Skills listed on your CV are compared with your Skill Test answers.",
			},
		});

		const transitionVm = buildUnifiedDiagnosticResults({
			report: transitionReport,
		});
		const transitionPres = buildCvOverviewPresentation(transitionVm);
		assert.equal(
			transitionPres.fileName,
			"Mahdi_Al_Hasan_Frontend_Developer_Resume.pdf",
		);
		assert.equal(transitionPres.processingLabel, "CV processed");
		assert.equal(transitionPres.processingTone, "good");
		assert.equal(transitionPres.expiryLabel, "Original file expired");
		assert.equal(transitionPres.alignmentIndicator.label, "Limited overlap");
		assert.equal(transitionPres.professionalBackground, "Frontend Development");
		assert.equal(transitionPres.targetTrackName, "Machine Learning Engineer");
		assert.equal(transitionPres.totalSkillsCount, 5);
		assert.deepEqual(transitionPres.skillCategories.relevant, []);
		assert.deepEqual(transitionPres.skillCategories.transferable, [
			"JavaScript",
			"TypeScript",
		]);
		assert.deepEqual(transitionPres.skillCategories.other, [
			"React.js",
			"Next.js",
			"Tailwind CSS",
		]);
		assert.equal(
			transitionPres.extractedAccordionTitle,
			"Education, experience and projects",
		);

		const cardSummary = buildCvCardSummary(transitionVm);
		assert.equal(cardSummary.statusLabel, "CV successfully processed");
		assert.equal(cardSummary.skillsCount, 5);

		// 2. Incorrect document hides skills, skills to explore, and extracted details accordion
		const incorrectVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({
				cvComparison: {
					status: "no_cv_skills_detected",
					cvTextExtracted: true,
					cvUsedInAnalysis: false,
					items: [],
					sourceFile: {
						fileName: "Invoice_1042.pdf",
						uploadedAt: "2026-12-20T10:00:00.000Z",
						expiresAt: "2026-12-30T10:00:00.000Z",
						extractionStatus: "extracted",
					},
					overview: {
						documentStatus: "incorrect_document",
						processingLabel: "Not recognized as a CV",
						alignmentLevel: "unable_to_assess",
						alignmentLabel: "Unable to assess",
						professionalBackground: null,
						targetTrackName: "Backend Developer",
						alignmentExplanation:
							"This file doesn't look like a CV or resume. Replace it with your CV.",
						isCareerTransition: false,
						isFreshGraduate: false,
						skillCategories: { relevant: [], transferable: [], other: [] },
						skillsToExplore: [],
						skillsToExploreNote: null,
						totalSkillsCount: 0,
					},
					note: "This file doesn't look like a CV or resume.",
				},
			}),
		});
		const incorrectPres = buildCvOverviewPresentation(incorrectVm);
		assert.equal(incorrectPres.documentStatus, "incorrect_document");
		assert.equal(incorrectPres.processingTone, "warn");
		assert.equal(incorrectPres.totalSkillsCount, 0);
		assert.deepEqual(incorrectPres.skillsToExplore, []);
		assert.equal(incorrectPres.extractedAccordionTitle, null);
		assert.equal(
			buildCvCardSummary(incorrectVm).statusLabel,
			"Not recognized as a CV",
		);

		// 3. Parsing failure hides skills and shows warning
		const parsingFailVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({
				cvAsset: {
					fileName: "scanned_resume.pdf",
					extractionStatus: "unavailable",
					uploadedAt: "2026-12-20T10:00:00.000Z",
					expiresAt: "2026-12-30T10:00:00.000Z",
				},
				cvComparison: {
					status: "cv_text_unavailable",
					cvTextExtracted: false,
					cvUsedInAnalysis: false,
					items: [],
					note: "Readable text could not be extracted.",
				},
			}),
		});
		const parsingFailPres = buildCvOverviewPresentation(parsingFailVm);
		assert.equal(parsingFailPres.documentStatus, "parsing_failed");
		assert.equal(parsingFailPres.processingLabel, "Could not read CV text");
		assert.equal(parsingFailPres.totalSkillsCount, 0);
		assert.deepEqual(parsingFailPres.skillsToExplore, []);

		// 4. Accordion heading dynamically includes certifications when present
		assert.equal(
			formatCvDetailsAccordionTitle([
				{ id: "education", label: "Education", items: ["BSc CS"] },
				{ id: "experience", label: "Work experience", items: ["Dev"] },
				{ id: "projects", label: "Projects", items: ["App"] },
				{ id: "certifications", label: "Certifications", items: ["AWS"] },
			]),
			"Education, experience, projects and certifications",
		);
		assert.equal(
			formatCvDetailsAccordionTitle([
				{ id: "education", label: "Education", items: ["BSc CS"] },
				{ id: "projects", label: "Projects", items: ["App"] },
			]),
			"Education and projects",
		);
	});

	it("Your Skill Map redesign: previews up to 4 representative assessed skills, distinguishes all unassessed causes, and computes dynamic counts across fully answered, partially answered, and completely skipped tests", () => {
		// 1. Partially answered (1 assessed, 7 skipped, 5 outside test coverage — 13 total, 8 covered)
		const partialNodes = [
			{
				areaId: "s01-ml-problem-framing",
				skillNodeId: SKILL_IDS[0] ?? null,
				title: "ML Problem Framing and Engineering Lifecycle",
				displayName: "ML Problem Framing",
				description:
					"Learn to turn a real-world problem into a prediction task.",
				keyTopics: ["Prediction goals", "target variables", "success criteria"],
				icon: "code",
				proficiency: "needs_improvement" as const,
				estimate: 25,
				assessmentStatus: "assessed" as const,
				feedback:
					"You described manual checks but didn't say what to predict or how to measure success.",
				unassessedReason: null,
				isMustHave: true,
				questionNumbers: [1],
				answeredQuestionNumbers: [1],
				unassessedQuestionNumbers: [],
			},
			...Array.from({ length: 7 }, (_, i) => ({
				areaId: `s0${i + 2}-skipped-skill`,
				skillNodeId: SKILL_IDS[i + 1] ?? null,
				title: `Skipped Skill ${i + 2}`,
				displayName: `Skipped Skill ${i + 2}`,
				description: `Foundations for skipped skill ${i + 2}.`,
				keyTopics: ["Core topic A", "topic B"],
				icon: "code",
				proficiency: "not_assessed" as const,
				estimate: null,
				assessmentStatus: "skipped" as const,
				feedback: null,
				unassessedReason: "You skipped the question for this area.",
				isMustHave: false,
				questionNumbers: [i + 2],
				answeredQuestionNumbers: [],
				unassessedQuestionNumbers: [i + 2],
			})),
			...Array.from({ length: 5 }, (_, i) => ({
				areaId: `s${i + 9}-uncovered-skill`,
				skillNodeId: null,
				title: `Uncovered Skill ${i + 9}`,
				displayName: `Uncovered Skill ${i + 9}`,
				description: `Foundations for uncovered skill ${i + 9}.`,
				keyTopics: ["Advanced topic"],
				icon: "layers",
				proficiency: "not_assessed" as const,
				estimate: null,
				assessmentStatus: "outside_test_coverage" as const,
				feedback: null,
				unassessedReason:
					"This area wasn't covered in your initial Skill Test.",
				isMustHave: false,
				questionNumbers: [],
				answeredQuestionNumbers: [],
				unassessedQuestionNumbers: [],
			})),
		];

		const mappedPartialSkillMap = mapBackendDiagnosticSkillMap({
			enrollmentId: ENROLLMENT_ID,
			attemptId: ATTEMPT_ID,
			careerTrack: {
				id: TRACK_ID,
				slug: "machine-learning-engineer",
				name: "Machine Learning Engineer",
				title: "Machine Learning Engineer",
				icon: "cpu",
				packId: PACK_ID,
				packVersion: "1.0.0",
			},
			isInitialEstimate: true,
			disclaimer: "Initial estimate.",
			verificationBoundary: {
				mentorStatus: "pending",
				isProfessionallyVerified: false,
				qualifyingProfessionalInterviews: 0,
			},
			summary: {
				overallMastery: 25,
				assessedAreasCount: 1,
				totalAreasCount: 13,
				unassessedAreasCount: 12,
				coveredAreasCount: 8,
			},
			skillMapNodes: partialNodes,
			hierarchy: [],
		});

		const partialVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({
				careerTrackTitle: "Machine Learning Engineer",
				answeredCount: 1,
				totalQuestions: 8,
				skippedQuestionNumbers: [2, 3, 4, 5, 6, 7, 8],
			}),
			skillMap: mappedPartialSkillMap,
		});

		assert.equal(partialVm.skillCoverage.totalAreasCount, 13);
		assert.equal(partialVm.skillCoverage.assessedAreasCount, 1);
		assert.equal(partialVm.skillCoverage.unassessedAreasCount, 12);
		assert.equal(partialVm.skillCoverage.coveredAreasCount, 8);

		const partialPreview = selectRepresentativeAssessedSkills(
			partialVm.skillCoverage.rows,
			4,
		);
		assert.equal(partialPreview.length, 1);
		assert.equal(partialPreview[0]?.displayName, "ML Problem Framing");
		assert.equal(
			buildSkillMapUnassessedSummaryNote({
				totalAreasCount: partialVm.skillCoverage.totalAreasCount,
				assessedAreasCount: partialVm.skillCoverage.assessedAreasCount,
				unassessedAreasCount: partialVm.skillCoverage.unassessedAreasCount,
				previewCount: partialPreview.length,
			}),
			"The other 12 areas had no assessment result. They don't lower your score.",
		);
		assert.equal(
			buildSkillMapSheetSubtitle({
				totalAreasCount: partialVm.skillCoverage.totalAreasCount,
				coveredAreasCount: partialVm.skillCoverage.coveredAreasCount,
				assessedAreasCount: partialVm.skillCoverage.assessedAreasCount,
			}),
			"Your test covered 8 of 13 skill areas. We could estimate your level in 1 area.",
		);

		// 2. Fully answered (7 assessed across all 3 initial levels + 1 insufficient_evidence + 2 outside_test_coverage)
		const fullSkillMap = makeSkillMap({
			summary: {
				overallMastery: 62,
				assessedAreasCount: 7,
				totalAreasCount: 10,
				unassessedAreasCount: 3,
				coveredAreasCount: 8,
			},
			skillMapNodes: [
				{
					areaId: "a1",
					skillId: SKILL_IDS[0] ?? "a1",
					title: "Area 1",
					displayName: "Area 1",
					icon: "code",
					proficiency: "mastered", // Must clamp to proficient
					estimate: 92,
					assessmentStatus: "assessed",
					feedback: "You explained Area 1 thoroughly.",
					unassessedReason: null,
					isMustHave: true,
					questionNumbers: [1],
					answeredQuestionNumbers: [1],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a2",
					skillId: SKILL_IDS[1] ?? "a2",
					title: "Area 2",
					displayName: "Area 2",
					icon: "code",
					proficiency: "proficient",
					estimate: 80,
					assessmentStatus: "assessed",
					feedback: "Strong grasp of Area 2.",
					unassessedReason: null,
					isMustHave: false,
					questionNumbers: [2],
					answeredQuestionNumbers: [2],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a3",
					skillId: SKILL_IDS[2] ?? "a3",
					title: "Area 3",
					displayName: "Area 3",
					icon: "code",
					proficiency: "developing",
					estimate: 50,
					assessmentStatus: "assessed",
					feedback: "Partial grasp of Area 3.",
					unassessedReason: null,
					isMustHave: true,
					questionNumbers: [3],
					answeredQuestionNumbers: [3],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a4",
					skillId: SKILL_IDS[3] ?? "a4",
					title: "Area 4",
					displayName: "Area 4",
					icon: "code",
					proficiency: "needs_improvement",
					estimate: 25,
					assessmentStatus: "assessed",
					feedback: "Missing key fundamentals in Area 4.",
					unassessedReason: null,
					isMustHave: true,
					questionNumbers: [4],
					answeredQuestionNumbers: [4],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a5",
					skillId: SKILL_IDS[4] ?? "a5",
					title: "Area 5",
					displayName: "Area 5",
					icon: "code",
					proficiency: "needs_improvement",
					estimate: 30,
					assessmentStatus: "assessed",
					feedback: "Needs deeper examples in Area 5.",
					unassessedReason: null,
					isMustHave: false,
					questionNumbers: [5],
					answeredQuestionNumbers: [5],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a6",
					skillId: SKILL_IDS[5] ?? "a6",
					title: "Area 6",
					displayName: "Area 6",
					icon: "code",
					proficiency: "developing",
					estimate: 55,
					assessmentStatus: "assessed",
					feedback: "Developing in Area 6.",
					unassessedReason: null,
					isMustHave: false,
					questionNumbers: [6],
					answeredQuestionNumbers: [6],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a7",
					skillId: SKILL_IDS[6] ?? "a7",
					title: "Area 7",
					displayName: "Area 7",
					icon: "code",
					proficiency: "proficient",
					estimate: 78,
					assessmentStatus: "assessed",
					feedback: "Proficient in Area 7.",
					unassessedReason: null,
					isMustHave: false,
					questionNumbers: [7],
					answeredQuestionNumbers: [7],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a8",
					skillId: SKILL_IDS[7] ?? "a8",
					title: "Area 8",
					displayName: "Area 8",
					icon: "code",
					proficiency: "not_assessed",
					estimate: null,
					assessmentStatus: "insufficient_evidence",
					feedback: null,
					unassessedReason:
						"Your answer didn't provide enough assessment evidence to estimate a level yet.",
					questionNumbers: [8],
					answeredQuestionNumbers: [8],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a9",
					skillId: "a9",
					title: "Area 9",
					displayName: "Area 9",
					icon: "layers",
					proficiency: "not_assessed",
					estimate: null,
					assessmentStatus: "outside_test_coverage",
					feedback: null,
					unassessedReason:
						"This area wasn't covered in your initial Skill Test.",
					questionNumbers: [],
					answeredQuestionNumbers: [],
					unassessedQuestionNumbers: [],
				},
				{
					areaId: "a10",
					skillId: "a10",
					title: "Area 10",
					displayName: "Area 10",
					icon: "layers",
					proficiency: "not_assessed",
					estimate: null,
					assessmentStatus: "outside_test_coverage",
					feedback: null,
					unassessedReason:
						"This area wasn't covered in your initial Skill Test.",
					questionNumbers: [],
					answeredQuestionNumbers: [],
					unassessedQuestionNumbers: [],
				},
			],
		});

		const fullVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({ answeredCount: 8, totalQuestions: 8 }),
			skillMap: fullSkillMap,
		});
		const fullPreview = selectRepresentativeAssessedSkills(
			fullVm.skillCoverage.rows,
			4,
		);
		assert.equal(fullPreview.length, 4);
		assert.equal(
			fullPreview.every((row) => row.assessmentStatus === "assessed"),
			true,
		);
		// Representative selection includes needs_improvement, developing, and proficient (clamped from mastered)
		assert.equal(
			fullPreview.some((row) => row.proficiency === "needs_improvement"),
			true,
		);
		assert.equal(
			fullPreview.some((row) => row.proficiency === "developing"),
			true,
		);
		assert.equal(
			fullPreview.some((row) => row.proficiency === "proficient"),
			true,
		);
		assert.equal(
			fullVm.skillCoverage.rows.some((row) => row.proficiency === "mastered"),
			false,
		);
		const insuffRow = fullVm.skillCoverage.rows.find((r) => r.areaId === "a8");
		assert.ok(insuffRow);
		assert.equal(insuffRow.assessmentStatus, "insufficient_evidence");
		assert.equal(getSkillMapLevelIndicator(insuffRow).label, "Not assessed");

		// 3. Completely skipped (0 assessed) -> preview is empty, subtitle is honest
		const skippedSkillMap = makeSkillMap({
			summary: {
				overallMastery: 0,
				assessedAreasCount: 0,
				totalAreasCount: 13,
				unassessedAreasCount: 13,
				coveredAreasCount: 8,
			},
			skillMapNodes: partialNodes.map((n) => ({
				areaId: n.areaId,
				skillId: n.skillNodeId ?? n.areaId,
				title: n.title,
				displayName: n.displayName,
				description: n.description,
				keyTopics: n.keyTopics,
				icon: "code" as const,
				proficiency: "not_assessed" as const,
				estimate: null,
				assessmentStatus:
					n.questionNumbers.length > 0
						? ("skipped" as const)
						: ("outside_test_coverage" as const),
				feedback: null,
				unassessedReason:
					n.questionNumbers.length > 0
						? "You skipped the question for this area."
						: "This area wasn't covered in your initial Skill Test.",
				questionNumbers: n.questionNumbers,
				answeredQuestionNumbers: [],
				unassessedQuestionNumbers: n.questionNumbers,
			})),
		});
		const skippedVm = buildUnifiedDiagnosticResults({
			report: makeBaseReport({
				answeredCount: 0,
				totalQuestions: 8,
				skippedQuestionNumbers: [1, 2, 3, 4, 5, 6, 7, 8],
			}),
			skillMap: skippedSkillMap,
		});
		assert.equal(
			selectRepresentativeAssessedSkills(skippedVm.skillCoverage.rows, 4)
				.length,
			0,
		);
		assert.equal(
			buildSkillMapSheetSubtitle({
				totalAreasCount: skippedVm.skillCoverage.totalAreasCount,
				coveredAreasCount: skippedVm.skillCoverage.coveredAreasCount,
				assessedAreasCount: skippedVm.skillCoverage.assessedAreasCount,
			}),
			"Your test covered 8 of 13 skill areas. We couldn't estimate your level in any area yet.",
		);
	});
});

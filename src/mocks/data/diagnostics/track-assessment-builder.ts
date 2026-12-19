import type { CareerTrack } from "@/api/contracts/career-track";
import type {
	DiagnosticAssessment,
	DiagnosticQuestion,
} from "@/api/contracts/learner/diagnostic";
import { diagnosticAssessments } from "@/mocks/data/diagnostics/assessments";
import {
	diagnosticRubrics,
	type WrittenQuestionRubric,
} from "@/mocks/data/diagnostics/rubrics";

interface GeneratedTrackDiagnostic {
	assessment: DiagnosticAssessment;
	rubrics: Record<string, WrittenQuestionRubric>;
}

const generatedCache = new Map<string, GeneratedTrackDiagnostic>();

function formatRoleSubject(trackTitle: string): string {
	return trackTitle
		.replace(
			/\s+(Developer|Engineer|Analyst|Designer|Tester|Administrator)$/i,
			"",
		)
		.trim()
		.toLowerCase();
}

/**
 * Generates a realistic, role-specific 9-question written Skill Test and matching
 * deterministic evaluation rubrics for any Career Track that does not yet have a
 * hand-authored entry in `assessments.ts`, anchored directly to its 6 `assessmentAreas`.
 */
function buildDynamicTrackDiagnostic(
	track: CareerTrack,
): GeneratedTrackDiagnostic {
	const cached = generatedCache.get(track.slug);
	if (cached) return cached;

	const areas = track.assessmentAreas;
	const subject = formatRoleSubject(track.title);
	const a0 = areas[0] ?? {
		id: "fundamentals",
		title: "Core fundamentals",
		description: "Essential concepts behind the role",
		icon: "code" as const,
	};
	const a1 = areas[1] ?? a0;
	const a2 = areas[2] ?? a0;
	const a3 = areas[3] ?? a0;
	const a4 = areas[4] ?? a0;
	const a5 = areas[5] ?? a0;

	const specs: Array<{
		num: number;
		area: typeof a0;
		format: DiagnosticQuestion["format"];
		topic: string;
		prompt: string;
		practiceNext: string;
		keyTerms: [string[], string[], string[]];
	}> = [
		{
			num: 1,
			area: a0,
			format: "short_explanation",
			topic: `${a0.title} fundamentals`,
			prompt: `In ${track.title} work, why does a solid foundation in ${a0.title.toLowerCase()} (${a0.description.toLowerCase()}) matter before scaling a solution? Give a brief example.`,
			practiceNext: `Write a short example showing how ${a0.title.toLowerCase()} prevents downstream issues.`,
			keyTerms: [
				["foundation", "core", "prevent", "early", "reliable", "maintain"],
				["example", "case", "scenario", "when", "project", "production"],
				["impact", "error", "bug", "scale", "quality", "risk"],
			],
		},
		{
			num: 2,
			area: a1,
			format: "short_explanation",
			topic: `${a1.title} workflow`,
			prompt: `Walk through how ${a1.title.toLowerCase()} works in a typical ${subject} workflow and name one common mistake beginners make.`,
			practiceNext: `Map out the main steps of ${a1.title.toLowerCase()} and note one mistake to avoid.`,
			keyTerms: [
				["step", "flow", "process", "first", "then", "handle", "work"],
				["mistake", "pitfall", "error", "avoid", "miss", "common", "risk"],
				["check", "verify", "design", "clean", "reliable", "clear"],
			],
		},
		{
			num: 3,
			area: a2,
			format: "short_explanation",
			topic: `${a2.title} decisions`,
			prompt: `Describe a key design choice in ${a2.title.toLowerCase()} (${a2.description.toLowerCase()}) and explain why you would choose one approach over a simpler alternative.`,
			practiceNext: `Compare two approaches to ${a2.title.toLowerCase()} in two concise sentences.`,
			keyTerms: [
				["because", "reason", "since", "better", "trade-off", "why"],
				["alternative", "compare", "instead", "versus", "vs", "simpler"],
				["reliable", "clear", "scale", "consistent", "user", "system"],
			],
		},
		{
			num: 4,
			area: a3,
			format: "short_explanation",
			topic: `${a3.title} failure handling`,
			prompt: `What happens if a key step fails halfway through a ${a3.title.toLowerCase()} workflow, and how should a ${track.title} protect data or user state?`,
			practiceNext: `Trace what happens during a partial failure in ${a3.title.toLowerCase()} and write the recovery step.`,
			keyTerms: [
				["rollback", "recover", "revert", "retry", "fallback", "undo", "safe"],
				[
					"partial",
					"consistent",
					"integrity",
					"corrupt",
					"incomplete",
					"state",
				],
				["error", "fail", "log", "alert", "handle", "protect"],
			],
		},
		{
			num: 5,
			area: a2,
			format: "conceptual_comparison",
			topic: `${a2.title} trade-offs`,
			prompt: `What trade-offs do you balance between speed, clarity, and reliability when working on ${a2.title.toLowerCase()} in a team?`,
			practiceNext: `Write one speed-vs-reliability trade-off you encounter in ${a2.title.toLowerCase()}.`,
			keyTerms: [
				["trade-off", "balance", "cost", "overhead", "speed", "performance"],
				["clarity", "maintain", "team", "reliable", "simple", "complex"],
				["when", "depends", "scale", "growth", "production"],
			],
		},
		{
			num: 6,
			area: a4,
			format: "role_scenario",
			topic: `${a4.title} safeguards`,
			prompt: `Before shipping a change involving ${a4.title.toLowerCase()} (${a4.description.toLowerCase()}), what checks or safeguards should you verify beyond the happy path?`,
			practiceNext: `List three edge-case safeguards to verify for ${a4.title.toLowerCase()} before release.`,
			keyTerms: [
				[
					"edge",
					"check",
					"verify",
					"validate",
					"boundary",
					"permission",
					"guard",
				],
				["fail", "error", "unauthorized", "invalid", "risk", "safe", "protect"],
				["test", "review", "audit", "monitor", "policy", "user"],
			],
		},
		{
			num: 7,
			area: a3,
			format: "short_explanation",
			topic: `${a3.title} quality & scale`,
			prompt: `How does your approach to ${a3.title.toLowerCase()} change as usage or volume grows significantly?`,
			practiceNext: `Identify one bottleneck in ${a3.title.toLowerCase()} under growth and one way to mitigate it.`,
			keyTerms: [
				["scale", "volume", "growth", "bottleneck", "latency", "load", "limit"],
				[
					"cache",
					"index",
					"batch",
					"optimize",
					"partition",
					"monitor",
					"measure",
				],
				["trade-off", "cost", "memory", "storage", "maintain"],
			],
		},
		{
			num: 8,
			area: a5,
			format: "role_scenario",
			topic: `${a5.title} investigation`,
			prompt: `After a recent change, a ${subject} workflow starts failing intermittently for some users. How would you apply ${a5.title.toLowerCase()} to isolate the root cause?`,
			practiceNext: `Write a 4-step ${a5.title.toLowerCase()} checklist from observing evidence to confirming a fix.`,
			keyTerms: [
				["log", "metric", "evidence", "inspect", "trace", "observe", "alert"],
				["change", "diff", "release", "recent", "isolate", "narrow", "compare"],
				["reproduc", "test", "verify", "root cause", "fix"],
			],
		},
		{
			num: 9,
			area: a1,
			format: "technical_reasoning",
			topic: `${a1.title} resilience`,
			prompt: `How would you explain a technical bottleneck in ${a1.title.toLowerCase()} to a teammate and propose a practical fix?`,
			practiceNext: `Practice summarizing one ${a1.title.toLowerCase()} bottleneck, its cause, and your fix in three sentences.`,
			keyTerms: [
				["cause", "because", "bottleneck", "impact", "slow", "block"],
				[
					"fix",
					"solution",
					"mitigat",
					"improve",
					"refactor",
					"offload",
					"prevent",
				],
				["measure", "verify", "example", "team", "metric"],
			],
		},
	];

	const questions: DiagnosticQuestion[] = [];
	const rubrics: Record<string, WrittenQuestionRubric> = {};

	for (const spec of specs) {
		const qId = `${track.slug}-q${spec.num}`;
		questions.push({
			id: qId,
			skillId: spec.area.id,
			areaId: spec.area.id,
			topic: spec.topic,
			format: spec.format,
			prompt: spec.prompt,
			response: {
				type: "text",
				placeholder: "Write your answer here...",
				minWords: 20,
				maxLength: 2000,
			},
		});

		rubrics[qId] = {
			kind: "text",
			areaId: spec.area.id,
			concept: spec.topic,
			strengthHeadline: spec.area.title,
			strengthFeedback: `You gave clear, role-relevant reasoning on ${spec.area.title.toLowerCase()} and ${spec.topic.toLowerCase()}.`,
			weaknessHeadline: spec.area.title,
			weaknessSummary: `In question ${spec.num}, your answer touched on ${spec.topic.toLowerCase()} but missed key recovery or trade-off details.`,
			missingConceptHeadline: spec.topic,
			missingConceptDetail: `In question ${spec.num}, you did not cover the core safeguards behind ${spec.topic.toLowerCase()}.`,
			communicationHeadline: "Explain your reasoning",
			communicationTerseFeedback: `In question ${spec.num}, expand your conclusion with why your choice fits better than alternatives.`,
			priorityTitle: spec.area.title,
			priorityReason: `Your answer in question ${spec.num} missed core ${spec.topic.toLowerCase()} details.`,
			practiceNext: spec.practiceNext,
			keyIdeas: [
				{
					label: `core ${spec.topic.toLowerCase()} mechanics`,
					terms: spec.keyTerms[0],
					missingDetail: `explaining the core mechanics of ${spec.topic.toLowerCase()}`,
				},
				{
					label: "reasoning and edge cases",
					terms: spec.keyTerms[1],
					missingDetail: "covering failure modes or edge cases",
				},
				{
					label: "practical verification or impact",
					terms: spec.keyTerms[2],
					missingDetail: "connecting your answer to practical impact",
				},
			],
		};
	}

	const assessment: DiagnosticAssessment = {
		id: `diag-${track.slug}-v2`,
		careerTrackSlug: track.slug,
		title: `${track.title} Skill Test`,
		version: "2.0.0",
		description: `A baseline assessment covering the core ${subject} areas required for a ${track.title}.`,
		estimatedMinutes: 25,
		timeLimitMinutes: null,
		skillCategories: areas.map((area) => ({
			id: area.id,
			name: area.title,
			description: area.description,
		})),
		questionFormats: [
			"short_explanation",
			"conceptual_comparison",
			"technical_reasoning",
			"role_scenario",
		],
		questions,
	};

	const result = { assessment, rubrics };
	generatedCache.set(track.slug, result);
	return result;
}

export function getAssessmentForTrack(
	track: CareerTrack,
): DiagnosticAssessment {
	const curated = diagnosticAssessments.find(
		(item) => item.careerTrackSlug === track.slug,
	);
	if (curated) return curated;
	return buildDynamicTrackDiagnostic(track).assessment;
}

export function getRubricForQuestion(
	track: CareerTrack,
	questionId: string,
): WrittenQuestionRubric | undefined {
	if (diagnosticRubrics[questionId]) return diagnosticRubrics[questionId];
	return buildDynamicTrackDiagnostic(track).rubrics[questionId];
}

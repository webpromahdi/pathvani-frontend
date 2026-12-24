import type { CareerTrack } from "@/api/contracts/career-track";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type { DiagnosticSummaryDto } from "@/api/contracts/learner/learner";
import { LEARNER_ROUTES } from "@/config/routes";

export interface CompletedDiagnosticHighlights {
	answeredCount: number;
	totalQuestions: number;
	assessedAreasCount: number | null;
	totalAreasCount: number | null;
	highlights: Array<{
		id: "strength" | "coverage" | "focus";
		label: string;
		text: string;
	}>;
	resultsHref: string;
}

export function buildCompletedDiagnosticHighlightsFromSummary(
	summary: DiagnosticSummaryDto,
): CompletedDiagnosticHighlights {
	const highlights: CompletedDiagnosticHighlights["highlights"] = [];

	if (summary.summaryLines.report) {
		highlights.push({
			id: "strength",
			label: "Baseline finding",
			text: summary.summaryLines.report,
		});
	}

	if (summary.summaryLines.skillMap) {
		highlights.push({
			id: "coverage",
			label: "Skill coverage",
			text: summary.summaryLines.skillMap,
		});
	}

	if (summary.summaryLines.priorities) {
		highlights.push({
			id: "focus",
			label: "Focus next",
			text: summary.summaryLines.priorities,
		});
	}

	return {
		answeredCount: summary.answeredCount,
		totalQuestions: summary.totalQuestions,
		assessedAreasCount: summary.skillMapCoverage.assessedAreasCount,
		totalAreasCount: summary.skillMapCoverage.totalAreasCount,
		highlights,
		resultsHref: LEARNER_ROUTES.report,
	};
}

const NUMBER_WORDS: Record<number, string> = {
	1: "one",
	2: "two",
	3: "three",
	4: "four",
	5: "five",
	6: "six",
	7: "seven",
	8: "eight",
	9: "nine",
	10: "ten",
	11: "eleven",
	12: "twelve",
};

const PRESERVE_CAPITALIZATION_PATTERN =
	/^(?:[A-Z0-9]{2,}|JavaScript|TypeScript|React|Node\.js|Next\.js|Python|Linux|Docker|Kubernetes|Git|PostgreSQL|MySQL|MongoDB|Redis|GraphQL)\b/;

export function formatRoleSubject(trackTitle: string): string {
	const stripped = trackTitle
		.replace(
			/\s+(Developer|Engineer|Analyst|Designer|Tester|Administrator)$/i,
			"",
		)
		.trim()
		.toLowerCase();
	return stripped || trackTitle.toLowerCase();
}

export function formatInlineTopic(topic: string): string {
	const trimmed = topic.trim();
	if (!trimmed) return "";
	if (PRESERVE_CAPITALIZATION_PATTERN.test(trimmed)) {
		return trimmed;
	}
	return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

export function formatAreaCountWord(count: number): string {
	return NUMBER_WORDS[count] ?? String(count);
}

export function buildCompletedDiagnosticHighlightsFromReport(
	report: SkillGapReport,
	track: Pick<CareerTrack, "title" | "assessmentAreas">,
): CompletedDiagnosticHighlights {
	const strengthHeadline = report.findings.strengths.headline.trim();
	const reportLine =
		report.answeredCount > 0 && strengthHeadline
			? `Your strongest area is ${formatInlineTopic(strengthHeadline)}.`
			: "Review your initial skill gaps and written feedback.";

	const totalAreasCount =
		report.skillMapNodes.length > 0
			? report.skillMapNodes.length
			: track.assessmentAreas.length > 0
				? track.assessmentAreas.length
				: report.skills.length;
	const assessedAreasCount =
		report.skillMapNodes.length > 0
			? report.skillMapNodes.filter(
					(node) =>
						node.proficiency !== "not_assessed" &&
						node.answeredQuestionNumbers.length > 0,
				).length
			: report.skills.filter((s) => s.estimate !== null).length;

	const roleSubject = formatRoleSubject(track.title);
	const skillMapLine =
		totalAreasCount > 0
			? `Initial levels across ${formatAreaCountWord(totalAreasCount)} ${roleSubject} ${totalAreasCount === 1 ? "area" : "areas"} (${assessedAreasCount} of ${totalAreasCount} assessed).`
			: `Review your initial skill levels across key ${roleSubject} areas.`;

	const firstPriority = report.priorities[0]?.title.trim();
	const secondPriority = report.priorities[1]?.title.trim();
	const prioritiesLine =
		firstPriority && secondPriority
			? `Start with ${formatInlineTopic(firstPriority)}, then review ${formatInlineTopic(secondPriority)}.`
			: firstPriority
				? `Start with ${formatInlineTopic(firstPriority)}.`
				: report.answeredCount === 0
					? "No preparation priorities were ranked because no questions were answered."
					: "Review your Skill Test Results to see your next focus areas.";

	return {
		answeredCount: report.answeredCount,
		totalQuestions: report.totalQuestions,
		assessedAreasCount,
		totalAreasCount,
		highlights: [
			{ id: "strength", label: "Baseline finding", text: reportLine },
			{ id: "coverage", label: "Skill coverage", text: skillMapLine },
			{ id: "focus", label: "Focus next", text: prioritiesLine },
		],
		resultsHref: LEARNER_ROUTES.report,
	};
}

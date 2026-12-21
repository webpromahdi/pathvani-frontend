import type { CareerTrack } from "@/api/contracts/career-track";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type { DiagnosticSummaryDto } from "@/api/contracts/learner/learner";
import { LEARNER_ROUTES } from "@/config/routes";

export type SkillTestResultRowId = "report" | "skill-map" | "priorities";

export interface SkillTestResultRow {
	id: SkillTestResultRowId;
	title: string;
	description: string;
	href: string;
}

export function buildSkillTestResultRowsFromSummary(
	summary: DiagnosticSummaryDto,
): SkillTestResultRow[] {
	return [
		{
			id: "report",
			title: "Skill-Gap Report",
			description: summary.summaryLines.report,
			href: LEARNER_ROUTES.reportTab("report"),
		},
		{
			id: "skill-map",
			title: "Initial Skill Map",
			description: summary.summaryLines.skillMap,
			href: LEARNER_ROUTES.reportTab("skill-map"),
		},
		{
			id: "priorities",
			title: "Preparation Priorities",
			description: summary.summaryLines.priorities,
			href: LEARNER_ROUTES.reportTab("priorities"),
		},
	];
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

export function buildSkillTestResultRows(
	report: SkillGapReport,
	track: Pick<CareerTrack, "title" | "assessmentAreas">,
): SkillTestResultRow[] {
	const strengthHeadline = report.findings.strengths.headline.trim();
	const reportDescription =
		report.answeredCount > 0 && strengthHeadline
			? `Your strongest area is ${formatInlineTopic(strengthHeadline)}.`
			: "Review your initial skill gaps and written feedback.";

	const areaCount =
		report.skillMapNodes.length > 0
			? report.skillMapNodes.length
			: track.assessmentAreas.length > 0
				? track.assessmentAreas.length
				: report.skills.length;
	const roleSubject = formatRoleSubject(track.title);
	const skillMapDescription =
		areaCount > 0
			? `See your skill levels across ${formatAreaCountWord(areaCount)} ${roleSubject} ${areaCount === 1 ? "area" : "areas"}.`
			: `See your initial skill levels across key ${roleSubject} areas.`;

	const firstPriority = report.priorities[0]?.title.trim();
	const secondPriority = report.priorities[1]?.title.trim();
	const prioritiesDescription =
		firstPriority && secondPriority
			? `Start with ${formatInlineTopic(firstPriority)}, then review ${formatInlineTopic(secondPriority)}.`
			: firstPriority
				? `Start with ${formatInlineTopic(firstPriority)}.`
				: "See which topics to focus on first based on your answers.";

	return [
		{
			id: "report",
			title: "Skill-Gap Report",
			description: reportDescription,
			href: LEARNER_ROUTES.reportTab("report"),
		},
		{
			id: "skill-map",
			title: "Initial Skill Map",
			description: skillMapDescription,
			href: LEARNER_ROUTES.reportTab("skill-map"),
		},
		{
			id: "priorities",
			title: "Preparation Priorities",
			description: prioritiesDescription,
			href: LEARNER_ROUTES.reportTab("priorities"),
		},
	];
}

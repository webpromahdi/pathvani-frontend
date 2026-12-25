import type {
	DiagnosticCvAlignmentLevel,
	DiagnosticCvComparisonTestResult,
	DiagnosticCvDocumentStatus,
	DiagnosticCvExtractedDetails,
	DiagnosticCvSkillCategories,
} from "@/api/contracts/learner/diagnostic";
import type {
	UnifiedDiagnosticResultsViewModel,
	UnifiedSkillCoverageRow,
} from "@/features/learner/diagnose/lib/unified-results";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

export type ResultBadgeTone = "good" | "warn" | "neutral";

export type DiagnosticSheetPanel = "map" | "qs" | "cv" | "how";

export interface SkillMapLevelIndicator {
	label: string;
	dotClassName: string;
	tone: ResultBadgeTone;
}

export interface SkillGapReportItem {
	id: string;
	title: string;
	detail: string;
	questionNumbers: number[];
}

export interface CvCardSummary {
	statusLabel: string;
	statusTone: ResultBadgeTone;
	skills: string[];
	skillsCount: number;
	distinctionNote: string;
	hasExtractedDetails: boolean;
}

export interface CvOverviewAlignmentIndicator {
	label: string;
	dotClassName: string;
	textClassName: string;
}

export interface CvOverviewExtractedGroup {
	id: "education" | "experience" | "projects" | "certifications";
	label: string;
	items: string[];
}

export interface CvOverviewPresentation {
	subtitle: string;
	fileName: string | null;
	documentStatus: DiagnosticCvDocumentStatus;
	processingLabel: string;
	processingTone: ResultBadgeTone;
	expiryLabel: string | null;
	isExpired: boolean;
	showAlignmentSection: boolean;
	alignmentIndicator: CvOverviewAlignmentIndicator;
	professionalBackground: string | null;
	targetTrackName: string;
	alignmentExplanation: string;
	skillCategories: DiagnosticCvSkillCategories;
	totalSkillsCount: number;
	skillsToExplore: string[];
	skillsToExploreNote: string;
	extractedGroups: CvOverviewExtractedGroup[];
	extractedAccordionTitle: string | null;
	hasCvAttached: boolean;
}

export function getSkillMapBadge(row: UnifiedSkillCoverageRow): {
	label: string;
	tone: ResultBadgeTone;
} {
	switch (row.proficiency) {
		case "proficient":
		case "mastered":
			return { label: "Proficient", tone: "good" };
		case "needs_improvement":
			return { label: "Needs improvement", tone: "warn" };
		case "developing":
			return { label: "Developing", tone: "warn" };
		case "not_assessed":
			if (row.answeredQuestions > 0) {
				return { label: "No result", tone: "neutral" };
			}
			if (row.unassessedQuestionNumbers.length > 0) {
				return { label: "Skipped", tone: "neutral" };
			}
			return { label: "Not covered", tone: "neutral" };
	}
}

export function getSkillMapLevelIndicator(
	row: UnifiedSkillCoverageRow,
): SkillMapLevelIndicator {
	if (row.assessmentStatus !== "assessed") {
		return {
			label: "Not assessed",
			dotClassName: "bg-muted-foreground/45",
			tone: "neutral",
		};
	}

	switch (row.proficiency) {
		case "proficient":
		case "mastered":
			return {
				label: "Proficient",
				dotClassName: "bg-success",
				tone: "good",
			};
		case "developing":
			return {
				label: "Developing",
				dotClassName: "bg-chart-2",
				tone: "warn",
			};
		case "needs_improvement":
			return {
				label: "Needs improvement",
				dotClassName: "bg-warning",
				tone: "warn",
			};
		case "not_assessed":
			return {
				label: "Not assessed",
				dotClassName: "bg-muted-foreground/45",
				tone: "neutral",
			};
	}
}

/**
 * Places assessed skills first so the preview table immediately highlights
 * evaluated skills before unassessed track skills, while preserving stable order.
 */
export function sortSkillCoverageForPreview(
	rows: readonly UnifiedSkillCoverageRow[],
): UnifiedSkillCoverageRow[] {
	const assessed: UnifiedSkillCoverageRow[] = [];
	const unassessed: UnifiedSkillCoverageRow[] = [];

	for (const row of rows) {
		if (row.assessmentStatus === "assessed") {
			assessed.push(row);
		} else {
			unassessed.push(row);
		}
	}

	return [...assessed, ...unassessed];
}

/**
 * Selects up to `limit` (default 4) representative **assessed** skills for the
 * main "Your Skill Map" preview table. Never includes unassessed skills.
 * When more than `limit` skills were assessed, round-robins across proficiency
 * levels (`needs_improvement`, `developing`, `proficient`) prioritizing must-have
 * areas so the preview gives a balanced snapshot across strengths and gaps.
 */
export function selectRepresentativeAssessedSkills(
	rows: readonly UnifiedSkillCoverageRow[],
	limit = 4,
): UnifiedSkillCoverageRow[] {
	const indexed = rows
		.map((row, index) => ({ row, index }))
		.filter(({ row }) => row.assessmentStatus === "assessed");

	if (indexed.length <= limit) {
		return indexed.map(({ row }) => row);
	}

	const byLevel: Record<
		"needs_improvement" | "developing" | "proficient",
		Array<{ row: UnifiedSkillCoverageRow; index: number }>
	> = {
		needs_improvement: [],
		developing: [],
		proficient: [],
	};

	for (const entry of indexed) {
		if (entry.row.proficiency === "needs_improvement") {
			byLevel.needs_improvement.push(entry);
		} else if (entry.row.proficiency === "developing") {
			byLevel.developing.push(entry);
		} else {
			byLevel.proficient.push(entry);
		}
	}

	for (const bucket of Object.values(byLevel)) {
		bucket.sort(
			(a, b) =>
				Number(b.row.isMustHave) - Number(a.row.isMustHave) ||
				a.index - b.index,
		);
	}

	const order: Array<"needs_improvement" | "developing" | "proficient"> = [
		"needs_improvement",
		"developing",
		"proficient",
	];
	const chosen: Array<{ row: UnifiedSkillCoverageRow; index: number }> = [];
	const cursors: Record<string, number> = {
		needs_improvement: 0,
		developing: 0,
		proficient: 0,
	};

	while (chosen.length < limit) {
		let pickedInPass = false;
		for (const level of order) {
			if (chosen.length >= limit) break;
			const cursor = cursors[level] ?? 0;
			const next = byLevel[level][cursor];
			if (next) {
				chosen.push(next);
				cursors[level] = cursor + 1;
				pickedInPass = true;
			}
		}
		if (!pickedInPass) break;
	}

	return chosen.sort((a, b) => a.index - b.index).map(({ row }) => row);
}

export function buildSkillMapUnassessedSummaryNote(params: {
	totalAreasCount: number;
	assessedAreasCount: number;
	unassessedAreasCount: number;
	previewCount: number;
}): string | null {
	const {
		totalAreasCount,
		assessedAreasCount,
		unassessedAreasCount,
		previewCount,
	} = params;

	if (totalAreasCount === 0 || assessedAreasCount === 0) {
		return null;
	}

	if (unassessedAreasCount > 0) {
		const areaWord = unassessedAreasCount === 1 ? "area" : "areas";
		const pronounVerb =
			unassessedAreasCount === 1 ? "It doesn't" : "They don't";
		if (assessedAreasCount > previewCount) {
			return `Showing ${previewCount} of ${assessedAreasCount} assessed areas. The other ${unassessedAreasCount} ${areaWord} had no assessment result. ${pronounVerb} lower your score.`;
		}
		return `The other ${unassessedAreasCount} ${areaWord} had no assessment result. ${pronounVerb} lower your score.`;
	}

	if (assessedAreasCount > previewCount) {
		return `Showing ${previewCount} of ${assessedAreasCount} assessed areas across this track.`;
	}

	return `All ${totalAreasCount} skill ${totalAreasCount === 1 ? "area" : "areas"} in this track were assessed in your test.`;
}

export function buildSkillMapSheetSubtitle(params: {
	totalAreasCount: number;
	coveredAreasCount: number;
	assessedAreasCount: number;
}): string {
	const { totalAreasCount, coveredAreasCount, assessedAreasCount } = params;
	if (totalAreasCount === 0) {
		return "Skill areas for this track are not available yet.";
	}

	const coverageSentence =
		coveredAreasCount === 0
			? `This track covers ${totalAreasCount} skill ${totalAreasCount === 1 ? "area" : "areas"}.`
			: coveredAreasCount >= totalAreasCount
				? `Your test covered all ${totalAreasCount} skill ${totalAreasCount === 1 ? "area" : "areas"}.`
				: `Your test covered ${coveredAreasCount} of ${totalAreasCount} skill areas.`;

	const estimateSentence =
		assessedAreasCount === 0
			? "We couldn't estimate your level in any area yet."
			: `We could estimate your level in ${assessedAreasCount} ${assessedAreasCount === 1 ? "area" : "areas"}.`;

	return `${coverageSentence} ${estimateSentence}`;
}

export function getCvComparisonTestBadge(
	testResult: DiagnosticCvComparisonTestResult,
): {
	label: string;
	tone: ResultBadgeTone;
} {
	switch (testResult) {
		case "proficient":
			return { label: "Proficient", tone: "good" };
		case "developing":
			return { label: "Developing", tone: "warn" };
		case "needs_improvement":
			return { label: "Needs improvement", tone: "warn" };
		case "skipped":
			return { label: "Skipped", tone: "neutral" };
		case "no_result":
			return { label: "No result", tone: "neutral" };
		case "not_tested":
			return { label: "Not tested", tone: "neutral" };
	}
}

export function buildOverviewSubtitle(
	viewModel: UnifiedDiagnosticResultsViewModel,
): string {
	const { overview, incompleteReport } = viewModel;
	const unratedCount = incompleteReport.missingEvaluationQuestionNumbers.length;

	if (overview.answeredCount === 0) {
		return "No questions were answered yet. Skipped questions don't count against you.";
	}

	if (unratedCount > 0) {
		const ratedCount = Math.max(0, overview.answeredCount - unratedCount);
		const ratedPhrase =
			ratedCount === 1 ? "one rated answer" : `${ratedCount} rated answers`;
		return `These results are based on ${ratedPhrase} (${unratedCount} more awaiting evaluation). Skipped questions don't count against you.`;
	}

	const answerPhrase =
		overview.answeredCount === 1
			? "one answer"
			: overview.skippedCount === 0 && overview.totalQuestions > 0
				? `all ${overview.answeredCount} answers`
				: `${overview.answeredCount} answers`;

	if (overview.skippedCount > 0) {
		return `These results are based on ${answerPhrase}. Skipped questions don't count against you.`;
	}

	return `These results are based on ${answerPhrase}.`;
}

export function buildSkillGapItems(
	viewModel: UnifiedDiagnosticResultsViewModel,
): SkillGapReportItem[] {
	const items: SkillGapReportItem[] = [];
	const seenTitles = new Set<string>();

	const pushItem = (item: SkillGapReportItem) => {
		const key = item.title.trim().toLowerCase();
		if (!key || seenTitles.has(key)) return;
		seenTitles.add(key);
		items.push(item);
	};

	// Prefer backend-synthesized, concept-level skillGapItems whenever present
	if (viewModel.areasToImprove.hasAuthoritativeSkillGapItems) {
		for (const gap of viewModel.areasToImprove.skillGapItems) {
			pushItem({
				id: gap.id,
				title: gap.title,
				detail: gap.detail,
				questionNumbers: gap.questionNumbers,
			});
		}
		return items;
	}

	for (const priority of viewModel.areasToImprove.items) {
		pushItem({
			id: `gap-${priority.id}`,
			title: priority.title,
			detail: priority.whatToImprove,
			questionNumbers: priority.questionNumbers,
		});
	}

	for (const obs of viewModel.areasToImprove.additionalObservations) {
		pushItem({
			id: `gap-obs-${obs.kind}-${obs.headline}`,
			title: obs.headline,
			detail: obs.detail,
			questionNumbers: obs.questionNumbers,
		});
	}

	// If no priorities/additional observations were populated, check assessed question feedback directly
	if (items.length === 0) {
		for (const fb of viewModel.questionFeedback.items) {
			if (fb.status !== "assessed") continue;
			const detail =
				fb.improvementNote?.trim() ||
				(fb.missingOrIncorrect.length > 0
					? `Your answer did not yet cover ${fb.missingOrIncorrect.join(", ")}.`
					: "");
			if (!detail) continue;
			pushItem({
				id: `gap-q-${fb.questionNumber}`,
				title: fb.areaTitle || fb.topic,
				detail,
				questionNumbers: [fb.questionNumber],
			});
		}
	}

	return items;
}

export function buildCvCardSummary(
	viewModel: UnifiedDiagnosticResultsViewModel,
): CvCardSummary {
	const { cvComparison, assessmentDetails } = viewModel;
	const { cvStatus } = assessmentDetails;
	const overview = cvComparison.overview;

	const skillSet = new Set<string>();
	if (overview?.documentStatus !== "incorrect_document") {
		for (const skill of overview?.skillCategories.relevant ?? []) {
			if (skill.trim()) skillSet.add(skill.trim());
		}
		for (const skill of overview?.skillCategories.transferable ?? []) {
			if (skill.trim()) skillSet.add(skill.trim());
		}
		for (const skill of overview?.skillCategories.other ?? []) {
			if (skill.trim()) skillSet.add(skill.trim());
		}
		for (const item of cvComparison.items) {
			if (item.skill.trim()) skillSet.add(item.skill.trim());
		}
		for (const skill of cvComparison.extractedDetails?.skills ?? []) {
			if (skill.trim()) skillSet.add(skill.trim());
		}
	}
	const skills = Array.from(skillSet);

	const extractedDetails = cvComparison.extractedDetails;
	const hasExtractedDetails =
		skills.length > 0 ||
		Boolean(extractedDetails?.education.length) ||
		Boolean(extractedDetails?.experience.length) ||
		Boolean(extractedDetails?.projects.length) ||
		Boolean(extractedDetails?.certifications.length);

	const isProcessed =
		overview?.documentStatus === "processed" ||
		(!overview &&
			(cvComparison.cvTextExtracted === true ||
				cvStatus.extractionStatus === "extracted" ||
				cvComparison.status === "compared" ||
				cvComparison.status === "no_cv_skills_detected"));

	let statusLabel = "CV attached";
	let statusTone: ResultBadgeTone = "neutral";

	if (overview?.documentStatus === "incorrect_document") {
		statusLabel = "Not recognized as a CV";
		statusTone = "warn";
	} else if (overview?.documentStatus === "insufficient_info") {
		statusLabel = "Limited CV details";
		statusTone = "warn";
	} else if (
		overview?.documentStatus === "parsing_failed" ||
		cvComparison.status === "cv_text_unavailable" ||
		cvStatus.extractionStatus === "unavailable"
	) {
		statusLabel = "CV text unavailable";
		statusTone = "warn";
	} else if (
		overview?.documentStatus === "expired" ||
		(cvStatus.isExpired && !isProcessed)
	) {
		statusLabel = "CV expired";
		statusTone = "warn";
	} else if (overview?.documentStatus === "not_uploaded") {
		statusLabel = "No CV uploaded";
		statusTone = "neutral";
	} else if (isProcessed) {
		statusLabel = "CV successfully processed";
		statusTone = "good";
	} else if (!cvStatus.hasCurrentCv) {
		statusLabel = "No CV uploaded";
		statusTone = "neutral";
	}

	const assessedCvItems = cvComparison.items.filter(
		(item) =>
			item.testResult === "proficient" ||
			item.testResult === "developing" ||
			item.testResult === "needs_improvement",
	);

	let distinctionNote: string;
	if (overview?.documentStatus === "incorrect_document") {
		distinctionNote = overview.alignmentExplanation;
	} else if (overview?.documentStatus === "insufficient_info") {
		distinctionNote = overview.alignmentExplanation;
	} else if (!isProcessed) {
		distinctionNote = overview?.alignmentExplanation || cvComparison.note;
	} else if (skills.length === 0) {
		distinctionNote =
			"Your CV was processed, but no specific technical skills were detected. Only your Skill Test answers determine skill levels.";
	} else if (assessedCvItems.length === 0) {
		distinctionNote =
			"These skills were listed on your CV and weren't assessed in this test.";
	} else if (assessedCvItems.length === cvComparison.items.length) {
		distinctionNote =
			"These skills were listed on your CV and compared with your test answers. Only your test answers determine skill levels.";
	} else {
		distinctionNote = `${assessedCvItems.length} of these CV skills were covered in your test answers; the rest weren't assessed. Only your test answers determine skill levels.`;
	}

	return {
		statusLabel,
		statusTone,
		skills,
		skillsCount: skills.length,
		distinctionNote,
		hasExtractedDetails,
	};
}

export function getCvAlignmentIndicator(
	level: DiagnosticCvAlignmentLevel,
	label: string,
): CvOverviewAlignmentIndicator {
	switch (level) {
		case "strong_alignment":
			return {
				label,
				dotClassName: "bg-success",
				textClassName: "text-success",
			};
		case "partial_overlap":
		case "early_stage":
			return {
				label,
				dotClassName: "bg-chart-2",
				textClassName: "text-primary",
			};
		case "limited_overlap":
		case "unrelated_background":
			return {
				label,
				dotClassName: "bg-warning",
				textClassName: "text-warning",
			};
		case "unable_to_assess":
			return {
				label,
				dotClassName: "bg-muted-foreground/50",
				textClassName: "text-muted-foreground",
			};
	}
}

export function formatCvDetailsAccordionTitle(
	groups: readonly CvOverviewExtractedGroup[],
): string | null {
	if (groups.length === 0) return null;
	const labels = groups.map((group, index) => {
		const raw =
			group.id === "experience" ? "experience" : group.label.toLowerCase();
		return index === 0 ? `${raw.charAt(0).toUpperCase()}${raw.slice(1)}` : raw;
	});
	if (labels.length === 1) return labels[0] ?? null;
	if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
	return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

function buildExtractedGroups(
	details: DiagnosticCvExtractedDetails | undefined,
): CvOverviewExtractedGroup[] {
	if (!details) return [];
	const groups: CvOverviewExtractedGroup[] = [];
	if (details.education.length > 0) {
		groups.push({
			id: "education",
			label: "Education",
			items: details.education,
		});
	}
	if (details.experience.length > 0) {
		groups.push({
			id: "experience",
			label: "Work experience",
			items: details.experience,
		});
	}
	if (details.projects.length > 0) {
		groups.push({
			id: "projects",
			label: "Projects",
			items: details.projects,
		});
	}
	if (details.certifications.length > 0) {
		groups.push({
			id: "certifications",
			label: "Certifications",
			items: details.certifications,
		});
	}
	return groups;
}

export function buildCvOverviewPresentation(
	viewModel: UnifiedDiagnosticResultsViewModel,
): CvOverviewPresentation {
	const { cvComparison, assessmentDetails } = viewModel;
	const { cvStatus } = assessmentDetails;
	const overview = cvComparison.overview;

	const fileName =
		cvStatus.fileName ?? cvComparison.sourceFile?.fileName ?? null;
	const expiresAt =
		cvStatus.expiresAt ?? cvComparison.sourceFile?.expiresAt ?? null;
	const isExpired = Boolean(
		cvStatus.isExpired || (expiresAt && Date.parse(expiresAt) <= Date.now()),
	);

	// Resolve document status (prefer authoritative backend overview, fall back cleanly for legacy reports)
	let documentStatus: DiagnosticCvDocumentStatus;
	if (overview?.documentStatus) {
		documentStatus = overview.documentStatus;
	} else if (
		cvComparison.status === "cv_text_unavailable" ||
		cvStatus.extractionStatus === "unavailable"
	) {
		documentStatus = "parsing_failed";
	} else if (!fileName) {
		documentStatus = "not_uploaded";
	} else if (
		cvComparison.items.length > 0 ||
		cvComparison.extractedDetails?.skills.length ||
		cvComparison.status === "compared" ||
		cvComparison.status === "no_cv_skills_detected"
	) {
		documentStatus = "processed";
	} else if (isExpired) {
		documentStatus = "expired";
	} else {
		documentStatus = "insufficient_info";
	}

	const processingLabel =
		overview?.processingLabel ??
		(documentStatus === "processed"
			? "CV processed"
			: documentStatus === "insufficient_info"
				? "Limited details found"
				: documentStatus === "incorrect_document"
					? "Not recognized as a CV"
					: documentStatus === "parsing_failed"
						? "Could not read CV text"
						: documentStatus === "expired"
							? "Original file expired"
							: "No CV uploaded");

	const processingTone: ResultBadgeTone =
		documentStatus === "processed"
			? "good"
			: documentStatus === "not_uploaded"
				? "neutral"
				: "warn";

	let expiryLabel: string | null = null;
	if (fileName && documentStatus !== "expired") {
		if (isExpired) {
			expiryLabel = "Original file expired";
		} else if (expiresAt) {
			expiryLabel = `Expires ${formatIsoTimestampInDhaka(expiresAt)}`;
		}
	}

	// Skills categories
	const skillCategories: DiagnosticCvSkillCategories =
		documentStatus === "incorrect_document" ||
		documentStatus === "parsing_failed" ||
		documentStatus === "not_uploaded"
			? { relevant: [], transferable: [], other: [] }
			: overview?.skillCategories
				? overview.skillCategories
				: {
						relevant: cvComparison.items
							.filter((item) => Boolean(item.matchedAreaId))
							.map((item) => item.skill),
						transferable: [],
						other: cvComparison.items
							.filter((item) => !item.matchedAreaId)
							.map((item) => item.skill),
					};

	const totalSkillsCount =
		skillCategories.relevant.length +
		skillCategories.transferable.length +
		skillCategories.other.length;

	const skillsToExplore =
		documentStatus === "incorrect_document" ||
		documentStatus === "parsing_failed" ||
		documentStatus === "expired" ||
		documentStatus === "not_uploaded"
			? []
			: (overview?.skillsToExplore ?? []);

	const extractedGroups =
		documentStatus === "incorrect_document" ||
		documentStatus === "parsing_failed" ||
		documentStatus === "not_uploaded"
			? []
			: buildExtractedGroups(cvComparison.extractedDetails);

	const alignmentLevel: DiagnosticCvAlignmentLevel =
		overview?.alignmentLevel ??
		(skillCategories.relevant.length >= 2
			? "strong_alignment"
			: skillCategories.relevant.length >= 1
				? "partial_overlap"
				: totalSkillsCount > 0
					? "limited_overlap"
					: "unable_to_assess");

	const alignmentLabel =
		overview?.alignmentLabel ??
		(alignmentLevel === "strong_alignment"
			? "Strong alignment"
			: alignmentLevel === "partial_overlap"
				? "Partial overlap"
				: alignmentLevel === "limited_overlap"
					? "Limited overlap"
					: alignmentLevel === "unrelated_background"
						? "Different field"
						: alignmentLevel === "early_stage"
							? "Early foundation"
							: "Unable to assess");

	const targetTrackName =
		overview?.targetTrackName || assessmentDetails.careerTrackTitle;

	const alignmentExplanation =
		overview?.alignmentExplanation || cvComparison.note;

	return {
		subtitle:
			documentStatus === "not_uploaded"
				? "Upload your CV to see how your background relates to this track."
				: "Here's what we found in the CV you uploaded.",
		fileName,
		documentStatus,
		processingLabel,
		processingTone,
		expiryLabel,
		isExpired,
		showAlignmentSection: documentStatus !== "not_uploaded",
		alignmentIndicator: getCvAlignmentIndicator(alignmentLevel, alignmentLabel),
		professionalBackground: overview?.professionalBackground ?? null,
		targetTrackName,
		alignmentExplanation,
		skillCategories,
		totalSkillsCount,
		skillsToExplore,
		skillsToExploreNote:
			overview?.skillsToExploreNote ??
			"We didn't find these in your CV. Only your test answers determine your skill levels.",
		extractedGroups,
		extractedAccordionTitle: formatCvDetailsAccordionTitle(extractedGroups),
		hasCvAttached: Boolean(fileName),
	};
}

export function buildOverviewHeadline(
	viewModel: UnifiedDiagnosticResultsViewModel,
): {
	primaryLine: string;
	skippedLine: string | null;
} {
	const {
		overview,
		strengths,
		areasToImprove,
		questionFeedback,
		incompleteReport,
	} = viewModel;
	const unratedQuestionNumbers =
		incompleteReport.missingEvaluationQuestionNumbers;
	const skippedLine =
		overview.skippedCount > 0
			? `You skipped ${overview.skippedCount} ${overview.skippedCount === 1 ? "question" : "questions"}.`
			: null;

	if (overview.answeredCount === 0) {
		return {
			primaryLine: "No questions were answered yet.",
			skippedLine,
		};
	}

	if (unratedQuestionNumbers.length > 0 && areasToImprove.items.length === 0) {
		const assessedQuestionsCount = questionFeedback.items.filter(
			(item) => item.status === "assessed",
		).length;
		const unratedCount = unratedQuestionNumbers.length;
		return {
			primaryLine: `${assessedQuestionsCount} ${assessedQuestionsCount === 1 ? "answer has" : "answers have"} results. ${unratedCount} more ${unratedCount === 1 ? "has" : "have"} no rating.`,
			skippedLine,
		};
	}

	const strengthCount = strengths.items.length;
	const improveCount = areasToImprove.items.length;

	if (strengthCount > 0 && improveCount > 0) {
		return {
			primaryLine: `${strengthCount} ${strengthCount === 1 ? "strength" : "strengths"} and ${improveCount} ${improveCount === 1 ? "area" : "areas"} to improve.`,
			skippedLine,
		};
	}

	if (
		areasToImprove.emptyReason === "no_priority_gaps" &&
		overview.assessedAreasCount > 0
	) {
		return {
			primaryLine: `All ${overview.assessedAreasCount} assessed ${overview.assessedAreasCount === 1 ? "skill is" : "skills are"} proficient.`,
			skippedLine,
		};
	}

	if (improveCount > 0) {
		return {
			primaryLine: `${improveCount} ${improveCount === 1 ? "area" : "areas"} to improve identified.`,
			skippedLine,
		};
	}

	if (strengthCount > 0) {
		return {
			primaryLine: `${strengthCount} ${strengthCount === 1 ? "strength" : "strengths"} identified from your answers.`,
			skippedLine,
		};
	}

	return {
		primaryLine: overview.summary,
		skippedLine,
	};
}

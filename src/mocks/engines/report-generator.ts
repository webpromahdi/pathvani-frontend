import type { AssessmentResponse } from "@/api/contracts/assessment";
import type { CareerTrack } from "@/api/contracts/career-track";
import type {
	ConceptAssessment,
	DiagnosticAssessment,
	DiagnosticAttempt,
	InitialSkillMapNode,
	PreparationRecommendation,
	ProficiencyLevel,
	SkillAssessment,
	SkillGapFinding,
	SkillGapReport,
	UnassessedAreaNotice,
} from "@/api/contracts/learner/diagnostic";
import type { WrittenQuestionRubric } from "@/mocks/data/diagnostics/rubrics";
import { skillRelevance } from "@/mocks/data/diagnostics/skill-guidance";
import { getRubricForQuestion } from "@/mocks/data/diagnostics/track-assessment-builder";

/*
 * MOCK EVALUATION. Deterministic rules that stand in for the AI Gateway's
 * Skill-Gap Report. The same answers always produce the same report.
 * - Unanswered questions remain "not_assessed", never automatically incorrect.
 * - The diagnostic never awards "mastered": mastery requires independent practice evidence.
 */

interface QuestionOutcome {
	questionId: string;
	questionNumber: number;
	skillId: string;
	areaId: string;
	topic: string;
	rubric: WrittenQuestionRubric;
	answered: boolean;
	score: number;
	matchedCount: number;
	missingIdeas: { label: string; missingDetail: string }[];
	words: number;
	minWords: number;
	hasExample: boolean;
	isTerseReasoning: boolean;
	matchedPatternWeakness?: string;
	matchedPatternMissing?: string;
	matchedPatternCommunication?: string;
	matchedPatternPriorityReason?: string;
}

const EXAMPLE_PATTERN =
	/(for example|e\.g\.|such as|for instance|like a|\(\)|=>|\[|\{|patch|post|get|select|201|403)/i;

const REASONING_CONNECTOR_PATTERN =
	/(because|since|therefore|so that|which means|instead of|whereas|compared|differs|prevents|avoids|ensures)/i;

const countWords = (text: string) =>
	text.trim().split(/\s+/).filter(Boolean).length;

export function levelFromScore(
	score: number,
): Exclude<ProficiencyLevel, "not_assessed" | "mastered"> {
	if (score >= 0.7) return "proficient";
	if (score >= 0.4) return "developing";
	return "needs_improvement";
}

function formatNaturalList(items: string[]): string {
	const [first, second] = items;
	if (!first) return "";
	if (items.length === 1) return first;
	if (items.length === 2 && second) return `${first} and ${second}`;
	return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1] ?? ""}`;
}

function formatQuestionNumbersPhrase(nums: number[]): string {
	if (nums.length === 0) return "";
	if (nums.length === 1) return `question ${nums[0]}`;
	return `questions ${formatNaturalList(nums.map(String))}`;
}

function buildFallbackRubric(
	areaId: string,
	topic: string,
	questionNumber: number,
): WrittenQuestionRubric {
	return {
		kind: "text",
		areaId,
		concept: topic,
		strengthHeadline: topic,
		strengthFeedback: `You explained ${topic.toLowerCase()} clearly in question ${questionNumber}.`,
		weaknessHeadline: topic,
		weaknessSummary: `In question ${questionNumber}, your answer on ${topic.toLowerCase()} needs more technical detail.`,
		missingConceptHeadline: topic,
		missingConceptDetail: `In question ${questionNumber}, key mechanics of ${topic.toLowerCase()} were not addressed.`,
		communicationHeadline: "Explain your reasoning",
		communicationTerseFeedback: `In question ${questionNumber}, expand your answer with the reasoning behind your choice.`,
		priorityTitle: topic,
		priorityReason: `Your answer in question ${questionNumber} missed core details.`,
		practiceNext: `Write a short step-by-step explanation of ${topic.toLowerCase()} with one concrete example.`,
		keyIdeas: [
			{
				label: `core ${topic.toLowerCase()} concepts`,
				terms: ["because", "when", "how", "why", "prevent", "ensure", "handle"],
				missingDetail: `explaining how ${topic.toLowerCase()} works in practice`,
			},
		],
	};
}

function evaluateQuestion(
	track: CareerTrack,
	question: DiagnosticAssessment["questions"][number],
	questionNumber: number,
	response?: AssessmentResponse,
): QuestionOutcome {
	const areaId = question.areaId ?? question.skillId;
	const rubric =
		getRubricForQuestion(track, question.id) ??
		buildFallbackRubric(areaId, question.topic, questionNumber);
	const minWords =
		question.response.type === "text" ? (question.response.minWords ?? 20) : 20;

	const text = response?.type === "text" ? response.text.trim() : "";
	if (!text) {
		return {
			questionId: question.id,
			questionNumber,
			skillId: question.skillId,
			areaId,
			topic: question.topic,
			rubric,
			answered: false,
			score: 0,
			matchedCount: 0,
			missingIdeas: rubric.keyIdeas.map((idea) => ({
				label: idea.label,
				missingDetail: idea.missingDetail,
			})),
			words: 0,
			minWords,
			hasExample: false,
			isTerseReasoning: false,
		};
	}

	const lower = text.toLowerCase();
	const matched = rubric.keyIdeas.filter((idea) =>
		idea.terms.some((term) => lower.includes(term)),
	);
	const missingIdeas = rubric.keyIdeas
		.filter((idea) => !matched.includes(idea))
		.map((idea) => ({
			label: idea.label,
			missingDetail: idea.missingDetail,
		}));

	const words = countWords(text);
	const coverage =
		rubric.keyIdeas.length > 0 ? matched.length / rubric.keyIdeas.length : 0.5;
	const hasReasoning = REASONING_CONNECTOR_PATTERN.test(text);
	const hasExample = EXAMPLE_PATTERN.test(text);

	let matchedPatternWeakness: string | undefined;
	let matchedPatternMissing: string | undefined;
	let matchedPatternCommunication: string | undefined;
	let matchedPatternPriorityReason: string | undefined;

	for (const pattern of rubric.specificPatterns ?? []) {
		const presentOk =
			!pattern.presentAny ||
			pattern.presentAny.some((term) => lower.includes(term));
		const absentOk = pattern.absentAll.every((term) => !lower.includes(term));
		if (presentOk && absentOk) {
			matchedPatternWeakness ??= pattern.weaknessFeedback;
			matchedPatternMissing ??= pattern.missingConceptDetail;
			matchedPatternCommunication ??= pattern.communicationFeedback;
			matchedPatternPriorityReason ??= pattern.priorityReason;
		}
	}

	const isTerseReasoning =
		Boolean(matchedPatternCommunication) ||
		(words < Math.max(12, Math.floor(minWords * 0.6)) && !hasReasoning);

	const lengthFactor =
		words >= minWords ? 1 : words >= minWords / 2 ? 0.85 : 0.72;

	// If a learner gave the right core fact (e.g. "201 Created") but lacked reasoning,
	// give partial technical credit while still surfacing the communication gap.
	let score = Math.min(1, coverage * 1.12) * lengthFactor;
	if (matchedPatternCommunication && matched.length >= 1) {
		score = Math.max(score, 0.52);
	}

	return {
		questionId: question.id,
		questionNumber,
		skillId: question.skillId,
		areaId,
		topic: question.topic,
		rubric,
		answered: true,
		score,
		matchedCount: matched.length,
		missingIdeas,
		words,
		minWords,
		hasExample,
		isTerseReasoning,
		matchedPatternWeakness,
		matchedPatternMissing,
		matchedPatternCommunication,
		matchedPatternPriorityReason,
	};
}

function conceptNote(outcome: QuestionOutcome): string {
	if (!outcome.answered) {
		return "No response submitted, so this concept was not assessed.";
	}
	if (outcome.missingIdeas.length === 0) {
		return "Covered the key ideas clearly.";
	}
	return `Did not address ${outcome.missingIdeas
		.slice(0, 2)
		.map((idea) => idea.label)
		.join(" or ")}.`;
}

function buildUnassessedNotices(
	unassessedAreas: UnassessedAreaNotice[],
	partialSkippedNumbers: number[],
	answeredCount: number,
	totalQuestions: number,
): { reportNote: string | null; rankingNote: string | null } {
	if (answeredCount === 0) {
		return {
			reportNote: `None of the ${totalQuestions} questions were answered, so all skill areas remain not assessed.`,
			rankingNote:
				"No topics were ranked because all questions were left unanswered.",
		};
	}

	const reportParts: string[] = [];
	let rankingNote: string | null = null;

	if (unassessedAreas.length === 1) {
		const only = unassessedAreas[0];
		if (only) {
			const qPhrase = formatQuestionNumbersPhrase(only.questionNumbers);
			const verb = only.questionNumbers.length === 1 ? "was" : "were";
			reportParts.push(
				`${only.areaTitle} was not assessed because ${qPhrase} ${verb} skipped.`,
			);
			rankingNote = `${only.areaTitle} was left out of this ranking because ${qPhrase} ${verb} unanswered.`;
		}
	} else if (unassessedAreas.length > 1) {
		const areaList = formatNaturalList(
			unassessedAreas.map((area) => area.areaTitle),
		);
		const allNums = unassessedAreas
			.flatMap((area) => area.questionNumbers)
			.sort((a, b) => a - b);
		const qPhrase = formatQuestionNumbersPhrase(allNums);
		reportParts.push(
			`${areaList} were not assessed because ${qPhrase} were skipped.`,
		);
		rankingNote = `${areaList} were left out of this ranking because ${qPhrase} were unanswered.`;
	}

	if (partialSkippedNumbers.length > 0 && unassessedAreas.length === 0) {
		const qPhrase = formatQuestionNumbersPhrase(partialSkippedNumbers);
		const verb = partialSkippedNumbers.length === 1 ? "was" : "were";
		const capitalized = qPhrase.charAt(0).toUpperCase() + qPhrase.slice(1);
		reportParts.push(`${capitalized} ${verb} skipped and left unassessed.`);
	}

	return {
		reportNote: reportParts.length > 0 ? reportParts.join(" ") : null,
		rankingNote,
	};
}

function buildReportFindings(
	outcomes: QuestionOutcome[],
): SkillGapReport["findings"] {
	const answered = outcomes.filter((o) => o.answered);

	if (answered.length === 0) {
		return {
			strengths: {
				kind: "strengths",
				label: "Your strengths",
				headline: "No answers submitted yet",
				detail:
					"You left all questions unanswered, so existing strengths could not be estimated from this attempt.",
			},
			needsImprovement: {
				kind: "needs_improvement",
				label: "Needs improvement",
				headline: "Skills not yet assessed",
				detail:
					"Unanswered questions are treated as not assessed rather than incorrect.",
			},
			missingConcept: {
				kind: "missing_concept",
				label: "Missing concept",
				headline: "Baseline needed",
				detail:
					"Complete your first practice topics to establish a baseline for each concept.",
			},
			communication: {
				kind: "communication",
				label: "Communication",
				headline: "Written explanations not assessed",
				detail:
					"No written responses were submitted, so written communication could not be evaluated.",
			},
		};
	}

	// 1. Strengths — highest-scoring answered outcomes
	const sortedStrong = [...answered].sort((a, b) => b.score - a.score);
	const topStrong = sortedStrong[0] ?? answered[0];
	if (!topStrong) {
		throw new Error("Expected at least one answered outcome.");
	}
	const strongMatches = sortedStrong.filter((o) => o.score >= 0.7);
	const strengthsFinding: SkillGapFinding =
		strongMatches.length > 0
			? {
					kind: "strengths",
					label: "Your strengths",
					headline: topStrong.rubric.strengthHeadline,
					detail: topStrong.rubric.strengthFeedback,
					questionNumbers: strongMatches
						.slice(0, 3)
						.map((o) => o.questionNumber),
				}
			: {
					kind: "strengths",
					label: "Your strengths",
					headline: topStrong.rubric.strengthHeadline,
					detail: `In question ${topStrong.questionNumber}, you showed early familiarity with ${topStrong.rubric.concept.toLowerCase()}.`,
					questionNumbers: [topStrong.questionNumber],
				};

	// 2. Needs improvement — lowest-scoring answered outcome (preferring explicit pattern matches)
	const sortedWeak = [...answered].sort((a, b) => {
		const aWeakBoost = a.matchedPatternWeakness ? -0.15 : 0;
		const bWeakBoost = b.matchedPatternWeakness ? -0.15 : 0;
		return a.score + aWeakBoost - (b.score + bWeakBoost);
	});
	const primaryWeak = sortedWeak[0] ?? topStrong;
	const needsImprovementDetail =
		primaryWeak.matchedPatternWeakness ??
		(primaryWeak.score < 0.7
			? primaryWeak.rubric.weaknessSummary
			: `In question ${primaryWeak.questionNumber}, your answer was solid — adding edge-case details on ${primaryWeak.rubric.concept.toLowerCase()} would strengthen it further.`);
	const needsImprovementFinding: SkillGapFinding = {
		kind: "needs_improvement",
		label: "Needs improvement",
		headline: primaryWeak.rubric.weaknessHeadline,
		detail: needsImprovementDetail,
		questionNumbers: [primaryWeak.questionNumber],
	};

	// 3. Missing concept — prefer a distinct answered question with missing ideas or explicit pattern match
	const missingCandidates = answered
		.filter(
			(o) =>
				o.questionId !== primaryWeak.questionId &&
				(o.missingIdeas.length > 0 || Boolean(o.matchedPatternMissing)),
		)
		.sort((a, b) => {
			const aBoost = a.matchedPatternMissing ? -0.25 : 0;
			const bBoost = b.matchedPatternMissing ? -0.25 : 0;
			return a.score + aBoost - (b.score + bBoost);
		});
	const primaryMissing = missingCandidates[0] ?? primaryWeak;
	const missingDetail =
		primaryMissing.matchedPatternMissing ??
		(primaryMissing.missingIdeas.length > 0
			? primaryMissing.rubric.missingConceptDetail
			: `You covered the core concepts across your answered questions; continue reinforcing edge cases in ${primaryMissing.rubric.concept.toLowerCase()}.`);
	const missingConceptFinding: SkillGapFinding = {
		kind: "missing_concept",
		label: "Missing concept",
		headline: primaryMissing.rubric.missingConceptHeadline,
		detail: missingDetail,
		questionNumbers: [primaryMissing.questionNumber],
	};

	// 4. Communication — prefer explicit terse-reasoning pattern match, then shortest answered explanation
	const commCandidates = [...answered].sort((a, b) => {
		const aPriority = a.matchedPatternCommunication
			? 0
			: a.isTerseReasoning
				? 1
				: 2;
		const bPriority = b.matchedPatternCommunication
			? 0
			: b.isTerseReasoning
				? 1
				: 2;
		if (aPriority !== bPriority) return aPriority - bPriority;
		return a.words - b.words;
	});
	const primaryComm = commCandidates[0] ?? primaryWeak;
	let communicationDetail: string;
	if (primaryComm.matchedPatternCommunication) {
		communicationDetail = primaryComm.matchedPatternCommunication;
	} else if (primaryComm.isTerseReasoning) {
		communicationDetail = primaryComm.rubric.communicationTerseFeedback;
	} else if (
		answered.filter((o) => o.hasExample).length < Math.ceil(answered.length / 2)
	) {
		communicationDetail = `In question ${primaryComm.questionNumber}, anchor your explanation of ${primaryComm.rubric.concept.toLowerCase()} with a concrete example and why it fits best.`;
	} else {
		communicationDetail = `Your explanations were clear overall. In question ${primaryComm.questionNumber}, briefly explain why your approach beats alternatives.`;
	}

	const communicationFinding: SkillGapFinding = {
		kind: "communication",
		label: "Communication",
		headline: primaryComm.rubric.communicationHeadline,
		detail: communicationDetail,
		questionNumbers: [primaryComm.questionNumber],
	};

	return {
		strengths: strengthsFinding,
		needsImprovement: needsImprovementFinding,
		missingConcept: missingConceptFinding,
		communication: communicationFinding,
	};
}

function buildPriorities(
	outcomes: QuestionOutcome[],
	findings: SkillGapReport["findings"],
): PreparationRecommendation[] {
	// Only rank answered/assessed questions — unanswered areas stay excluded from ranking.
	const answered = outcomes.filter((o) => o.answered);
	if (answered.length === 0) return [];

	const picks: QuestionOutcome[] = [];
	const usedIds = new Set<string>();
	const addPick = (outcome: QuestionOutcome | undefined) => {
		if (!outcome || usedIds.has(outcome.questionId)) return;
		usedIds.add(outcome.questionId);
		picks.push(outcome);
	};

	// Prioritize the primary weakness, primary missing concept, and communication gap first when they are distinct
	const weakQ = findings.needsImprovement.questionNumbers?.[0];
	const missingQ = findings.missingConcept.questionNumbers?.[0];
	const commQ = findings.communication.questionNumbers?.[0];

	const byNumber = new Map(answered.map((o) => [o.questionNumber, o]));
	const weakOutcome = weakQ ? byNumber.get(weakQ) : undefined;
	const missingOutcome = missingQ ? byNumber.get(missingQ) : undefined;
	const commOutcome = commQ ? byNumber.get(commQ) : undefined;

	if (weakOutcome && weakOutcome.score < 0.7) addPick(weakOutcome);
	if (missingOutcome && missingOutcome.score < 0.7) addPick(missingOutcome);
	if (
		commOutcome &&
		(commOutcome.matchedPatternCommunication || commOutcome.isTerseReasoning)
	) {
		addPick(commOutcome);
	}

	// Fill remaining slots up to 3 from lowest-scoring answered questions across distinct topics
	const remaining = [...answered].sort((a, b) => a.score - b.score);
	for (const candidate of remaining) {
		if (picks.length >= 3) break;
		addPick(candidate);
	}

	return picks.slice(0, 3).map((outcome) => ({
		id: `rec-${outcome.questionId}`,
		skillId: outcome.skillId,
		areaId: outcome.areaId,
		title: outcome.rubric.priorityTitle,
		whatToImprove:
			outcome.matchedPatternPriorityReason ?? outcome.rubric.priorityReason,
		whyItMatters:
			skillRelevance[outcome.skillId] ??
			"This topic is frequently evaluated in technical interviews for this role.",
		practiceNext: outcome.rubric.practiceNext,
		questionNumbers: [outcome.questionNumber],
	}));
}

export function generateSkillGapReport(
	track: CareerTrack,
	assessment: DiagnosticAssessment,
	attempt: DiagnosticAttempt,
	completedAt: string,
): SkillGapReport {
	const outcomes = assessment.questions.map((question, index) =>
		evaluateQuestion(
			track,
			question,
			index + 1,
			attempt.responses[question.id],
		),
	);

	const answered = outcomes.filter((o) => o.answered);
	const skippedQuestionNumbers = outcomes
		.filter((o) => !o.answered)
		.map((o) => o.questionNumber);

	const skillName = (id: string) =>
		track.curriculum.find((group) => group.id === id)?.skill ??
		assessment.skillCategories.find((cat) => cat.id === id)?.name ??
		id;

	// 1. Curriculum-level skills array (keeps DiagnosedOverview, Review Queue, Sprint, and Scoring Engine synced)
	const skillIds =
		track.curriculum.length > 0
			? track.curriculum.map((g) => g.id)
			: assessment.skillCategories.map((c) => c.id);

	const skills: SkillAssessment[] = skillIds.map((skillId) => {
		const own = outcomes.filter((o) => o.skillId === skillId);
		const ownAnswered = own.filter((o) => o.answered);
		const concepts: ConceptAssessment[] = own.map((outcome) => ({
			concept: outcome.rubric.concept,
			topic: outcome.topic,
			proficiency: outcome.answered
				? levelFromScore(outcome.score)
				: "not_assessed",
			note: conceptNote(outcome),
		}));

		if (ownAnswered.length === 0) {
			return {
				skillId,
				skillName: skillName(skillId),
				estimate: null,
				proficiency: "not_assessed",
				strengths: [],
				improvementAreas: ["No responses were submitted for this skill."],
				concepts,
			};
		}

		const average =
			ownAnswered.reduce((sum, o) => sum + o.score, 0) / ownAnswered.length;

		return {
			skillId,
			skillName: skillName(skillId),
			estimate: Math.round(average * 100),
			proficiency: levelFromScore(average),
			strengths: ownAnswered
				.filter((o) => o.score >= 0.7)
				.map(
					(o) => `Sound understanding of ${o.rubric.concept.toLowerCase()}.`,
				),
			improvementAreas: ownAnswered
				.filter((o) => o.score < 0.7)
				.map((o) => `${o.rubric.concept}: ${o.rubric.practiceNext}`),
			concepts,
		};
	});

	// 2. Role-specific 6-node Initial Skill Map aligned with `track.assessmentAreas`
	const skillMapNodes: InitialSkillMapNode[] = track.assessmentAreas.map(
		(area) => {
			const own = outcomes.filter((o) => o.areaId === area.id);
			const ownAnswered = own.filter((o) => o.answered);
			const ownSkipped = own.filter((o) => !o.answered);
			const mappedSkillId = own[0]?.skillId ?? area.id;

			if (ownAnswered.length === 0) {
				return {
					areaId: area.id,
					skillId: mappedSkillId,
					title: area.title,
					icon: area.icon,
					proficiency: "not_assessed",
					estimate: null,
					questionNumbers: own.map((o) => o.questionNumber),
					answeredQuestionNumbers: [],
					unassessedQuestionNumbers: ownSkipped.map((o) => o.questionNumber),
				};
			}

			const average =
				ownAnswered.reduce((sum, o) => sum + o.score, 0) / ownAnswered.length;

			return {
				areaId: area.id,
				skillId: mappedSkillId,
				title: area.title,
				icon: area.icon,
				proficiency: levelFromScore(average),
				estimate: Math.round(average * 100),
				questionNumbers: own.map((o) => o.questionNumber),
				answeredQuestionNumbers: ownAnswered.map((o) => o.questionNumber),
				unassessedQuestionNumbers: ownSkipped.map((o) => o.questionNumber),
			};
		},
	);

	// 3. Unassessed area notices
	const unassessedAreas: UnassessedAreaNotice[] = skillMapNodes
		.filter(
			(node) =>
				node.proficiency === "not_assessed" && node.questionNumbers.length > 0,
		)
		.map((node) => ({
			areaId: node.areaId,
			areaTitle: node.title,
			questionNumbers: node.questionNumbers,
		}));
	const unassessedAreaQuestionSet = new Set(
		unassessedAreas.flatMap((area) => area.questionNumbers),
	);
	const partialSkippedNumbers = skippedQuestionNumbers.filter(
		(num) => !unassessedAreaQuestionSet.has(num),
	);
	const {
		reportNote: unassessedReportNote,
		rankingNote: unassessedRankingNote,
	} = buildUnassessedNotices(
		unassessedAreas,
		partialSkippedNumbers,
		answered.length,
		outcomes.length,
	);

	// 4. Structured 4-quadrant report findings & top 3 ranked priorities
	const findings = buildReportFindings(outcomes);
	const priorities = buildPriorities(outcomes, findings);

	// 5. Legacy string arrays kept populated for downstream consumers
	const strengths = answered
		.filter((o) => o.score >= 0.7)
		.slice(0, 4)
		.map(
			(o) =>
				`${skillName(o.skillId)}: clearly explained ${o.rubric.concept.toLowerCase()}.`,
		);
	const weakConcepts = answered
		.filter((o) => o.score < 0.4)
		.map((o) => `${o.rubric.concept} (${o.topic})`);
	const missingKnowledge = answered
		.filter((o) => o.missingIdeas.length > 0)
		.map(
			(o) =>
				`${o.rubric.concept}: ${o.missingIdeas
					.slice(0, 2)
					.map((idea) => idea.label)
					.join("; ")}.`,
		)
		.slice(0, 5);
	const communication = [findings.communication.detail];

	const assessedSkills = skills
		.filter((skill) => skill.estimate !== null)
		.sort((a, b) => (b.estimate ?? 0) - (a.estimate ?? 0));
	const strongest = assessedSkills[0];
	const weakest = assessedSkills[assessedSkills.length - 1];
	const summary =
		strongest && weakest && strongest !== weakest
			? `Based on ${answered.length} of ${outcomes.length} answers, ${strongest.skillName} is your strongest area so far, while ${weakest.skillName} needs the most attention.`
			: `Based on ${answered.length} of ${outcomes.length} answers. This is an initial estimate, not a verified assessment.`;

	return {
		id: `rep-${attempt.id}`,
		attemptId: attempt.id,
		enrollmentId: attempt.enrollmentId,
		careerTrackSlug: track.slug,
		careerTrackTitle: track.title,
		careerTrackIcon: track.icon,
		answeredCount: answered.length,
		totalQuestions: outcomes.length,
		skippedQuestionNumbers,
		completedAt,
		generatedAt: completedAt,
		status: "initial_estimate",
		generator: "mock_deterministic",
		summary,
		skills,
		skillMapNodes,
		findings,
		unassessedAreas,
		unassessedReportNote,
		unassessedRankingNote,
		strengths,
		weakConcepts,
		missingKnowledge,
		communication,
		priorities,
	};
}

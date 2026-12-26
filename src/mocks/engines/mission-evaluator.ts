import type {
	AssessmentFeedback,
	Challenge,
	ChallengeConceptCriterion,
	ChallengeEvaluationDetail,
	MissionAttempt,
	MissionResponse,
	QuestMission,
} from "@/api/contracts/learner/career-quest";
import type { XPEvent } from "@/api/contracts/learner/scoring";
import { xpCapsConfig } from "@/mocks/config/policy-defaults";

function normalizeText(value: string): string {
	return value
		.toLowerCase()
		.replace(/[`'"()[\]{};,]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function countWords(value: string): number {
	return value.trim().split(/\s+/).filter(Boolean).length;
}

const REASONING_CONNECTORS = [
	"because",
	"since",
	"so that",
	"therefore",
	"which means",
	"instead",
	"whereas",
	"while",
	"causes",
	"prevents",
	"avoids",
	"allows",
	"ensures",
	"trade-off",
	"tradeoff",
	"fix",
	"solution",
	"however",
];

function evaluateConceptCriteria(
	text: string,
	criteria: ChallengeConceptCriterion[],
): { matched: string[]; missed: string[] } {
	const normalized = normalizeText(text);
	const matched: string[] = [];
	const missed: string[] = [];

	for (const criterion of criteria) {
		const hit = criterion.signals.some((signal) =>
			normalized.includes(signal.toLowerCase()),
		);
		if (hit) matched.push(criterion.label);
		else missed.push(criterion.label);
	}

	return { matched, missed };
}

export function evaluateSingleChallenge(
	challenge: Challenge,
	response: MissionResponse | undefined,
	useRetryVariant: boolean,
): ChallengeEvaluationDetail {
	const variant = useRetryVariant ? challenge.retryVariant : undefined;
	const prompt = variant?.prompt ?? challenge.prompt;
	const scenario = variant?.scenario ?? challenge.scenario;
	const referenceAnswer = variant?.referenceAnswer ?? challenge.referenceAnswer;
	const criteria = variant?.conceptCriteria ?? challenge.conceptCriteria;
	const options = variant?.options ?? challenge.options;
	const correctOptionId = variant?.correctOptionId ?? challenge.correctOptionId;
	const correctOptionIds =
		variant?.correctOptionIds ?? challenge.correctOptionIds;
	const effectiveMode =
		options &&
		options.length > 0 &&
		correctOptionIds &&
		correctOptionIds.length > 0
			? "multiple_choice"
			: options && options.length > 0 && correctOptionId
				? "single_choice"
				: challenge.responseMode;

	if (effectiveMode === "multiple_choice") {
		const expectedIds = new Set(correctOptionIds ?? []);
		const selectedIds = Array.from(new Set(response?.optionIds ?? []));
		const selectedSet = new Set(selectedIds);
		const truePositives = selectedIds.filter((id) => expectedIds.has(id));
		const falsePositives = selectedIds.filter((id) => !expectedIds.has(id));
		const missedIds = Array.from(expectedIds).filter(
			(id) => !selectedSet.has(id),
		);

		const isExact =
			selectedIds.length > 0 &&
			falsePositives.length === 0 &&
			missedIds.length === 0;
		const ratio =
			expectedIds.size > 0
				? Math.max(
						0,
						(truePositives.length - falsePositives.length * 0.5) /
							expectedIds.size,
					)
				: 0;
		const score = isExact
			? challenge.maxPoints
			: Math.round(Math.min(1, ratio) * challenge.maxPoints);
		const passed = isExact || score / challenge.maxPoints >= 0.7;
		const resultStatus: ChallengeEvaluationDetail["resultStatus"] = isExact
			? "correct"
			: truePositives.length > 0 && score > 0
				? "partial"
				: "incorrect";

		const labelFor = (id: string) =>
			options?.find((opt) => opt.id === id)?.label ?? id;

		const missingNotes: string[] = [];
		if (selectedIds.length === 0) {
			missingNotes.push("No answers were selected before submission.");
		} else {
			if (missedIds.length > 0) {
				missingNotes.push(
					`Missed correct option(s): ${missedIds.map(labelFor).join("; ")}.`,
				);
			}
			if (falsePositives.length > 0) {
				missingNotes.push(
					`Selected inaccurate option(s): ${falsePositives.map(labelFor).join("; ")}.`,
				);
			}
		}

		const userAnswerDisplay =
			selectedIds.length > 0
				? selectedIds.map(labelFor).join(", ")
				: "No options selected";

		return {
			challengeId: challenge.id,
			shortTitle: challenge.shortTitle,
			prompt,
			scenario,
			challengeType: challenge.challengeType,
			score,
			maxPoints: challenge.maxPoints,
			passed,
			resultStatus,
			userAnswerDisplay,
			keyFormula: useRetryVariant ? undefined : challenge.keyFormula,
			takeawayTip: challenge.takeawayTip,
			correctlyExplained:
				truePositives.length > 0
					? isExact
						? challenge.requiredConcepts.slice(0, 3)
						: truePositives.map(labelFor)
					: [],
			missingOrIncorrect: missingNotes,
			referenceExplanation: referenceAnswer,
		};
	}

	if (effectiveMode === "single_choice") {
		const selected = response?.optionId;
		const isCorrect = Boolean(selected && selected === correctOptionId);
		const chosenLabel =
			options?.find((opt) => opt.id === selected)?.label ??
			"No option selected";
		const correctLabel =
			options?.find((opt) => opt.id === correctOptionId)?.label ?? "";

		return {
			challengeId: challenge.id,
			shortTitle: challenge.shortTitle,
			prompt,
			scenario,
			challengeType: challenge.challengeType,
			score: isCorrect ? challenge.maxPoints : 0,
			maxPoints: challenge.maxPoints,
			passed: isCorrect,
			resultStatus: isCorrect ? "correct" : "incorrect",
			userAnswerDisplay: chosenLabel,
			keyFormula: useRetryVariant ? undefined : challenge.keyFormula,
			takeawayTip: challenge.takeawayTip,
			correctlyExplained: isCorrect
				? challenge.requiredConcepts.slice(0, 2)
				: [],
			missingOrIncorrect: isCorrect
				? []
				: [
						selected
							? `Selected "${chosenLabel}" instead of the accurate option ("${correctLabel}").`
							: "No answer was selected before submission.",
					],
			referenceExplanation: referenceAnswer,
		};
	}

	const rawText = response?.text?.trim() ?? "";
	const words = countWords(rawText);
	const excerpt =
		rawText.length > 140 ? `${rawText.slice(0, 140).trim()}…` : rawText;

	if (words < 4) {
		return {
			challengeId: challenge.id,
			shortTitle: challenge.shortTitle,
			prompt,
			scenario,
			challengeType: challenge.challengeType,
			score: 0,
			maxPoints: challenge.maxPoints,
			passed: false,
			resultStatus: "incorrect",
			userAnswerDisplay: excerpt || "No response entered",
			keyFormula: useRetryVariant ? undefined : challenge.keyFormula,
			takeawayTip: challenge.takeawayTip,
			correctlyExplained: [],
			missingOrIncorrect: criteria.map((c) => c.label),
			referenceExplanation: referenceAnswer,
		};
	}

	const { matched, missed } = evaluateConceptCriteria(rawText, criteria);
	const coverageRatio =
		criteria.length > 0 ? matched.length / criteria.length : 0.7;

	const normalized = normalizeText(rawText);
	const hasReasoningDepth = REASONING_CONNECTORS.some((token) =>
		normalized.includes(token),
	);
	const minWords = challenge.minWords ?? 16;
	const lengthRatio = Math.min(1, words / Math.max(10, minWords));

	// Fair deterministic prototype scoring:
	// Primarily rewards concept coverage (75%), plus structured explanation depth (15%)
	// and thoughtful completeness (10%), avoiding brittle exact-string rejection.
	let combinedRatio =
		coverageRatio * 0.75 +
		(hasReasoningDepth && matched.length > 0 ? 0.15 : 0.05 * lengthRatio) +
		lengthRatio * 0.1;

	// If every required concept cluster was explained clearly in alternative words, award full credit
	if (
		criteria.length > 0 &&
		matched.length === criteria.length &&
		words >= 10
	) {
		combinedRatio = Math.max(combinedRatio, 0.94);
	}
	// If learner wrote a detailed technical response hitting at least one key concept, keep credit fair
	if (matched.length > 0 && missed.length === 1 && criteria.length >= 3) {
		combinedRatio = Math.max(combinedRatio, 0.72);
	}
	// If zero recognized concept signals appeared, cap below passing so feedback guides revision
	if (criteria.length > 0 && matched.length === 0) {
		combinedRatio = Math.min(combinedRatio, 0.35);
	}

	const score = Math.round(
		Math.min(1, Math.max(0, combinedRatio)) * challenge.maxPoints,
	);
	const ratioPct = score / Math.max(1, challenge.maxPoints);
	const passed = ratioPct >= 0.7;
	const resultStatus: ChallengeEvaluationDetail["resultStatus"] =
		ratioPct >= 0.85 ? "correct" : ratioPct >= 0.45 ? "partial" : "incorrect";

	return {
		challengeId: challenge.id,
		shortTitle: challenge.shortTitle,
		prompt,
		scenario,
		challengeType: challenge.challengeType,
		score,
		maxPoints: challenge.maxPoints,
		passed,
		resultStatus,
		userAnswerDisplay: excerpt,
		keyFormula: useRetryVariant ? undefined : challenge.keyFormula,
		takeawayTip: challenge.takeawayTip,
		correctlyExplained:
			matched.length > 0
				? matched
				: words >= minWords
					? ["Attempted a structured written explanation"]
					: [],
		missingOrIncorrect: missed,
		referenceExplanation: referenceAnswer,
	};
}

export function evaluateMissionResponses(params: {
	mission: QuestMission;
	responses: Record<string, MissionResponse>;
	isIndependent: boolean;
	isEquivalentRetry: boolean;
}): AssessmentFeedback {
	const { mission, responses, isIndependent, isEquivalentRetry } = params;

	const perChallenge = mission.content.challenges.map((challenge) =>
		evaluateSingleChallenge(
			challenge,
			responses[challenge.id],
			isEquivalentRetry,
		),
	);

	const totalEarned = perChallenge.reduce((sum, item) => sum + item.score, 0);
	const totalPossible = perChallenge.reduce(
		(sum, item) => sum + item.maxPoints,
		0,
	);
	const score =
		totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;
	const passed = score >= mission.passThreshold;

	const correctlyExplained = Array.from(
		new Set(perChallenge.flatMap((c) => c.correctlyExplained)),
	);
	const missingOrIncorrect = Array.from(
		new Set(perChallenge.flatMap((c) => c.missingOrIncorrect)),
	);

	const technicalAccuracyLabel: AssessmentFeedback["technicalAccuracyLabel"] =
		score >= 88
			? "Strong understanding"
			: score >= mission.passThreshold
				? "Proficient"
				: score >= 45
					? "Developing"
					: "Needs revision";

	const strength =
		correctlyExplained.length > 0
			? `You accurately captured ${correctlyExplained.slice(0, 2).join(" and ")}.`
			: "You engaged with the challenge prompt and now have a concrete baseline to revise from.";

	const improvementPoint =
		missingOrIncorrect.length > 0
			? `Clarify ${missingOrIncorrect.slice(0, 2).join(" and ")} in your explanation.`
			: "Keep practicing concise trade-off explanations so you can articulate this quickly in live interviews.";

	const referenceExplanation = perChallenge
		.map((c, idx) =>
			perChallenge.length > 1
				? `Challenge ${idx + 1}: ${c.referenceExplanation}`
				: c.referenceExplanation,
		)
		.join("\n\n");

	const isScoringEligible = isIndependent;

	let recommendedAction: string;
	if (!passed) {
		recommendedAction =
			mission.missionType === "chapter_checkpoint"
				? "Review the chapter concepts you missed, then start an equivalent independent retry."
				: "Revisit Discover or view a worked example, then try an equivalent independent retry.";
	} else if (!isIndependent) {
		recommendedAction =
			"Great learning progress. Complete an equivalent independent retry without hints or worked examples to record Mastery evidence.";
	} else {
		recommendedAction =
			"Save progress and continue to your next recommended mission or chapter milestone.";
	}

	const evidenceStatusLabel = isScoringEligible
		? passed
			? "Eligible independent Mastery evidence recorded"
			: "Independent attempt recorded (below pass threshold — concept queued for Targeted Review)"
		: "Assisted learning attempt — constructive feedback saved, excluded from Mastery evidence";

	return {
		score,
		passed,
		technicalAccuracyLabel,
		correctlyExplained,
		missingOrIncorrect,
		strength,
		improvementPoint,
		referenceExplanation,
		recommendedAction,
		isPrototypeSimulated: true,
		isIndependentEvidence: isIndependent,
		isScoringEligible,
		evidenceStatusLabel,
		perChallenge,
	};
}

export interface XpAwardCalculation {
	baseXp: number;
	awardedXp: number;
	capApplied: boolean;
	capReason: string | null;
}

/**
 * Deterministic XP calculation aligned with backend `DEFAULT_CONFIGURATION_PAYLOADS.xp_caps`:
 * - Prevents duplicate Daily Quest awards on the same Asia/Dhaka date.
 * - Prevents XP farming via repeat caps (`maxXpPerMissionRepeat`, `maxScoredRepeatsPerMissionPerDay`)
 *   and daily cap (`dailyXpCap`).
 * - Strictly separate from Readiness Score and Mastery.
 */
export function calculateMissionXpAward(params: {
	mission: QuestMission;
	attempt: Pick<MissionAttempt, "id" | "isIndependent">;
	passed: boolean;
	score: number;
	existingAttemptsForMission: readonly MissionAttempt[];
	existingXpEvents: readonly XPEvent[];
	todayDhaka: string;
}): XpAwardCalculation {
	const {
		mission,
		attempt,
		passed,
		score,
		existingAttemptsForMission,
		existingXpEvents,
		todayDhaka,
	} = params;

	// Idempotency: never reward the same attempt twice
	if (existingXpEvents.some((ev) => ev.attemptId === attempt.id)) {
		return {
			baseXp: 0,
			awardedXp: 0,
			capApplied: true,
			capReason: "XP was already recorded for this attempt.",
		};
	}

	const todayEarnedXp = existingXpEvents
		.filter((ev) => ev.calendarDate === todayDhaka)
		.reduce((sum, ev) => sum + ev.awardedXp, 0);
	const remainingDailyBudget = Math.max(
		0,
		xpCapsConfig.dailyXpCap - todayEarnedXp,
	);

	// Daily Quest: single reward per Asia/Dhaka calendar date (no duplicate rewards)
	if (mission.missionType === "daily_quest") {
		const alreadyRewardedToday = existingXpEvents.some(
			(ev) => ev.source === "daily_quest" && ev.calendarDate === todayDhaka,
		);
		if (alreadyRewardedToday) {
			return {
				baseXp: xpCapsConfig.dailyQuestXp,
				awardedXp: 0,
				capApplied: true,
				capReason:
					"Today's Daily Quest XP has already been awarded. Replays remain open for practice without duplicate XP.",
			};
		}
		const dailyTargetXp =
			mission.maxXp > 0
				? Math.min(mission.maxXp, xpCapsConfig.dailyQuestXp)
				: xpCapsConfig.dailyQuestXp;
		const baseXp = passed ? dailyTargetXp : Math.round(dailyTargetXp * 0.4);
		const awardedXp = Math.min(baseXp, remainingDailyBudget);
		return {
			baseXp,
			awardedXp,
			capApplied: awardedXp < baseXp,
			capReason:
				awardedXp < baseXp
					? `Daily XP cap (${xpCapsConfig.dailyXpCap} XP/day) reached.`
					: null,
		};
	}

	const priorCompletedCount = existingAttemptsForMission.filter(
		(a) => a.id !== attempt.id && a.status === "evaluated" && a.passed,
	).length;
	const todayMissionRewardEvents = existingXpEvents.filter(
		(ev) => ev.missionId === mission.id && ev.calendarDate === todayDhaka,
	).length;

	if (
		todayMissionRewardEvents >= xpCapsConfig.maxScoredRepeatsPerMissionPerDay
	) {
		return {
			baseXp: 0,
			awardedXp: 0,
			capApplied: true,
			capReason: `Daily repeat XP limit (${xpCapsConfig.maxScoredRepeatsPerMissionPerDay} rewarded completions per mission/day) reached.`,
		};
	}

	let baseXp = 0;
	let capApplied = false;
	let capReason: string | null = null;

	if (mission.missionType === "chapter_checkpoint") {
		if (!passed) {
			baseXp = 0;
			capReason =
				"Chapter Checkpoint XP is awarded upon passing the checkpoint independently.";
		} else if (priorCompletedCount === 0) {
			baseXp = xpCapsConfig.chapterCheckpointXp;
		} else {
			baseXp = xpCapsConfig.maxXpPerMissionRepeat;
			capApplied = true;
			capReason = `Repeat checkpoint completion capped at ${xpCapsConfig.maxXpPerMissionRepeat} XP.`;
		}
	} else {
		// Standard / Review mission
		const qualityFactor = passed
			? score >= 90
				? 1
				: 0.85
			: score >= 45
				? 0.35
				: 0.2;
		const independenceFactor = attempt.isIndependent ? 1 : 0.6;
		const fullXp = Math.max(
			5,
			Math.round(mission.maxXp * qualityFactor * independenceFactor),
		);

		if (priorCompletedCount === 0) {
			baseXp = fullXp;
		} else {
			baseXp = Math.min(fullXp, xpCapsConfig.maxXpPerMissionRepeat);
			if (baseXp < fullXp) {
				capApplied = true;
				capReason = `Repeat mission XP capped at ${xpCapsConfig.maxXpPerMissionRepeat} XP to prevent XP farming.`;
			}
		}
	}

	const awardedXp = Math.min(baseXp, remainingDailyBudget);
	if (awardedXp < baseXp) {
		capApplied = true;
		capReason = `Daily XP cap (${xpCapsConfig.dailyXpCap} XP/day) reached.`;
	}

	return {
		baseXp,
		awardedXp,
		capApplied,
		capReason,
	};
}

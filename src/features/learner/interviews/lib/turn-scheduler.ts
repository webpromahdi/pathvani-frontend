import type {
	MakeupOffer,
	ScheduledTurn,
	TurnSchedulePlan,
} from "../data/types";

export const MAX_SCORED_PARTNER_INTERVIEWS_4W = 2;
export const DEFAULT_TURN_DURATION_MINUTES = 5;

export interface ScheduleBuildOptions {
	readyParticipantIds: string[];
	questionIds: string[];
	/** Map of canonical undirected pair key (`minId::maxId`) -> scored interviews in last 4 weeks. */
	partnerHistory4Weeks?: Record<string, number>;
	revision?: number;
	turnDurationMinutes?: number;
	/** Optional prior announcement when recomputed after cutoff. */
	announcement?: string | null;
}

export interface RebuildAfterDepartureOptions {
	currentPlan: TurnSchedulePlan;
	departedParticipantId: string;
	connectedParticipantIds: string[];
	questionIds: string[];
	partnerHistory4Weeks?: Record<string, number>;
	turnDurationMinutes?: number;
}

export function makePartnerKey(a: string, b: string): string {
	return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export function getPartnerRecentCount(
	a: string,
	b: string,
	history: Record<string, number> = {},
): number {
	return history[makePartnerKey(a, b)] ?? 0;
}

interface RawEdge {
	interviewerId: string;
	candidateId: string;
}

/**
 * Generates candidate canonical schedules (without hardcoding names) for 2..6 IDs.
 * - Even counts (2, 4, 6): reciprocal pairs spaced apart (first half forward, second half reverse).
 * - Count 3: directed 3-cycle A -> B, B -> C, C -> A.
 * - Count 5: one reciprocal pair (p0, p1) + one directed 3-cycle (c0, c1, c2) interleaved as
 *   p0 -> p1, c0 -> c1, c2 -> c0, p1 -> p0, c1 -> c2 so reverse turns stay spaced apart.
 */
function buildEdgesForOrder(ids: string[]): RawEdge[] {
	const n = ids.length;
	if (n === 2) {
		return [
			{ interviewerId: ids[0], candidateId: ids[1] },
			{ interviewerId: ids[1], candidateId: ids[0] },
		];
	}
	if (n === 3) {
		return [
			{ interviewerId: ids[0], candidateId: ids[1] },
			{ interviewerId: ids[1], candidateId: ids[2] },
			{ interviewerId: ids[2], candidateId: ids[0] },
		];
	}
	if (n === 4) {
		return [
			{ interviewerId: ids[0], candidateId: ids[1] },
			{ interviewerId: ids[2], candidateId: ids[3] },
			{ interviewerId: ids[1], candidateId: ids[0] },
			{ interviewerId: ids[3], candidateId: ids[2] },
		];
	}
	if (n === 5) {
		const [p0, p1, c0, c1, c2] = ids;
		return [
			{ interviewerId: p0, candidateId: p1 },
			{ interviewerId: c0, candidateId: c1 },
			{ interviewerId: c2, candidateId: c0 },
			{ interviewerId: p1, candidateId: p0 },
			{ interviewerId: c1, candidateId: c2 },
		];
	}
	if (n === 6) {
		const [a, b, c, d, e, f] = ids;
		return [
			{ interviewerId: a, candidateId: b },
			{ interviewerId: c, candidateId: d },
			{ interviewerId: e, candidateId: f },
			{ interviewerId: b, candidateId: a },
			{ interviewerId: d, candidateId: c },
			{ interviewerId: f, candidateId: e },
		];
	}
	return [];
}

/** Enumerates permutations for up to 6 IDs (max 720) in lexicographic order preserving canonical order first. */
function generatePermutations(ids: string[]): string[][] {
	if (ids.length <= 1) return [ids.slice()];
	const result: string[][] = [];
	const current = ids.slice();

	function permute(start: number) {
		if (start === current.length - 1) {
			result.push(current.slice());
			return;
		}
		for (let i = start; i < current.length; i += 1) {
			const tmp = current[start];
			current[start] = current[i];
			current[i] = tmp;
			permute(start + 1);
			current[i] = current[start];
			current[start] = tmp;
		}
	}

	permute(0);
	return result;
}

function evaluateEdgesHistory(
	edges: RawEdge[],
	history: Record<string, number>,
): { validScored: boolean; totalHistoryScore: number } {
	let validScored = true;
	let totalHistoryScore = 0;

	// Count how many times each undirected pair appears in this schedule as well.
	// Note: a reciprocal role-swap pair (A->B and B->A) counts as one partner session against the 4-week cap.
	const seenPairs = new Set<string>();
	for (const edge of edges) {
		if (edge.interviewerId === edge.candidateId) {
			return { validScored: false, totalHistoryScore: Number.MAX_SAFE_INTEGER };
		}
		const key = makePartnerKey(edge.interviewerId, edge.candidateId);
		if (seenPairs.has(key)) continue;
		seenPairs.add(key);
		const priorCount = history[key] ?? 0;
		if (priorCount >= MAX_SCORED_PARTNER_INTERVIEWS_4W) {
			validScored = false;
		}
		totalHistoryScore += priorCount;
	}

	return { validScored, totalHistoryScore };
}

function pickDistinctQuestionId(
	questionIds: string[],
	index: number,
	usedIds: Set<string>,
): string {
	if (questionIds.length === 0) return `q-fallback-${index + 1}`;
	for (let offset = 0; offset < questionIds.length; offset += 1) {
		const candidate = questionIds[(index + offset) % questionIds.length];
		if (!usedIds.has(candidate)) {
			usedIds.add(candidate);
			return candidate;
		}
	}
	return questionIds[index % questionIds.length];
}

/**
 * Pure deterministic schedule generator for 0..6 eligible ready attendees.
 * Deduplicates participant IDs, respects the 2-scored-interviews-in-4-weeks partner cap
 * whenever an eligible allocation exists, and keeps the canonical ID-ordered allocation
 * when history scores tie.
 */
export function buildSharedTurnSchedule(
	options: ScheduleBuildOptions,
): TurnSchedulePlan {
	const {
		readyParticipantIds,
		questionIds,
		partnerHistory4Weeks = {},
		revision = 1,
		turnDurationMinutes = DEFAULT_TURN_DURATION_MINUTES,
		announcement = null,
	} = options;

	// Deduplicate while preserving deterministic arrival/roster order, cap at 6 seats.
	const uniqueIds: string[] = [];
	for (const id of readyParticipantIds) {
		if (!uniqueIds.includes(id)) {
			uniqueIds.push(id);
		}
		if (uniqueIds.length === 6) break;
	}

	if (uniqueIds.length === 0) {
		return {
			revision,
			status: "closed_unused",
			attendeeIds: [],
			turns: [],
			speakingMinutes: 0,
			isScored: false,
			announcement:
				announcement ??
				"No participants checked in before cutoff. This unused slot is closed.",
			makeupOffers: [],
		};
	}

	if (uniqueIds.length === 1) {
		return {
			revision,
			status: "insufficient_participants",
			attendeeIds: uniqueIds,
			turns: [],
			speakingMinutes: 0,
			isScored: false,
			announcement:
				announcement ??
				"Only one participant was ready at cutoff. Pick another scheduled room or switch to private practice.",
			makeupOffers: [],
		};
	}

	const canonicalEdges = buildEdgesForOrder(uniqueIds);
	const canonicalEval = evaluateEdgesHistory(
		canonicalEdges,
		partnerHistory4Weeks,
	);

	let chosenEdges = canonicalEdges;
	let chosenValid = canonicalEval.validScored;
	let bestScore = canonicalEval.totalHistoryScore;

	// Only search alternative orderings if canonical has prior partner overlap or violates cap.
	if (!canonicalEval.validScored || canonicalEval.totalHistoryScore > 0) {
		const permutations = generatePermutations(uniqueIds);
		for (const perm of permutations) {
			const candidateEdges = buildEdgesForOrder(perm);
			const evalResult = evaluateEdgesHistory(
				candidateEdges,
				partnerHistory4Weeks,
			);
			const isBetter =
				(evalResult.validScored && !chosenValid) ||
				(evalResult.validScored === chosenValid &&
					evalResult.totalHistoryScore < bestScore);

			if (isBetter) {
				chosenEdges = candidateEdges;
				chosenValid = evalResult.validScored;
				bestScore = evalResult.totalHistoryScore;
				if (chosenValid && bestScore === 0) break;
			}
		}
	}

	const usedQuestions = new Set<string>();
	const turns: ScheduledTurn[] = chosenEdges.map((edge, idx) => ({
		id: `turn-r${revision}-${idx + 1}-${edge.interviewerId}-${edge.candidateId}`,
		turnNumber: idx + 1,
		interviewerId: edge.interviewerId,
		candidateId: edge.candidateId,
		questionId: pickDistinctQuestionId(questionIds, idx, usedQuestions),
		status: "upcoming",
		isScored: chosenValid,
		isFinalTurn: idx === chosenEdges.length - 1,
	}));

	return {
		revision,
		status: chosenValid ? "ready" : "unscored_fallback",
		attendeeIds: uniqueIds,
		turns,
		speakingMinutes: turns.length * turnDurationMinutes,
		isScored: chosenValid,
		announcement: chosenValid
			? announcement
			: (announcement ??
				"Every remaining partner pairing exceeds the 2-in-4-weeks scored cap. Continue as clearly labeled unscored practice or reschedule."),
		makeupOffers: [],
	};
}

/**
 * Maximum matching helper on small directed bipartite graph (|U|, |V| <= 6)
 * forbidding self-pairs (u === v), preferring preserved existing matches and lowest partner history.
 */
function findBestRemainingEdges(
	interviewers: string[],
	candidates: string[],
	preferredEdges: Set<string>,
	partnerHistory: Record<string, number>,
): RawEdge[] {
	let bestEdges: RawEdge[] = [];
	let bestCount = -1;
	let bestPreferredHits = -1;
	let bestHistoryPenalty = Number.MAX_SAFE_INTEGER;

	const usedCandidates = new Set<string>();
	const currentEdges: RawEdge[] = [];

	function backtrack(
		idx: number,
		preferredHits: number,
		historyPenalty: number,
	) {
		// Upper bound pruning
		const remainingPotential = interviewers.length - idx;
		if (currentEdges.length + remainingPotential < bestCount) return;

		if (idx === interviewers.length) {
			const isBetter =
				currentEdges.length > bestCount ||
				(currentEdges.length === bestCount &&
					preferredHits > bestPreferredHits) ||
				(currentEdges.length === bestCount &&
					preferredHits === bestPreferredHits &&
					historyPenalty < bestHistoryPenalty);

			if (isBetter) {
				bestCount = currentEdges.length;
				bestPreferredHits = preferredHits;
				bestHistoryPenalty = historyPenalty;
				bestEdges = currentEdges.slice();
			}
			return;
		}

		const interviewerId = interviewers[idx];

		// Try matching this interviewer with each available candidate
		for (const candidateId of candidates) {
			if (candidateId === interviewerId || usedCandidates.has(candidateId)) {
				continue;
			}
			const edgeKey = `${interviewerId}->${candidateId}`;
			const isPreferred = preferredEdges.has(edgeKey) ? 1 : 0;
			const priorCount = getPartnerRecentCount(
				interviewerId,
				candidateId,
				partnerHistory,
			);
			const penalty =
				priorCount >= MAX_SCORED_PARTNER_INTERVIEWS_4W
					? 100 + priorCount
					: priorCount;

			usedCandidates.add(candidateId);
			currentEdges.push({ interviewerId, candidateId });
			backtrack(idx + 1, preferredHits + isPreferred, historyPenalty + penalty);
			currentEdges.pop();
			usedCandidates.delete(candidateId);
		}

		// Also allow leaving this interviewer unmatched if needed so another interviewer can match
		backtrack(idx + 1, preferredHits, historyPenalty);
	}

	backtrack(0, 0, 0);
	return bestEdges;
}

/**
 * Orders newly rebuilt pending turns to space reverse pairs apart from completed and sibling turns.
 */
function spacePendingEdges(
	completedTurns: ScheduledTurn[],
	pendingEdges: RawEdge[],
): RawEdge[] {
	if (pendingEdges.length <= 1) return pendingEdges;
	const remaining = pendingEdges.slice();
	const ordered: RawEdge[] = [];

	let lastInterviewer =
		completedTurns.length > 0
			? completedTurns[completedTurns.length - 1].interviewerId
			: null;
	let lastCandidate =
		completedTurns.length > 0
			? completedTurns[completedTurns.length - 1].candidateId
			: null;

	while (remaining.length > 0) {
		let chosenIdx = 0;
		for (let i = 0; i < remaining.length; i += 1) {
			const e = remaining[i];
			const isImmediateReverse =
				lastInterviewer !== null &&
				e.interviewerId === lastCandidate &&
				e.candidateId === lastInterviewer;
			const repeatsBackToBack =
				e.interviewerId === lastInterviewer || e.candidateId === lastCandidate;
			if (!isImmediateReverse && !repeatsBackToBack) {
				chosenIdx = i;
				break;
			}
			if (!isImmediateReverse && chosenIdx === 0) {
				chosenIdx = i;
			}
		}
		const [picked] = remaining.splice(chosenIdx, 1);
		ordered.push(picked);
		lastInterviewer = picked.interviewerId;
		lastCandidate = picked.candidateId;
	}

	return ordered;
}

/**
 * Mid-session recovery after a participant times out or leaves deliberately.
 * - Preserves all completed turns and their stable IDs.
 * - Never credits partial/interrupted turns.
 * - Removes the unavailable learner from pending turns only.
 * - Rebuilds pending turns strictly from each remaining attendee's unfilled roles
 *   (no self-pairing, no duplicate interviewer or candidate credit).
 * - Preserves unaffected pending matches when possible.
 * - Produces explicit make-up offers whenever a remaining learner's missing role
 *   cannot be covered without duplicating another learner's role credit.
 */
export function rebuildScheduleAfterDeparture(
	options: RebuildAfterDepartureOptions,
): TurnSchedulePlan {
	const {
		currentPlan,
		departedParticipantId,
		connectedParticipantIds,
		questionIds,
		partnerHistory4Weeks = {},
		turnDurationMinutes = DEFAULT_TURN_DURATION_MINUTES,
	} = options;

	const nextRevision = currentPlan.revision + 1;
	const remainingAttendees = connectedParticipantIds.filter(
		(id) => id !== departedParticipantId,
	);

	// 1. Preserve completed turns untouched (stable IDs, stable numbering).
	const completedTurns = currentPlan.turns
		.filter((turn) => turn.status === "completed")
		.map((turn, idx) => ({
			...turn,
			turnNumber: idx + 1,
			isFinalTurn: false,
		}));

	const completedInterviewerIds = new Set(
		completedTurns.map((t) => t.interviewerId),
	);
	const completedCandidateIds = new Set(
		completedTurns.map((t) => t.candidateId),
	);
	const usedQuestions = new Set(completedTurns.map((t) => t.questionId));

	const needsInterviewer = remainingAttendees.filter(
		(id) => !completedInterviewerIds.has(id),
	);
	const needsCandidate = remainingAttendees.filter(
		(id) => !completedCandidateIds.has(id),
	);

	// If fewer than 2 connected attendees remain, end gracefully and offer make-ups for missing roles.
	if (remainingAttendees.length < 2) {
		const makeupOffers: MakeupOffer[] = [];
		for (const id of needsInterviewer) {
			makeupOffers.push({
				participantId: id,
				missingRole: "interviewer",
				reason:
					"Session ended early after another attendee left. Make-up interviewer credit available.",
			});
		}
		for (const id of needsCandidate) {
			makeupOffers.push({
				participantId: id,
				missingRole: "candidate",
				reason:
					"Session ended early after another attendee left. Make-up candidate turn available.",
			});
		}

		const finalCompleted = completedTurns.map((turn, idx) => ({
			...turn,
			isFinalTurn: idx === completedTurns.length - 1,
		}));

		return {
			revision: nextRevision,
			status: "insufficient_participants",
			attendeeIds: remainingAttendees,
			turns: finalCompleted,
			speakingMinutes: finalCompleted.length * turnDurationMinutes,
			isScored: currentPlan.isScored,
			announcement:
				"Fewer than two attendees remain. Completed turns are preserved and make-up options are ready.",
			makeupOffers,
		};
	}

	// Track unaffected pending edges so we keep them whenever possible.
	const unaffectedPreferred = new Set<string>();
	for (const turn of currentPlan.turns) {
		if (
			turn.status === "upcoming" &&
			turn.interviewerId !== departedParticipantId &&
			turn.candidateId !== departedParticipantId &&
			remainingAttendees.includes(turn.interviewerId) &&
			remainingAttendees.includes(turn.candidateId)
		) {
			unaffectedPreferred.add(`${turn.interviewerId}->${turn.candidateId}`);
		}
	}

	const matchedEdges = findBestRemainingEdges(
		needsInterviewer,
		needsCandidate,
		unaffectedPreferred,
		partnerHistory4Weeks,
	);
	const orderedPendingEdges = spacePendingEdges(completedTurns, matchedEdges);

	const coveredInterviewers = new Set(
		orderedPendingEdges.map((e) => e.interviewerId),
	);
	const coveredCandidates = new Set(
		orderedPendingEdges.map((e) => e.candidateId),
	);

	const makeupOffers: MakeupOffer[] = [];
	for (const id of needsInterviewer) {
		if (!coveredInterviewers.has(id)) {
			makeupOffers.push({
				participantId: id,
				missingRole: "interviewer",
				reason:
					"No unused eligible candidate remained to complete your interviewer turn without duplicating credit.",
			});
		}
	}
	for (const id of needsCandidate) {
		if (!coveredCandidates.has(id)) {
			makeupOffers.push({
				participantId: id,
				missingRole: "candidate",
				reason:
					"No unused eligible interviewer remained to cover your candidate turn without duplicating credit.",
			});
		}
	}

	const pendingTurns: ScheduledTurn[] = orderedPendingEdges.map((edge, idx) => {
		const turnNumber = completedTurns.length + idx + 1;
		const priorCount = getPartnerRecentCount(
			edge.interviewerId,
			edge.candidateId,
			partnerHistory4Weeks,
		);
		return {
			id: `turn-r${nextRevision}-${turnNumber}-${edge.interviewerId}-${edge.candidateId}`,
			turnNumber,
			interviewerId: edge.interviewerId,
			candidateId: edge.candidateId,
			questionId: pickDistinctQuestionId(
				questionIds,
				turnNumber - 1,
				usedQuestions,
			),
			status: "upcoming",
			isScored:
				currentPlan.isScored && priorCount < MAX_SCORED_PARTNER_INTERVIEWS_4W,
			isFinalTurn: false,
		};
	});

	const allTurns = [...completedTurns, ...pendingTurns].map(
		(turn, idx, arr) => ({
			...turn,
			isFinalTurn: idx === arr.length - 1,
		}),
	);

	return {
		revision: nextRevision,
		status: allTurns.every((t) => t.isScored) ? "ready" : "unscored_fallback",
		attendeeIds: remainingAttendees,
		turns: allTurns,
		speakingMinutes: allTurns.length * turnDurationMinutes,
		isScored: allTurns.every((t) => t.isScored),
		announcement:
			makeupOffers.length > 0
				? `Schedule updated for ${remainingAttendees.length} remaining attendees. Completed turns are preserved, and a make-up turn is offered for uncovered roles.`
				: `Schedule updated for ${remainingAttendees.length} remaining attendees. Completed turns are preserved.`,
		makeupOffers,
	};
}

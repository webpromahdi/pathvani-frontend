import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	PRO_ELIGIBILITY_PRESETS,
	PRO_REFERENCE_DHAKA_DATE,
	SAMPLE_BOOKED_SESSION,
} from "@/features/learner/interviews/data/professional-fixtures";
import {
	evaluateProfessionalEligibility,
	evaluateWeeklyMentorAllowance,
} from "@/features/learner/interviews/lib/eligibility";
import {
	buildSharedTurnSchedule,
	makePartnerKey,
	rebuildScheduleAfterDeparture,
} from "@/features/learner/interviews/lib/turn-scheduler";

const FIXTURE_IDS = ["M", "N", "A", "R", "H", "S"];
const QUESTION_IDS = ["q1", "q2", "q3", "q4", "q5", "q6"];

function assertValidBalancedSchedule(
	attendeeIds: string[],
	turns: Array<{
		interviewerId: string;
		candidateId: string;
		questionId: string;
	}>,
) {
	assert.equal(turns.length, attendeeIds.length);
	const interviewers = new Set<string>();
	const candidates = new Set<string>();
	const questions = new Set<string>();

	for (const turn of turns) {
		assert.notEqual(
			turn.interviewerId,
			turn.candidateId,
			"Nobody may interview themselves",
		);
		assert.ok(attendeeIds.includes(turn.interviewerId));
		assert.ok(attendeeIds.includes(turn.candidateId));
		assert.ok(
			!interviewers.has(turn.interviewerId),
			`Duplicate interviewer credit for ${turn.interviewerId}`,
		);
		assert.ok(
			!candidates.has(turn.candidateId),
			`Duplicate candidate credit for ${turn.candidateId}`,
		);
		interviewers.add(turn.interviewerId);
		candidates.add(turn.candidateId);
		questions.add(turn.questionId);
	}

	assert.equal(interviewers.size, attendeeIds.length);
	assert.equal(candidates.size, attendeeIds.length);
	assert.equal(
		questions.size,
		turns.length,
		"Each turn should receive a distinct question",
	);
}

describe("Shared Peer Turn Scheduler (0..6 counts & absences)", () => {
	it("closes unused slot for 0 ready and offers fallback for 1 ready", () => {
		const zero = buildSharedTurnSchedule({
			readyParticipantIds: [],
			questionIds: QUESTION_IDS,
		});
		assert.equal(zero.status, "closed_unused");
		assert.equal(zero.turns.length, 0);
		assert.equal(zero.speakingMinutes, 0);

		const one = buildSharedTurnSchedule({
			readyParticipantIds: ["M"],
			questionIds: QUESTION_IDS,
		});
		assert.equal(one.status, "insufficient_participants");
		assert.equal(one.turns.length, 0);
		assert.equal(one.speakingMinutes, 0);
	});

	it("generates exact speaking durations and balanced turns for counts 2 through 6", () => {
		const expectedMinutes: Record<number, number> = {
			2: 10,
			3: 15,
			4: 20,
			5: 25,
			6: 30,
		};

		for (const count of [2, 3, 4, 5, 6]) {
			const ids = FIXTURE_IDS.slice(0, count);
			const plan = buildSharedTurnSchedule({
				readyParticipantIds: ids,
				questionIds: QUESTION_IDS,
			});
			assert.equal(plan.status, "ready");
			assert.equal(plan.speakingMinutes, expectedMinutes[count]);
			assert.equal(plan.turns[plan.turns.length - 1]?.isFinalTurn, true);
			assertValidBalancedSchedule(ids, plan.turns);
		}
	});

	it("matches both documented lobby outcomes (02->05 all 6 ready, and 02->02b Sadia absent)", () => {
		const allSix = buildSharedTurnSchedule({
			readyParticipantIds: FIXTURE_IDS,
			questionIds: QUESTION_IDS,
		});
		assert.deepEqual(
			allSix.turns.map((t) => `${t.interviewerId}->${t.candidateId}`),
			["M->N", "A->R", "H->S", "N->M", "R->A", "S->H"],
		);

		const withoutSadia = buildSharedTurnSchedule({
			readyParticipantIds: ["M", "N", "A", "R", "H"],
			questionIds: QUESTION_IDS,
		});
		assert.deepEqual(
			withoutSadia.turns.map((t) => `${t.interviewerId}->${t.candidateId}`),
			["M->N", "A->R", "H->A", "N->M", "R->H"],
		);
		// Mahdi still has turns 1 and 4
		assert.equal(withoutSadia.turns[0]?.interviewerId, "M");
		assert.equal(withoutSadia.turns[3]?.candidateId, "M");
	});

	it("handles every possible single absence dynamically from arbitrary IDs", () => {
		const customIds = ["u-10", "u-20", "u-30", "u-40", "u-50", "u-60"];
		for (const absentId of customIds) {
			const remaining = customIds.filter((id) => id !== absentId);
			const plan = buildSharedTurnSchedule({
				readyParticipantIds: remaining,
				questionIds: QUESTION_IDS,
			});
			assert.equal(plan.status, "ready");
			assert.equal(plan.speakingMinutes, 25);
			assertValidBalancedSchedule(remaining, plan.turns);
		}
	});

	it("respects 2-scored-interviews-in-4-weeks partner cap and falls back to unscored cleanly", () => {
		// Block M-N pair; scheduler should find a valid scored pairing avoiding M-N
		const avoided = buildSharedTurnSchedule({
			readyParticipantIds: ["M", "N", "A", "R"],
			questionIds: QUESTION_IDS,
			partnerHistory4Weeks: {
				[makePartnerKey("M", "N")]: 2,
			},
		});
		assert.equal(avoided.status, "ready");
		assert.equal(avoided.isScored, true);
		for (const t of avoided.turns) {
			assert.notEqual(
				makePartnerKey(t.interviewerId, t.candidateId),
				makePartnerKey("M", "N"),
			);
		}

		// Block all pairs for 2 participants -> unscored fallback
		const unscored = buildSharedTurnSchedule({
			readyParticipantIds: ["M", "N"],
			questionIds: QUESTION_IDS,
			partnerHistory4Weeks: {
				[makePartnerKey("M", "N")]: 2,
			},
		});
		assert.equal(unscored.status, "unscored_fallback");
		assert.equal(unscored.isScored, false);
		assert.equal(
			unscored.turns.every((t) => !t.isScored),
			true,
		);
	});
});

describe("Live Mid-Session Recovery & Stress Cases", () => {
	it("handles stress case #4: M->N completed then N leaves without giving M a duplicate interviewer credit", () => {
		const initial = buildSharedTurnSchedule({
			readyParticipantIds: FIXTURE_IDS,
			questionIds: QUESTION_IDS,
			revision: 1,
		});
		const turn1Id = initial.turns[0].id;
		const withTurn1Done = {
			...initial,
			turns: initial.turns.map((t, idx) =>
				idx === 0 ? { ...t, status: "completed" as const } : t,
			),
		};

		const rebuilt = rebuildScheduleAfterDeparture({
			currentPlan: withTurn1Done,
			departedParticipantId: "N",
			connectedParticipantIds: ["M", "A", "R", "H", "S"],
			questionIds: QUESTION_IDS,
		});

		assert.equal(rebuilt.revision, 2);
		// Completed Turn 1 preserved with stable ID
		assert.equal(rebuilt.turns[0]?.id, turn1Id);
		assert.equal(rebuilt.turns[0]?.status, "completed");

		// M must NOT appear as interviewer again
		const mInterviewerCount = rebuilt.turns.filter(
			(t) => t.interviewerId === "M",
		).length;
		assert.equal(mInterviewerCount, 1);

		// Departed N must not appear in any pending turn
		const pendingTurns = rebuilt.turns.filter((t) => t.status !== "completed");
		for (const t of pendingTurns) {
			assert.notEqual(t.interviewerId, "N");
			assert.notEqual(t.candidateId, "N");
			assert.notEqual(t.interviewerId, t.candidateId);
		}

		// Since 4 unused interviewers exist for 5 needed candidates, exactly 1 make-up candidate offer is generated
		assert.equal(rebuilt.makeupOffers.length, 1);
		assert.equal(rebuilt.makeupOffers[0]?.missingRole, "candidate");
	});

	it("ends gracefully below 2 attendees and preserves completed turns + offers make-up", () => {
		const initial = buildSharedTurnSchedule({
			readyParticipantIds: ["M", "N"],
			questionIds: QUESTION_IDS,
			revision: 1,
		});
		const withTurn1Done = {
			...initial,
			turns: initial.turns.map((t, idx) =>
				idx === 0 ? { ...t, status: "completed" as const } : t,
			),
		};

		const rebuilt = rebuildScheduleAfterDeparture({
			currentPlan: withTurn1Done,
			departedParticipantId: "N",
			connectedParticipantIds: ["M"],
			questionIds: QUESTION_IDS,
		});

		assert.equal(rebuilt.status, "insufficient_participants");
		assert.equal(rebuilt.attendeeIds.length, 1);
		assert.equal(rebuilt.turns.length, 1);
		assert.equal(rebuilt.turns[0]?.status, "completed");
		assert.equal(rebuilt.makeupOffers.length, 1);
		assert.equal(rebuilt.makeupOffers[0]?.participantId, "M");
		assert.equal(rebuilt.makeupOffers[0]?.missingRole, "candidate");
	});
});

describe("Professional Mock Interview Eligibility & Dhaka Weekly Boundary", () => {
	it("evaluates Pre-Mentor Score strictly on unrounded float (>= 51)", () => {
		const locked = evaluateProfessionalEligibility(
			PRO_ELIGIBILITY_PRESETS.locked,
		);
		assert.equal(locked.isUnlocked, false);
		assert.equal(locked.pointsNeeded, 5);

		const borderline = evaluateProfessionalEligibility(
			PRO_ELIGIBILITY_PRESETS.unrounded_borderline,
		);
		assert.equal(borderline.scoreMet, false);
		assert.equal(borderline.isUnlocked, false);
		assert.ok(borderline.pointsNeeded > 0);

		const eligible = evaluateProfessionalEligibility(
			PRO_ELIGIBILITY_PRESETS.eligible,
		);
		assert.equal(eligible.isUnlocked, true);
		assert.equal(eligible.pointsNeeded, 0);

		const permLost = evaluateProfessionalEligibility(
			PRO_ELIGIBILITY_PRESETS.permission_lost,
		);
		assert.equal(permLost.isUnlocked, false);
		assert.equal(permLost.isPermissionLost, true);
	});

	it("enforces 1 interview per Monday-Sunday Dhaka week and unlocks at Monday boundary", () => {
		const sameWeek = evaluateWeeklyMentorAllowance(
			[SAMPLE_BOOKED_SESSION],
			PRO_REFERENCE_DHAKA_DATE, // Sat, 2026-12-26
		);
		assert.equal(sameWeek.currentWeekStart, "2026-12-21");
		assert.equal(sameWeek.currentWeekEnd, "2026-12-27");
		assert.equal(sameWeek.canBookThisWeek, false);
		assert.equal(sameWeek.nextMondayDate, "2026-12-28");

		const nextMonday = evaluateWeeklyMentorAllowance(
			[{ ...SAMPLE_BOOKED_SESSION, status: "completed" }],
			"2026-12-28", // Mon, next Dhaka week
		);
		assert.equal(nextMonday.currentWeekStart, "2026-12-28");
		assert.equal(nextMonday.canBookThisWeek, true);
	});
});

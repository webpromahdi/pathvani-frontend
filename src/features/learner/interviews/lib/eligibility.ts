import {
	addCalendarDays,
	formatCalendarDate,
	getMondayOfWeek,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import type {
	ProfessionalBooking,
	ProfessionalEligibilityState,
} from "../data/types";

export interface ProfessionalAccessEvaluation {
	scoreMet: boolean;
	checkpointsMet: boolean;
	passMet: boolean;
	isUnlocked: boolean;
	isPermissionLost: boolean;
	pointsNeeded: number;
	displayScore: string;
	progressPercent: number;
}

/**
 * Evaluates Professional Mock Interview eligibility strictly on the unrounded
 * pre-mentor float (>= 51 before 2-decimal display rounding), required chapter
 * checkpoints, and active 3-Month Pass.
 */
export function evaluateProfessionalEligibility(
	state: ProfessionalEligibilityState,
): ProfessionalAccessEvaluation {
	// Strictly unrounded float comparison per Pathvani domain rules.
	const scoreMet = state.preMentorScore >= state.unlockThreshold;
	const checkpointsMet = state.checkpointsPassed >= state.checkpointsRequired;
	const passMet = state.passActive;
	const isUnlocked = scoreMet && checkpointsMet && passMet;
	const isPermissionLost = state.permissionLost && !isUnlocked;

	const rawRemaining = Math.max(
		0,
		state.unlockThreshold - state.preMentorScore,
	);
	// Avoid showing "0 more points" when e.g. 50.96 < 51.
	const pointsNeeded =
		rawRemaining === 0
			? 0
			: rawRemaining < 0.1
				? Number(rawRemaining.toFixed(2))
				: Number.isInteger(rawRemaining)
					? rawRemaining
					: Number(rawRemaining.toFixed(1));

	const displayScore = Number.isInteger(state.preMentorScore)
		? String(state.preMentorScore)
		: state.preMentorScore.toFixed(2).replace(/\.?0+$/, "");

	const progressPercent = Math.min(
		100,
		Math.max(0, (state.preMentorScore / state.preMentorMax) * 100),
	);

	return {
		scoreMet,
		checkpointsMet,
		passMet,
		isUnlocked,
		isPermissionLost,
		pointsNeeded,
		displayScore,
		progressPercent,
	};
}

export interface WeeklyMentorAllowance {
	currentWeekStart: string;
	currentWeekEnd: string;
	weekRangeLabel: string;
	nextMondayDate: string;
	nextMondayLabel: string;
	activeBookingThisWeek: ProfessionalBooking | null;
	completedBookingThisWeek: ProfessionalBooking | null;
	canBookThisWeek: boolean;
}

/**
 * Computes Monday–Sunday Dhaka week boundaries and enforces the 1-interview-per-week limit.
 * Unused weeks never carry forward; a new week opens at Monday 12:00 AM Asia/Dhaka.
 */
export function evaluateWeeklyMentorAllowance(
	bookings: ProfessionalBooking[],
	referenceDateIso: string | Date,
): WeeklyMentorAllowance {
	const refDhakaDate =
		typeof referenceDateIso === "string" &&
		/^\d{4}-\d{2}-\d{2}$/.test(referenceDateIso)
			? referenceDateIso
			: toDhakaDateString(referenceDateIso);

	const currentWeekStart = getMondayOfWeek(refDhakaDate);
	const currentWeekEnd = addCalendarDays(currentWeekStart, 6);
	const nextMondayDate = addCalendarDays(currentWeekStart, 7);

	const startDay = Number(currentWeekStart.slice(8, 10));
	const endDay = Number(currentWeekEnd.slice(8, 10));
	const sameMonth = currentWeekStart.slice(0, 7) === currentWeekEnd.slice(0, 7);

	const weekRangeLabel = sameMonth
		? `${startDay}–${endDay} ${formatCalendarDate(currentWeekEnd, { month: "short" })} · Dhaka time`
		: `${formatCalendarDate(currentWeekStart, { day: "numeric", month: "short" })}–${formatCalendarDate(currentWeekEnd, { day: "numeric", month: "short" })} · Dhaka time`;

	const nextMondayLabel = `Mon, ${formatCalendarDate(nextMondayDate, { day: "numeric", month: "short" })} · 12:00 AM Dhaka time`;

	const activeBookingThisWeek =
		bookings.find(
			(b) => b.weekStartDate === currentWeekStart && b.status === "booked",
		) ?? null;

	const completedBookingThisWeek =
		bookings.find(
			(b) => b.weekStartDate === currentWeekStart && b.status === "completed",
		) ?? null;

	return {
		currentWeekStart,
		currentWeekEnd,
		weekRangeLabel,
		nextMondayDate,
		nextMondayLabel,
		activeBookingThisWeek,
		completedBookingThisWeek,
		canBookThisWeek: !activeBookingThisWeek && !completedBookingThisWeek,
	};
}

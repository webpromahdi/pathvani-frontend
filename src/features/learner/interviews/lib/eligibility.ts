import {
	addCalendarDays,
	DHAKA_TIMEZONE,
	formatCalendarDate,
	toDhakaDateString,
} from "@/lib/dhaka-date";

export interface ProfessionalEligibilityInput {
	/** Unrounded score from backend (`preMentorScoreUnrounded`); gate is >= unlockThreshold before rounding. */
	preMentorScoreUnrounded: number;
	preMentorMax: number;
	unlockThreshold: number;
	checkpointsPassed: number;
	checkpointsRequired: number;
	passActive: boolean;
	permissionLost: boolean;
	/** Authoritative unlock boolean from backend overview when available. */
	backendUnlocked?: boolean;
}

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
 * pre-mentor float (>= unlockThreshold before 2-decimal display rounding),
 * required chapter checkpoints, and active 3-Month Pass.
 */
export function evaluateProfessionalEligibility(
	input: ProfessionalEligibilityInput,
): ProfessionalAccessEvaluation {
	const scoreMet = input.preMentorScoreUnrounded >= input.unlockThreshold;
	const checkpointsMet = input.checkpointsPassed >= input.checkpointsRequired;
	const passMet = input.passActive;
	const derivedUnlocked = scoreMet && checkpointsMet && passMet;
	const isUnlocked =
		input.backendUnlocked !== undefined
			? input.backendUnlocked && derivedUnlocked
			: derivedUnlocked;
	const isPermissionLost = input.permissionLost && !isUnlocked;

	const rawRemaining = Math.max(
		0,
		input.unlockThreshold - input.preMentorScoreUnrounded,
	);
	const pointsNeeded =
		rawRemaining === 0
			? 0
			: rawRemaining < 0.1
				? Number(rawRemaining.toFixed(2))
				: Number.isInteger(rawRemaining)
					? rawRemaining
					: Number(rawRemaining.toFixed(1));

	const displayScore = Number.isInteger(input.preMentorScoreUnrounded)
		? String(input.preMentorScoreUnrounded)
		: input.preMentorScoreUnrounded.toFixed(2).replace(/\.?0+$/, "");

	const progressPercent =
		input.preMentorMax > 0
			? Math.min(
					100,
					Math.max(
						0,
						(input.preMentorScoreUnrounded / input.preMentorMax) * 100,
					),
				)
			: 0;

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

export function formatDhakaWeekRangeLabel(
	weekStartDate: string,
	weekEndDate: string,
): string {
	const startDay = Number(weekStartDate.slice(8, 10));
	const endDay = Number(weekEndDate.slice(8, 10));
	const sameMonth = weekStartDate.slice(0, 7) === weekEndDate.slice(0, 7);
	if (sameMonth && Number.isFinite(startDay) && Number.isFinite(endDay)) {
		return `${startDay}–${endDay} ${formatCalendarDate(weekEndDate, { month: "short" })} · Dhaka time`;
	}
	return `${formatCalendarDate(weekStartDate, { day: "numeric", month: "short" })}–${formatCalendarDate(weekEndDate, { day: "numeric", month: "short" })} · Dhaka time`;
}

export function formatNextMondayLabel(nextMondayDate: string): string {
	return `Mon, ${formatCalendarDate(nextMondayDate, { day: "numeric", month: "short" })} · 12:00 AM Dhaka time`;
}

export function formatDhakaDateTimeLabel(
	iso: string,
	todayDhaka: string = toDhakaDateString(),
): string {
	const dateKey = toDhakaDateString(iso);
	const tomorrowDhaka = addCalendarDays(todayDhaka, 1);
	const timePart = new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		minute: "2-digit",
		hour12: true,
		timeZone: DHAKA_TIMEZONE,
	}).format(new Date(iso));

	if (dateKey === todayDhaka) {
		return `Today, ${timePart}`;
	}
	if (dateKey === tomorrowDhaka) {
		return `Tomorrow, ${timePart}`;
	}
	const dayPart = new Intl.DateTimeFormat("en-US", {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: DHAKA_TIMEZONE,
	}).format(new Date(iso));
	return `${dayPart}, ${timePart}`;
}

export function formatDhakaTimeShort(iso: string): string {
	return new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		minute: "2-digit",
		hour12: true,
		timeZone: DHAKA_TIMEZONE,
	}).format(new Date(iso));
}

export function formatClockMmSs(totalSeconds: number): string {
	const safe = Math.max(0, Math.floor(totalSeconds));
	const m = Math.floor(safe / 60);
	const s = safe % 60;
	return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export interface PreferredStartOption {
	iso: string;
	label: string;
}

/**
 * Generates upcoming real Asia/Dhaka (`+06:00`) preferred start-time options
 * for private 1-on-1 matchmaking requests (strict `z.iso.datetime({ offset: true })`).
 */
export function buildPreferredPrivateStartOptions(
	now: Date = new Date(),
): PreferredStartOption[] {
	const offsetsMinutes = [15, 60, 180, 24 * 60];
	const todayDhaka = toDhakaDateString(now);

	return offsetsMinutes.map((mins) => {
		const target = new Date(now.getTime() + mins * 60 * 1000);
		// Snap to nearest 5 minutes cleanly
		const snappedMs =
			Math.ceil(target.getTime() / (5 * 60 * 1000)) * 5 * 60 * 1000;
		const snapped = new Date(snappedMs);
		const dhakaShifted = new Date(snapped.getTime() + 6 * 60 * 60 * 1000);
		const yyyy = dhakaShifted.getUTCFullYear();
		const mm = String(dhakaShifted.getUTCMonth() + 1).padStart(2, "0");
		const dd = String(dhakaShifted.getUTCDate()).padStart(2, "0");
		const hh = String(dhakaShifted.getUTCHours()).padStart(2, "0");
		const min = String(dhakaShifted.getUTCMinutes()).padStart(2, "0");
		const iso = `${yyyy}-${mm}-${dd}T${hh}:${min}:00+06:00`;
		return {
			iso,
			label: `${formatDhakaDateTimeLabel(iso, todayDhaka)} Dhaka time`,
		};
	});
}

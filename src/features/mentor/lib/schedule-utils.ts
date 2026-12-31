import {
	addCalendarDays,
	formatCalendarDate,
	getIsoDayOfWeek,
	getShortDayNameFromIsoWeekday,
} from "@/lib/dhaka-date";
import type {
	AvailabilitySlot,
	BulkSlotPreviewItem,
	MentorInterview,
	MentorProfile,
	MentorScorecard,
	MentorTrackId,
	SampleCalibrationAssessment,
	ScoringLevel,
} from "../types";

export const MENTOR_SLOT_DURATION_MINUTES = 10;

/** Reference "today" in Asia/Dhaka matching the unified mock schedule (Wednesday, 30 Dec 2026). */
export const MOCK_TODAY_DHAKA = "2026-12-30";

export const SCORING_LEVEL_VALUE: Record<ScoringLevel, number> = {
	insufficient: 1,
	developing: 2,
	proficient: 3,
	advanced: 4,
};

export const SCORING_LEVEL_LABELS: Record<ScoringLevel, string> = {
	insufficient: "Insufficient",
	developing: "Developing",
	proficient: "Proficient",
	advanced: "Advanced",
};

/** Returns Monday YYYY-MM-DD for the Asia/Dhaka week containing `dateStr`. */
export function getDhakaWeekStart(dateStr: string): string {
	const isoDow = getIsoDayOfWeek(dateStr); // 1 = Mon ... 7 = Sun
	return addCalendarDays(dateStr, -(isoDow - 1));
}

export interface DhakaWeekDayItem {
	date: string;
	shortDay: string;
	dayNumberPadded: string;
}

/** Returns all 7 days (Mon–Sun) for the week starting at `weekStartDate`. */
export function getDhakaWeekDays(weekStartDate: string): DhakaWeekDayItem[] {
	return Array.from({ length: 7 }, (_, index) => {
		const date = addCalendarDays(weekStartDate, index);
		const dayNumber = date.slice(8, 10);
		return {
			date,
			shortDay: getShortDayNameFromIsoWeekday(index + 1),
			dayNumberPadded: dayNumber,
		};
	});
}

/** Formats e.g. `28 Dec 2026 – 3 Jan 2027` or `4 Jan – 10 Jan 2027`. */
export function formatDhakaWeekHeaderRange(weekStartDate: string): string {
	const weekEndDate = addCalendarDays(weekStartDate, 6);
	const startYear = weekStartDate.slice(0, 4);
	const endYear = weekEndDate.slice(0, 4);
	const startDay = Number(weekStartDate.slice(8, 10));
	const endDay = Number(weekEndDate.slice(8, 10));
	const startMonth = formatCalendarDate(weekStartDate, { month: "short" });
	const endMonth = formatCalendarDate(weekEndDate, { month: "short" });

	if (startYear !== endYear) {
		return `${startDay} ${startMonth} ${startYear} – ${endDay} ${endMonth} ${endYear}`;
	}
	return `${startDay} ${startMonth} – ${endDay} ${endMonth} ${endYear}`;
}

/** Formats `2026-12-30` as `Wednesday, 30 December`. */
export function formatDhakaFullDayHeading(dateStr: string): string {
	const weekday = formatCalendarDate(dateStr, { weekday: "long" });
	const day = Number(dateStr.slice(8, 10));
	const month = formatCalendarDate(dateStr, { month: "long" });
	return `${weekday}, ${day} ${month}`;
}

/** Formats `2026-12-30` as `Wednesday, 30 Dec`. */
export function formatDhakaShortDayHeading(dateStr: string): string {
	const weekday = formatCalendarDate(dateStr, { weekday: "long" });
	const day = Number(dateStr.slice(8, 10));
	const month = formatCalendarDate(dateStr, { month: "short" });
	return `${weekday}, ${day} ${month}`;
}

/** Formats minutes since 00:00 (e.g. 1200 -> `8:00 PM`). */
export function formatMinuteTo12Hour(minuteOfDay: number): string {
	const normalized = ((minuteOfDay % 1440) + 1440) % 1440;
	const hours24 = Math.floor(normalized / 60);
	const minutes = normalized % 60;
	const period = hours24 >= 12 ? "PM" : "AM";
	const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
	return `${hours12}:${String(minutes).padStart(2, "0")} ${period}`;
}

/** Formats a 10-minute range cleanly like `7:00 – 7:10 PM` or `11:55 AM – 12:05 PM`. */
export function formatSlotTimeRange(
	startMinute: number,
	endMinute: number,
): string {
	const startPeriod = startMinute >= 720 ? "PM" : "AM";
	const endPeriod = endMinute >= 720 ? "PM" : "AM";
	const startStr = formatMinuteTo12Hour(startMinute);
	const endStr = formatMinuteTo12Hour(endMinute);

	if (startPeriod === endPeriod) {
		return `${startStr.replace(/ (AM|PM)$/, "")} – ${endStr}`;
	}
	return `${startStr} – ${endStr}`;
}

/** Formats `Today, 8:30 PM`, `Tomorrow, 7:00 PM`, or `2 Jan, 8:00 PM`. */
export function formatRelativeInterviewDateTime(
	dateStr: string,
	startMinute: number,
	todayDhaka: string = MOCK_TODAY_DHAKA,
): string {
	const timePart = formatMinuteTo12Hour(startMinute);
	if (dateStr === todayDhaka) return `Today, ${timePart}`;
	if (dateStr === addCalendarDays(todayDhaka, 1)) {
		return `Tomorrow, ${timePart}`;
	}
	const day = Number(dateStr.slice(8, 10));
	const month = formatCalendarDate(dateStr, { month: "short" });
	return `${day} ${month}, ${timePart}`;
}

/** Formats `30 Dec 2026 · 8:00 PM`. */
export function formatScorecardDateTime(
	dateStr: string,
	startMinute: number,
): string {
	const day = Number(dateStr.slice(8, 10));
	const month = formatCalendarDate(dateStr, { month: "short" });
	const year = dateStr.slice(0, 4);
	return `${day} ${month} ${year} · ${formatMinuteTo12Hour(startMinute)}`;
}

/** Formats `Dec 30, 2026 · 7:30 PM` matching My Earnings table. */
export function formatEarningDateTime(
	dateStr: string,
	startMinute: number,
): string {
	const month = formatCalendarDate(dateStr, { month: "short" });
	const day = Number(dateStr.slice(8, 10));
	const year = dateStr.slice(0, 4);
	return `${month} ${day}, ${year} · ${formatMinuteTo12Hour(startMinute)}`;
}

/** Builds an ISO string with explicit `+06:00` offset from Dhaka date + minute. */
export function buildDhakaIso(dateStr: string, minuteOfDay: number): string {
	const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, "0");
	const mins = String(minuteOfDay % 60).padStart(2, "0");
	return `${dateStr}T${hours}:${mins}:00+06:00`;
}

/** Checks whether `[startA, endA)` overlaps `[startB, endB)`. */
export function intervalsOverlap(
	startA: number,
	endA: number,
	startB: number,
	endB: number,
): boolean {
	return startA < endB && startB < endA;
}

/** Finds an overlapping slot on the same Asia/Dhaka date across all tracks. */
export function findOverlappingSlot(
	existingSlots: readonly AvailabilitySlot[],
	date: string,
	startMinute: number,
	endMinute: number,
): AvailabilitySlot | undefined {
	return existingSlots.find(
		(slot) =>
			slot.date === date &&
			intervalsOverlap(
				slot.startMinute,
				slot.endMinute,
				startMinute,
				endMinute,
			),
	);
}

/**
 * Generates a preview of 10-minute slots within `[rangeStartMinute, rangeEndMinute]`
 * separated by `gapMinutes`, marking any slot that overlaps an existing slot on that date.
 */
export function previewBulkSlots(params: {
	date: string;
	rangeStartMinute: number;
	rangeEndMinute: number;
	gapMinutes: number;
	trackId: MentorTrackId;
	trackName: string;
	existingSlots: readonly AvailabilitySlot[];
}): BulkSlotPreviewItem[] {
	const {
		date,
		rangeStartMinute,
		rangeEndMinute,
		gapMinutes,
		trackId,
		trackName,
		existingSlots,
	} = params;

	if (rangeEndMinute - rangeStartMinute < MENTOR_SLOT_DURATION_MINUTES) {
		return [];
	}

	const step = MENTOR_SLOT_DURATION_MINUTES + Math.max(0, gapMinutes);
	const items: BulkSlotPreviewItem[] = [];

	for (
		let cursor = rangeStartMinute;
		cursor + MENTOR_SLOT_DURATION_MINUTES <= rangeEndMinute;
		cursor += step
	) {
		const endMinute = cursor + MENTOR_SLOT_DURATION_MINUTES;
		const conflict = findOverlappingSlot(
			existingSlots,
			date,
			cursor,
			endMinute,
		);
		items.push({
			date,
			startMinute: cursor,
			endMinute,
			trackId,
			trackName,
			hasOverlap: Boolean(conflict),
			overlapReason: conflict
				? `Overlaps ${formatSlotTimeRange(conflict.startMinute, conflict.endMinute)} (${conflict.status})`
				: undefined,
		});
	}

	return items;
}

/** Only unbooked `available` slots may be removed. Booked and completed slots are protected. */
export function canRemoveSlot(slot: AvailabilitySlot): boolean {
	return slot.status === "available";
}

/** Sorts interviews chronologically by Asia/Dhaka date & start minute. */
export function compareInterviewsChronologically(
	a: Pick<MentorInterview, "date" | "startMinute">,
	b: Pick<MentorInterview, "date" | "startMinute">,
): number {
	if (a.date !== b.date) return a.date.localeCompare(b.date);
	return a.startMinute - b.startMinute;
}

/**
 * Selects the single Next Interview (earliest upcoming/in-progress) and the remaining
 * Upcoming interviews WITHOUT duplicating the Next Interview booking.
 */
export function selectNextAndUpcomingInterviews(
	interviews: readonly MentorInterview[],
): {
	nextInterview: MentorInterview | null;
	upcomingExcludingNext: MentorInterview[];
} {
	const activeUpcoming = interviews
		.filter(
			(item) => item.status === "upcoming" || item.status === "in_progress",
		)
		.sort(compareInterviewsChronologically);

	if (activeUpcoming.length === 0) {
		return { nextInterview: null, upcomingExcludingNext: [] };
	}

	const [nextInterview, ...upcomingExcludingNext] = activeUpcoming;
	return {
		nextInterview: nextInterview ?? null,
		upcomingExcludingNext,
	};
}

/** Verifies whether the mentor currently holds valid verification and calibration for qualifying Scorecards. */
export function canSubmitQualifyingScorecard(profile: MentorProfile): {
	allowed: boolean;
	reason?: string;
} {
	if (profile.verificationStatus !== "verified") {
		return {
			allowed: false,
			reason:
				"Your mentor verification is currently under review. Complete verification before submitting qualifying Scorecards.",
		};
	}
	if (profile.calibrationStatus === "recalibration_required") {
		return {
			allowed: false,
			reason: `Calibration consistency (${profile.calibrationAgreementPercent}%) is below the ${profile.calibrationThresholdPercent}% threshold. Complete an assigned sample assessment in Profile & Verification to restore submission privileges.`,
		};
	}
	return { allowed: true };
}

/**
 * Measures agreement % between mentor sample ratings and reference evaluations (§9.3).
 * Exact match = 100%, 1-level difference = 65%, 2-level = 25%, 3-level = 0%.
 */
export function calculateCalibrationAgreement(
	sample: SampleCalibrationAssessment,
	mentorRatings: Record<string, ScoringLevel>,
): number {
	if (sample.criteria.length === 0) return 0;
	let totalPoints = 0;
	for (const criterion of sample.criteria) {
		const chosen = mentorRatings[criterion.id];
		if (!chosen) continue;
		const diff = Math.abs(
			SCORING_LEVEL_VALUE[chosen] -
				SCORING_LEVEL_VALUE[criterion.referenceLevel],
		);
		if (diff === 0) totalPoints += 100;
		else if (diff === 1) totalPoints += 65;
		else if (diff === 2) totalPoints += 25;
	}
	return Math.round(totalPoints / sample.criteria.length);
}

/** Generates a concise, realistic mentor-reviewable assessment note from selected criteria & feedback. */
export function generateSimulatedAiNote(params: {
	candidateName: string;
	criteria: readonly { id: string; name: string }[];
	ratings: Record<string, ScoringLevel | null>;
	strength: string;
	improvement: string;
	recommendedTopics: readonly string[];
}): string {
	const firstName = params.candidateName.split(" ")[0] ?? params.candidateName;
	const strongCriteria = params.criteria
		.filter((c) => {
			const r = params.ratings[c.id];
			return r === "proficient" || r === "advanced";
		})
		.map((c) => c.name.toLowerCase());
	const growthCriteria = params.criteria
		.filter((c) => {
			const r = params.ratings[c.id];
			return r === "insufficient" || r === "developing";
		})
		.map((c) => c.name.toLowerCase());

	const parts: string[] = [];

	if (params.strength.trim()) {
		const cleanStrength = params.strength.trim().replace(/\.$/, "");
		parts.push(
			`${firstName} demonstrated solid poise: ${cleanStrength.charAt(0).toLowerCase()}${cleanStrength.slice(1)}.`,
		);
	} else if (strongCriteria.length > 0) {
		parts.push(
			`${firstName} performed solidly in ${strongCriteria.slice(0, 2).join(" and ")}.`,
		);
	} else {
		parts.push(
			`${firstName} engaged thoughtfully across the 10-minute technical discussion.`,
		);
	}

	if (params.improvement.trim()) {
		const cleanImprovement = params.improvement.trim().replace(/\.$/, "");
		parts.push(`Next focus: ${cleanImprovement}.`);
	} else if (growthCriteria.length > 0) {
		parts.push(
			`Prioritize deeper practice in ${growthCriteria.slice(0, 2).join(" and ")} before the next weekly session.`,
		);
	}

	if (params.recommendedTopics.length > 0) {
		parts.push(
			`Recommended review: ${params.recommendedTopics.slice(0, 2).join(" and ")}.`,
		);
	}

	return parts.join(" ");
}

export function isScorecardReadyForSubmission(
	interview: MentorInterview,
	scorecard: MentorScorecard,
): { ready: boolean; missing: string[] } {
	const missing: string[] = [];
	const unrated = interview.criteriaPrompts.filter(
		(c) => !scorecard.ratings[c.criterionId],
	);
	if (unrated.length > 0) {
		missing.push(
			`Rate all ${interview.criteriaPrompts.length} assessment criteria`,
		);
	}
	if (scorecard.strength.trim().length < 3) {
		missing.push("Add one candidate strength");
	}
	if (scorecard.improvement.trim().length < 3) {
		missing.push("Add one improvement point");
	}
	if (scorecard.assessmentNote.trim().length < 10) {
		missing.push("Add a short professional assessment note");
	}
	return { ready: missing.length === 0, missing };
}

export const DHAKA_TIMEZONE = "Asia/Dhaka" as const;

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const ISO_DAY_NAMES: readonly string[] = [
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
	"Sunday",
];

const ISO_SHORT_DAY_NAMES: readonly string[] = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun",
];

export interface DhakaWeekBounds {
	weekStartDate: string;
	weekEndDate: string;
	calendarDates: string[];
	sprintWeekNumber: number;
}

/** Converts a Date or ISO timestamp into YYYY-MM-DD in Asia/Dhaka (UTC+6, no DST). */
export function toDhakaDateString(input: Date | string = new Date()): string {
	const date = typeof input === "string" ? new Date(input) : input;
	const shifted = new Date(date.getTime() + DHAKA_OFFSET_MS);
	const year = shifted.getUTCFullYear();
	const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
	const day = String(shifted.getUTCDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

export function parseCalendarDateToUtcMs(dateStr: string): number {
	const [yearStr, monthStr, dayStr] = dateStr.split("-");
	return Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr));
}

export function addCalendarDays(dateStr: string, days: number): string {
	const ms = parseCalendarDateToUtcMs(dateStr) + days * MS_PER_DAY;
	const date = new Date(ms);
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, "0");
	const day = String(date.getUTCDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

/** Adds whole calendar months to a YYYY-MM-DD date string, clamping end-of-month overflow. */
export function addCalendarMonths(dateStr: string, months: number): string {
	const [yearStr, monthStr, dayStr] = dateStr.split("-");
	const startYear = Number(yearStr);
	const startMonthIndex = Number(monthStr) - 1;
	const startDay = Number(dayStr);

	const totalMonths = startYear * 12 + startMonthIndex + months;
	const targetYear = Math.floor(totalMonths / 12);
	const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
	const maxDayInTargetMonth = new Date(
		Date.UTC(targetYear, targetMonthIndex + 1, 0),
	).getUTCDate();
	const clampedDay = Math.min(startDay, maxDayInTargetMonth);

	const year = String(targetYear).padStart(4, "0");
	const month = String(targetMonthIndex + 1).padStart(2, "0");
	const day = String(clampedDay).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

/**
 * Adds whole calendar months to an instant in Asia/Dhaka wall-clock time,
 * preserving the time-of-day in UTC+6 (no DST).
 */
export function addCalendarMonthsInDhaka(
	input: Date | string,
	months: number,
): string {
	const date = typeof input === "string" ? new Date(input) : input;
	const shifted = new Date(date.getTime() + DHAKA_OFFSET_MS);
	const startDateStr = `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
	const targetDateStr = addCalendarMonths(startDateStr, months);
	const [yearStr, monthStr, dayStr] = targetDateStr.split("-");
	const targetDhakaMs = Date.UTC(
		Number(yearStr),
		Number(monthStr) - 1,
		Number(dayStr),
		shifted.getUTCHours(),
		shifted.getUTCMinutes(),
		shifted.getUTCSeconds(),
		shifted.getUTCMilliseconds(),
	);
	return new Date(targetDhakaMs - DHAKA_OFFSET_MS).toISOString();
}

/**
 * Computes remaining whole calendar days until `expiresAtIso` in Asia/Dhaka.
 * Returns 0 when expired (`expiresAt <= asOfDate`).
 */
export function computeRemainingDaysInDhaka(
	expiresAtIso: string | null | undefined,
	asOfDate: Date = new Date(),
): number {
	if (!expiresAtIso) return 0;
	const expiresMs = new Date(expiresAtIso).getTime();
	if (Number.isNaN(expiresMs) || expiresMs <= asOfDate.getTime()) return 0;
	const todayDhaka = toDhakaDateString(asOfDate);
	const expiryDhaka = toDhakaDateString(expiresAtIso);
	const dayDiff = diffCalendarDays(todayDhaka, expiryDhaka);
	return Math.max(1, dayDiff);
}

/** Formats a calendar date or ISO timestamp as `20 Dec 2026` in Asia/Dhaka. */
export function formatDhakaDateDayMonthYear(input: string): string {
	if (isValidCalendarDate(input)) {
		return new Intl.DateTimeFormat("en-GB", {
			day: "numeric",
			month: "short",
			year: "numeric",
			timeZone: "UTC",
		}).format(new Date(parseCalendarDateToUtcMs(input)));
	}
	return new Intl.DateTimeFormat("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: DHAKA_TIMEZONE,
	}).format(new Date(input));
}

export function diffCalendarDays(startDate: string, endDate: string): number {
	return Math.round(
		(parseCalendarDateToUtcMs(endDate) - parseCalendarDateToUtcMs(startDate)) /
			MS_PER_DAY,
	);
}

export function isValidCalendarDate(dateStr: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
	return addCalendarDays(dateStr, 0) === dateStr;
}

export function enumerateCalendarDates(
	startDate: string,
	endDate: string,
): string[] {
	const span = diffCalendarDays(startDate, endDate);
	if (span < 0) return [];
	const dates: string[] = [];
	for (let offset = 0; offset <= span; offset += 1) {
		dates.push(addCalendarDays(startDate, offset));
	}
	return dates;
}

/** ISO weekday: 1 = Monday ... 7 = Sunday. */
export function getIsoDayOfWeek(dateStr: string): number {
	const utcDay = new Date(parseCalendarDateToUtcMs(dateStr)).getUTCDay();
	return utcDay === 0 ? 7 : utcDay;
}

export function getDayNameFromIsoWeekday(isoDayOfWeek: number): string {
	return ISO_DAY_NAMES[isoDayOfWeek - 1] ?? "Monday";
}

export function getShortDayNameFromIsoWeekday(isoDayOfWeek: number): string {
	return ISO_SHORT_DAY_NAMES[isoDayOfWeek - 1] ?? "Mon";
}

/** Returns the Monday (start) of the Monday–Sunday week containing `dateStr`. */
export function getMondayOfWeek(dateStr: string): string {
	const isoDow = getIsoDayOfWeek(dateStr);
	return addCalendarDays(dateStr, -(isoDow - 1));
}

export interface SprintAnchorDates {
	passStartedAt: string | null;
	enrolledAt: string;
}

export function getEnrollmentSprintAnchorMonday(
	anchor: SprintAnchorDates,
): string {
	const baseDate = anchor.passStartedAt ?? anchor.enrolledAt;
	return getMondayOfWeek(toDhakaDateString(baseDate));
}

export function computeSprintWeekNumber(
	anchor: SprintAnchorDates,
	calendarDate: string,
): number {
	const anchorMonday = getEnrollmentSprintAnchorMonday(anchor);
	const targetMonday = getMondayOfWeek(calendarDate);
	const dayDiff = diffCalendarDays(anchorMonday, targetMonday);
	return Math.max(1, Math.floor(dayDiff / 7) + 1);
}

export function getDhakaWeekBoundsForDate(
	anchor: SprintAnchorDates,
	dateStr: string,
): DhakaWeekBounds {
	const weekStartDate = getMondayOfWeek(dateStr);
	const weekEndDate = addCalendarDays(weekStartDate, 6);
	return {
		weekStartDate,
		weekEndDate,
		calendarDates: enumerateCalendarDates(weekStartDate, weekEndDate),
		sprintWeekNumber: computeSprintWeekNumber(anchor, weekStartDate),
	};
}

export function getDhakaWeekBoundsForWeekNumber(
	anchor: SprintAnchorDates,
	weekNumber: number,
): DhakaWeekBounds {
	const safeWeek = Math.max(1, Math.floor(weekNumber));
	const anchorMonday = getEnrollmentSprintAnchorMonday(anchor);
	const weekStartDate = addCalendarDays(anchorMonday, (safeWeek - 1) * 7);
	const weekEndDate = addCalendarDays(weekStartDate, 6);
	return {
		weekStartDate,
		weekEndDate,
		calendarDates: enumerateCalendarDates(weekStartDate, weekEndDate),
		sprintWeekNumber: safeWeek,
	};
}

export function formatCalendarDate(
	dateStr: string,
	options: Intl.DateTimeFormatOptions = {
		month: "short",
		day: "numeric",
		year: "numeric",
	},
): string {
	if (!isValidCalendarDate(dateStr)) return dateStr;
	return new Intl.DateTimeFormat("en-US", {
		...options,
		timeZone: "UTC",
	}).format(new Date(parseCalendarDateToUtcMs(dateStr)));
}

export function formatShortMonthDay(dateStr: string): string {
	return formatCalendarDate(dateStr, { month: "short", day: "numeric" });
}

export function formatWeekDateRange(
	weekStartDate: string,
	weekEndDate: string,
): string {
	if (
		!isValidCalendarDate(weekStartDate) ||
		!isValidCalendarDate(weekEndDate)
	) {
		return `${weekStartDate} – ${weekEndDate}`;
	}
	const sameYear = weekStartDate.slice(0, 4) === weekEndDate.slice(0, 4);
	const startLabel = formatCalendarDate(weekStartDate, {
		month: "short",
		day: "numeric",
		...(sameYear ? {} : { year: "numeric" }),
	});
	const endLabel = formatCalendarDate(weekEndDate, {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
	return `${startLabel} – ${endLabel}`;
}

export function formatIsoTimestampInDhaka(
	iso: string,
	options: Intl.DateTimeFormatOptions = {
		month: "short",
		day: "numeric",
		year: "numeric",
	},
): string {
	return new Intl.DateTimeFormat("en-US", {
		...options,
		timeZone: DHAKA_TIMEZONE,
	}).format(new Date(iso));
}

export function formatBdtFromPoisha(amountPoisha: number): string {
	return (amountPoisha / 100).toFixed(2);
}

export const DHAKA_TIMEZONE = "Asia/Dhaka" as const;

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const ISO_SHORT_DAY_NAMES: readonly string[] = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun",
];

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

const utcDayMonthYearEnGbFormatter = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: "UTC",
});

const dhakaDayMonthYearEnGbFormatter = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: DHAKA_TIMEZONE,
});

const utcMonthYearEnGbFormatter = new Intl.DateTimeFormat("en-GB", {
	month: "short",
	year: "numeric",
	timeZone: "UTC",
});

const utcDayMonthEnGbFormatter = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	timeZone: "UTC",
});

const utcWeekdayDayMonthEnGbFormatter = new Intl.DateTimeFormat("en-GB", {
	weekday: "short",
	day: "numeric",
	month: "short",
	timeZone: "UTC",
});

const dhakaTimeShortEnUsFormatter = new Intl.DateTimeFormat("en-US", {
	hour: "numeric",
	minute: "2-digit",
	hour12: true,
	timeZone: DHAKA_TIMEZONE,
});

const dhakaWeekdayDayMonthEnUsFormatter = new Intl.DateTimeFormat("en-US", {
	weekday: "short",
	day: "numeric",
	month: "short",
	timeZone: DHAKA_TIMEZONE,
});

const utcDefaultEnUsFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric",
	timeZone: "UTC",
});

const utcShortMonthDayEnUsFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});

const dhakaDefaultEnUsFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric",
	timeZone: DHAKA_TIMEZONE,
});

/** Formats a calendar date or ISO timestamp as `20 Dec 2026` in Asia/Dhaka. */
export function formatDhakaDateDayMonthYear(input: string): string {
	if (isValidCalendarDate(input)) {
		return utcDayMonthYearEnGbFormatter.format(
			new Date(parseCalendarDateToUtcMs(input)),
		);
	}
	return dhakaDayMonthYearEnGbFormatter.format(new Date(input));
}

/** Formats an ISO timestamp as `4:30 PM` in Asia/Dhaka. */
export function formatDhakaTimeShort(iso: string): string {
	return dhakaTimeShortEnUsFormatter.format(new Date(iso));
}

/** Formats an ISO timestamp as `Wed, 23 Dec` in Asia/Dhaka. */
export function formatDhakaWeekdayDayMonth(iso: string): string {
	return dhakaWeekdayDayMonthEnUsFormatter.format(new Date(iso));
}

/** Formats a UTC Date as `Dec 2026` (`en-GB`). */
export function formatUtcMonthYearEnGb(date: Date): string {
	return utcMonthYearEnGbFormatter.format(date);
}

/** Formats a UTC Date as `23 Dec` (`en-GB`). */
export function formatUtcDayMonthEnGb(date: Date): string {
	return utcDayMonthEnGbFormatter.format(date);
}

/** Formats a UTC Date as `23 Dec 2026` (`en-GB`). */
export function formatUtcDayMonthYearEnGb(date: Date): string {
	return utcDayMonthYearEnGbFormatter.format(date);
}

/** Formats a calendar date as `Wed, 23 Dec` (`en-GB`, UTC). */
export function formatUtcWeekdayDayMonthEnGb(dateStr: string): string {
	if (!isValidCalendarDate(dateStr)) return dateStr;
	return utcWeekdayDayMonthEnGbFormatter.format(
		new Date(parseCalendarDateToUtcMs(dateStr)),
	);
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

export function getShortDayNameFromIsoWeekday(isoDayOfWeek: number): string {
	return ISO_SHORT_DAY_NAMES[isoDayOfWeek - 1] ?? "Mon";
}

export function formatCalendarDate(
	dateStr: string,
	options?: Intl.DateTimeFormatOptions,
): string {
	if (!isValidCalendarDate(dateStr)) return dateStr;
	const date = new Date(parseCalendarDateToUtcMs(dateStr));
	if (!options) {
		return utcDefaultEnUsFormatter.format(date);
	}
	return new Intl.DateTimeFormat("en-US", {
		...options,
		timeZone: "UTC",
	}).format(date);
}

export function formatShortMonthDay(dateStr: string): string {
	if (!isValidCalendarDate(dateStr)) return dateStr;
	return utcShortMonthDayEnUsFormatter.format(
		new Date(parseCalendarDateToUtcMs(dateStr)),
	);
}

export function formatIsoTimestampInDhaka(
	iso: string,
	options?: Intl.DateTimeFormatOptions,
): string {
	const date = new Date(iso);
	if (!options) {
		return dhakaDefaultEnUsFormatter.format(date);
	}
	return new Intl.DateTimeFormat("en-US", {
		...options,
		timeZone: DHAKA_TIMEZONE,
	}).format(date);
}

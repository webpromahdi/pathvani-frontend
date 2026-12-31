import type {
	MentorInterviewListItem,
	MentorNextInterview,
} from "@/api/contracts/mentor";
import {
	addCalendarDays,
	formatCalendarDate,
	formatDhakaDateDayMonthYear,
	formatDhakaTimeShort,
	getIsoDayOfWeek,
	getShortDayNameFromIsoWeekday,
	toDhakaDateString,
} from "@/lib/dhaka-date";

/** Returns Monday YYYY-MM-DD for the Asia/Dhaka week containing `dateStr`. */
export function getDhakaWeekStart(dateStr: string): string {
	const isoDow = getIsoDayOfWeek(dateStr);
	return addCalendarDays(dateStr, -(isoDow - 1));
}

export interface DhakaWeekDayItem {
	date: string;
	shortDay: string;
	dayOfWeek: number;
	dayNumberPadded: string;
}

/** Returns all 7 days (Mon–Sun) for the week starting at `weekStartDate`. */
export function getDhakaWeekDays(weekStartDate: string): DhakaWeekDayItem[] {
	return Array.from({ length: 7 }, (_, index) => {
		const date = addCalendarDays(weekStartDate, index);
		return {
			date,
			shortDay: getShortDayNameFromIsoWeekday(index + 1),
			dayOfWeek: index + 1,
			dayNumberPadded: date.slice(8, 10),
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

/** Formats an ISO start/end timestamp range cleanly in Asia/Dhaka, e.g. `7:00 – 7:10 PM`. */
export function formatIsoSlotRangeDhaka(
	startIso: string,
	endIso: string,
): string {
	const startStr = formatDhakaTimeShort(startIso);
	const endStr = formatDhakaTimeShort(endIso);
	const startPeriod = startStr.slice(-2);
	const endPeriod = endStr.slice(-2);
	if (startPeriod === endPeriod) {
		return `${startStr.replace(/ (AM|PM)$/, "")} – ${endStr}`;
	}
	return `${startStr} – ${endStr}`;
}

/** Formats `HH:mm` (24h) as `8:00 PM`. */
export function formatHhmmTo12Hour(hhmm: string): string {
	const [hStr, mStr] = hhmm.split(":");
	const hours24 = Number(hStr ?? 0);
	const minutes = Number(mStr ?? 0);
	const period = hours24 >= 12 ? "PM" : "AM";
	const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
	return `${hours12}:${String(minutes).padStart(2, "0")} ${period}`;
}

/** Formats `Today, 8:30 PM`, `Tomorrow, 7:00 PM`, or `2 Jan, 8:00 PM` in Asia/Dhaka. */
export function formatRelativeIsoDhaka(
	iso: string,
	todayDhaka: string = toDhakaDateString(),
): string {
	const dateKey = toDhakaDateString(iso);
	const timePart = formatDhakaTimeShort(iso);
	if (dateKey === todayDhaka) return `Today, ${timePart}`;
	if (dateKey === addCalendarDays(todayDhaka, 1)) {
		return `Tomorrow, ${timePart}`;
	}
	const day = Number(dateKey.slice(8, 10));
	const month = formatCalendarDate(dateKey, { month: "short" });
	return `${day} ${month}, ${timePart}`;
}

/** Formats `30 Dec 2026 · 8:00 PM` in Asia/Dhaka. */
export function formatScorecardIsoDhaka(iso: string): string {
	return `${formatDhakaDateDayMonthYear(iso)} · ${formatDhakaTimeShort(iso)}`;
}

/** Formats `Dec 30, 2026 · 7:30 PM` in Asia/Dhaka. */
export function formatEarningIsoDhaka(iso: string): string {
	const dateKey = toDhakaDateString(iso);
	const month = formatCalendarDate(dateKey, { month: "short" });
	const day = Number(dateKey.slice(8, 10));
	const year = dateKey.slice(0, 4);
	return `${month} ${day}, ${year} · ${formatDhakaTimeShort(iso)}`;
}

/** Formats `YYYY-MM` as `December 2026`. */
export function formatMonthKeyLabel(monthKey: string): string {
	const dateKey = `${monthKey}-01`;
	return formatCalendarDate(dateKey, { month: "long", year: "numeric" });
}

/** Extracts 1–2 uppercase initials from a full name. */
export function getInitialsFromName(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "?";
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

/** Removes the Next Interview hero item from the Upcoming list to avoid duplicate bookings. */
export function excludeNextInterviewFromUpcoming(
	upcomingItems: readonly MentorInterviewListItem[],
	nextInterview: MentorNextInterview | null | undefined,
): MentorInterviewListItem[] {
	if (!nextInterview) return [...upcomingItems];
	return upcomingItems.filter(
		(item) => item.interviewId !== nextInterview.interviewId,
	);
}

/** Parses a backend decimal BDT string (e.g. `"12000.00"`) into formatted `৳12,000` or `৳12,000.50`. */
export function formatBdtAmountString(bdtString: string | number): string {
	const num = typeof bdtString === "number" ? bdtString : Number(bdtString);
	if (!Number.isFinite(num)) return "৳0";
	const hasDecimals = Math.abs(num - Math.round(num)) > 0.001;
	return `৳${new Intl.NumberFormat("en-US", {
		minimumFractionDigits: hasDecimals ? 2 : 0,
		maximumFractionDigits: hasDecimals ? 2 : 0,
	}).format(num)}`;
}

/** Computes a crisp live countdown string from an ISO start time and current epoch ms. */
export function formatCountdownToInterview(
	scheduledStartIso: string,
	status: string,
	nowMs: number,
): string {
	if (status === "in_progress") return "In progress";
	const startMs = new Date(scheduledStartIso).getTime();
	if (Number.isNaN(startMs)) return "Scheduled";
	const diffSec = Math.round((startMs - nowMs) / 1000);
	if (diffSec <= 0) return "Starting now";
	if (diffSec < 60) return `Starts in ${diffSec}s`;
	const mins = Math.ceil(diffSec / 60);
	if (mins < 60) return `Starts in ${mins} min`;
	const hours = Math.floor(mins / 60);
	const remMins = mins % 60;
	if (hours < 24) {
		return remMins > 0
			? `Starts in ${hours}h ${remMins}m`
			: `Starts in ${hours}h`;
	}
	const days = Math.floor(hours / 24);
	return `Starts in ${days}d`;
}

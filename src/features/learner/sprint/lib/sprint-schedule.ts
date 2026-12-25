import type {
	PreparationPace,
	SprintPreparationGoal,
} from "@/api/contracts/learner/enrollment";
import type {
	PauseQuotaSummary,
	PauseReasonType,
	PlannedTaskItem,
	SprintConfirmedAppointmentSummary,
	SprintDayView,
	SprintPreferencesDto,
	SprintWeekResponse,
} from "@/api/contracts/learner/sprint";
import {
	addCalendarDays,
	diffCalendarDays,
	enumerateCalendarDates,
	formatCalendarDate,
	getIsoDayOfWeek,
	isValidCalendarDate,
	parseCalendarDateToUtcMs,
} from "@/lib/dhaka-date";

export const DAILY_MINUTE_PRESETS = [15, 30, 45, 60, 90] as const;
export const MIN_DAILY_MINUTES = 10;
export const MAX_DAILY_MINUTES = 240;

export const ISO_WEEKDAY_ITEMS = [
	{ value: 1, short: "Mon", full: "Monday" },
	{ value: 2, short: "Tue", full: "Tuesday" },
	{ value: 3, short: "Wed", full: "Wednesday" },
	{ value: 4, short: "Thu", full: "Thursday" },
	{ value: 5, short: "Fri", full: "Friday" },
	{ value: 6, short: "Sat", full: "Saturday" },
	{ value: 7, short: "Sun", full: "Sunday" },
] as const;

export const SPRINT_PACE_OPTIONS: Array<{
	value: PreparationPace;
	label: string;
	description: string;
}> = [
	{
		value: "relaxed",
		label: "Light",
		description: "Short tasks with more guidance.",
	},
	{
		value: "standard",
		label: "Standard",
		description: "A mix of guided and independent practice.",
	},
	{
		value: "intensive",
		label: "Intensive",
		description: "More independent challenges.",
	},
];

export type PrimarySprintGoal =
	| "balanced"
	| "weak_areas"
	| "interview_performance"
	| "problem_solving";

export const SPRINT_GOAL_OPTIONS: Array<{
	value: PrimarySprintGoal;
	label: string;
	description: string;
	shortFocus: string;
}> = [
	{
		value: "balanced",
		label: "Balanced preparation",
		description: "Build skills and practise interviews.",
		shortFocus: "Balanced preparation",
	},
	{
		value: "weak_areas",
		label: "Improve weak areas",
		description: "Focus on gaps from your Skill Test.",
		shortFocus: "Improve weak areas",
	},
	{
		value: "interview_performance",
		label: "Interview preparation",
		description: "Practise explaining your answers.",
		shortFocus: "Interview preparation",
	},
	{
		value: "problem_solving",
		label: "Practical problem solving",
		description: "Work through hands-on challenges.",
		shortFocus: "Practical problem solving",
	},
];

export function normalizeSetupPreparationGoal(
	goal: SprintPreparationGoal | null | undefined,
): PrimarySprintGoal {
	switch (goal) {
		case "weak_areas":
		case "fundamentals":
			return "weak_areas";
		case "interview_performance":
		case "upcoming_interview":
			return "interview_performance";
		case "problem_solving":
			return "problem_solving";
		default:
			return "balanced";
	}
}

export function getPreparationGoalLabel(
	goal: SprintPreparationGoal | null | undefined,
): string {
	const normalized = normalizeSetupPreparationGoal(goal);
	return (
		SPRINT_GOAL_OPTIONS.find((option) => option.value === normalized)?.label ??
		"Balanced preparation"
	);
}

export interface SprintScheduleDraft {
	preferredStudyDays: number[];
	/** Preset value or custom whole-minute number. */
	dailyMinutes: number;
	isCustomDailyMinutes: boolean;
	customDailyMinutesText: string;
	/** Per-weekday minute override strings keyed by ISO weekday (1..7). */
	dayOverrideInputs: Partial<Record<number, string>>;
	preferredPace: PreparationPace;
	preparationGoal: SprintPreparationGoal;
	upcomingInterviewDate: string;
}

export interface SprintDraftValidation {
	valid: boolean;
	errors: {
		days?: string;
		dailyMinutes?: string;
		overrides: Partial<Record<number, string>>;
		interviewDate?: string;
	};
	resolvedDailyMinutes: number;
	resolvedOverrides: Partial<Record<number, number>>;
}

export function createScheduleDraftFromPreferences(
	prefs: SprintPreferencesDto,
): SprintScheduleDraft {
	const sourceDays =
		prefs.preferredStudyDays.length > 0
			? prefs.preferredStudyDays
			: [1, 2, 3, 4, 5];
	const sourceMinutes = prefs.dailyMinutes;
	const isPreset = (DAILY_MINUTE_PRESETS as readonly number[]).includes(
		sourceMinutes,
	);
	const dayOverrideInputs: Partial<Record<number, string>> = {};
	for (const day of sourceDays) {
		const ov = prefs.dailyMinuteOverrides[day];
		if (typeof ov === "number") {
			dayOverrideInputs[day] = String(ov);
		}
	}

	return {
		preferredStudyDays: [...sourceDays].sort((a, b) => a - b),
		dailyMinutes: sourceMinutes,
		isCustomDailyMinutes: !isPreset,
		customDailyMinutesText: isPreset ? "" : String(sourceMinutes),
		dayOverrideInputs,
		preferredPace: prefs.preferredPace,
		preparationGoal: normalizeSetupPreparationGoal(prefs.preparationGoal),
		upcomingInterviewDate: prefs.upcomingInterviewDate ?? "",
	};
}

export function createScheduleDraftFromSprint(
	sprint: SprintWeekResponse,
	preferPendingNextWeek = false,
): SprintScheduleDraft {
	const pending = preferPendingNextWeek ? sprint.pendingNextWeekSchedule : null;
	const sourceDays =
		pending?.preferredStudyDays ??
		sprint.schedulePreferences.preferredStudyDays;
	const sourceMinutes =
		pending?.dailyMinutes ?? sprint.schedulePreferences.dailyMinutes;
	const sourceOverrides =
		pending?.dailyMinuteOverrides ??
		sprint.schedulePreferences.dailyMinuteOverrides;
	const sourcePace =
		pending?.preferredPace ?? sprint.schedulePreferences.preferredPace;
	const sourceGoal =
		pending?.preparationGoal ?? sprint.schedulePreferences.preparationGoal;
	const sourceInterviewDate =
		pending?.upcomingInterviewDate ??
		sprint.schedulePreferences.upcomingInterviewDate ??
		"";

	const isPreset = (DAILY_MINUTE_PRESETS as readonly number[]).includes(
		sourceMinutes,
	);
	const dayOverrideInputs: Partial<Record<number, string>> = {};
	for (const day of sourceDays) {
		const ov = sourceOverrides[day];
		if (typeof ov === "number") {
			dayOverrideInputs[day] = String(ov);
		}
	}

	return {
		preferredStudyDays: [...sourceDays].sort((a, b) => a - b),
		dailyMinutes: sourceMinutes,
		isCustomDailyMinutes: !isPreset,
		customDailyMinutesText: isPreset ? "" : String(sourceMinutes),
		dayOverrideInputs,
		preferredPace: sourcePace,
		preparationGoal: normalizeSetupPreparationGoal(sourceGoal),
		upcomingInterviewDate: sourceInterviewDate,
	};
}

function parseWholeMinutes(raw: string): number | null {
	const trimmed = raw.trim();
	if (!/^\d+$/.test(trimmed)) return null;
	const parsed = Number.parseInt(trimmed, 10);
	return Number.isSafeInteger(parsed) ? parsed : null;
}

export function validateScheduleDraft(
	draft: SprintScheduleDraft,
	todayDate: string,
): SprintDraftValidation {
	const errors: SprintDraftValidation["errors"] = { overrides: {} };

	if (draft.preferredStudyDays.length === 0) {
		errors.days = "Select at least one preparation day.";
	}

	let resolvedDailyMinutes = draft.dailyMinutes;
	if (draft.isCustomDailyMinutes) {
		const parsed = parseWholeMinutes(draft.customDailyMinutesText);
		if (parsed === null) {
			errors.dailyMinutes = "Enter whole minutes (for example, 50).";
		} else if (parsed < MIN_DAILY_MINUTES || parsed > MAX_DAILY_MINUTES) {
			errors.dailyMinutes = `Enter between ${MIN_DAILY_MINUTES} and ${MAX_DAILY_MINUTES} minutes per day.`;
		} else {
			resolvedDailyMinutes = parsed;
		}
	} else if (
		!Number.isInteger(draft.dailyMinutes) ||
		draft.dailyMinutes < MIN_DAILY_MINUTES ||
		draft.dailyMinutes > MAX_DAILY_MINUTES
	) {
		errors.dailyMinutes = `Choose between ${MIN_DAILY_MINUTES} and ${MAX_DAILY_MINUTES} minutes per day.`;
	}

	const resolvedOverrides: Partial<Record<number, number>> = {};
	for (const day of draft.preferredStudyDays) {
		const raw = draft.dayOverrideInputs[day];
		if (raw === undefined || raw.trim() === "") continue;
		const parsed = parseWholeMinutes(raw);
		if (parsed === null) {
			errors.overrides[day] = "Enter whole minutes.";
		} else if (parsed < MIN_DAILY_MINUTES || parsed > MAX_DAILY_MINUTES) {
			errors.overrides[day] =
				`Use ${MIN_DAILY_MINUTES}–${MAX_DAILY_MINUTES} min.`;
		} else if (parsed !== resolvedDailyMinutes) {
			resolvedOverrides[day] = parsed;
		}
	}

	if (
		draft.preparationGoal === "upcoming_interview" &&
		draft.upcomingInterviewDate.trim() !== ""
	) {
		const candidate = draft.upcomingInterviewDate.trim();
		if (!isValidCalendarDate(candidate)) {
			errors.interviewDate = "Select a valid calendar date.";
		} else if (candidate < todayDate) {
			errors.interviewDate = "Interview date cannot be in the past.";
		}
	}

	const valid =
		!errors.days &&
		!errors.dailyMinutes &&
		!errors.interviewDate &&
		Object.keys(errors.overrides).length === 0;

	return {
		valid,
		errors,
		resolvedDailyMinutes,
		resolvedOverrides,
	};
}

export function formatDurationCompact(totalMinutes: number): string {
	const safe = Math.max(0, Math.round(totalMinutes));
	const hours = Math.floor(safe / 60);
	const mins = safe % 60;
	if (hours === 0) return `${mins}m`;
	if (mins === 0) return `${hours}h`;
	return `${hours}h ${mins}m`;
}

export interface WeeklyBarDayItem {
	day: number;
	short: string;
	full: string;
	minutes: number;
	isRest: boolean;
	durationLabel: string;
}

export interface WeeklyCommitmentSummary {
	totalMinutes: number;
	activeDaysCount: number;
	restDaysCount: number;
	restDayShorts: string[];
	isCustomized: boolean;
	formattedTotal: string;
	breakdownLabel: string;
	studyRestSummaryLabel: string;
	perDayBreakdown: Array<{ day: number; short: string; minutes: number }>;
	weeklyBarDays: WeeklyBarDayItem[];
	maxDayMinutes: number;
	paceLabel: string;
	focusLabel: string;
}

/**
 * Dynamically calculates total weekly commitment across selected preparation days only.
 * Never sums overrides belonging to unselected rest days.
 */
export function computeWeeklyCommitment(
	draft: SprintScheduleDraft,
	validation?: SprintDraftValidation,
): WeeklyCommitmentSummary {
	const check = validation ?? validateScheduleDraft(draft, "1970-01-01");
	const baseMinutes = check.resolvedDailyMinutes;
	const selectedSet = new Set(draft.preferredStudyDays);

	const weeklyBarDays: WeeklyBarDayItem[] = ISO_WEEKDAY_ITEMS.map((item) => {
		const isSelected = selectedSet.has(item.value);
		const minutes = isSelected
			? (check.resolvedOverrides[item.value] ?? baseMinutes)
			: 0;
		return {
			day: item.value,
			short: item.short,
			full: item.full,
			minutes,
			isRest: !isSelected,
			durationLabel: isSelected ? `${minutes}m` : "Rest",
		};
	});

	const perDayBreakdown = weeklyBarDays
		.filter((item) => !item.isRest)
		.map((item) => ({
			day: item.day,
			short: item.short,
			minutes: item.minutes,
		}));

	const totalMinutes = perDayBreakdown.reduce(
		(sum, item) => sum + item.minutes,
		0,
	);
	const maxDayMinutes = perDayBreakdown.reduce(
		(max, item) => Math.max(max, item.minutes),
		0,
	);
	const uniqueDurations = new Set(perDayBreakdown.map((item) => item.minutes));
	const isCustomized = perDayBreakdown.length > 0 && uniqueDurations.size > 1;

	const restDayShorts = weeklyBarDays
		.filter((item) => item.isRest)
		.map((item) => item.short);

	const activeDaysCount = perDayBreakdown.length;
	const restDaysCount = restDayShorts.length;
	const dayWord = activeDaysCount === 1 ? "day" : "days";
	const studyDayWord = activeDaysCount === 1 ? "study day" : "study days";
	const restDayWord = restDaysCount === 1 ? "rest day" : "rest days";
	const uniformMinutes = perDayBreakdown[0]?.minutes ?? baseMinutes;
	const breakdownLabel =
		activeDaysCount === 0
			? "No preparation days selected"
			: isCustomized
				? `${activeDaysCount} ${dayWord} · customized schedule`
				: `${activeDaysCount} ${dayWord} × ${uniformMinutes} min`;
	const studyRestSummaryLabel = `${activeDaysCount} ${studyDayWord} · ${restDaysCount} ${restDayWord}`;

	const paceLabel =
		SPRINT_PACE_OPTIONS.find((p) => p.value === draft.preferredPace)?.label ??
		"Standard";
	const focusLabel = getPreparationGoalLabel(draft.preparationGoal);

	return {
		totalMinutes,
		activeDaysCount,
		restDaysCount,
		restDayShorts,
		isCustomized,
		formattedTotal: formatDurationCompact(totalMinutes),
		breakdownLabel,
		studyRestSummaryLabel,
		perDayBreakdown,
		weeklyBarDays,
		maxDayMinutes,
		paceLabel,
		focusLabel,
	};
}

/** Formats Monday–Sunday range cleanly as `21–27 Dec 2026` or `28 Dec 2026 – 3 Jan 2027`. */
export function formatSprintWeekRange(
	weekStartDate: string,
	weekEndDate: string,
): string {
	if (
		!isValidCalendarDate(weekStartDate) ||
		!isValidCalendarDate(weekEndDate)
	) {
		return `${weekStartDate} – ${weekEndDate}`;
	}
	const startDate = new Date(parseCalendarDateToUtcMs(weekStartDate));
	const endDate = new Date(parseCalendarDateToUtcMs(weekEndDate));

	const sameYear = startDate.getUTCFullYear() === endDate.getUTCFullYear();
	const sameMonth =
		sameYear && startDate.getUTCMonth() === endDate.getUTCMonth();

	const endMonthYear = new Intl.DateTimeFormat("en-GB", {
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	}).format(endDate);

	if (sameMonth) {
		return `${startDate.getUTCDate()}–${endDate.getUTCDate()} ${endMonthYear}`;
	}

	const startPart = new Intl.DateTimeFormat("en-GB", {
		day: "numeric",
		month: "short",
		...(sameYear ? {} : { year: "numeric" }),
		timeZone: "UTC",
	}).format(startDate);
	const endPart = new Intl.DateTimeFormat("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	}).format(endDate);
	return `${startPart} – ${endPart}`;
}

/** Formats calendar date as `Wed, 23 Dec`. */
export function formatDayHeadingDate(dateStr: string): string {
	if (!isValidCalendarDate(dateStr)) return dateStr;
	return new Intl.DateTimeFormat("en-GB", {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: "UTC",
	}).format(new Date(parseCalendarDateToUtcMs(dateStr)));
}

/** Formats calendar date as `28 Dec 2026`. */
export function formatPauseDisplayDate(dateStr: string): string {
	if (!isValidCalendarDate(dateStr)) return dateStr;
	return new Intl.DateTimeFormat("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	}).format(new Date(parseCalendarDateToUtcMs(dateStr)));
}

export interface PausePreviewResult {
	valid: boolean;
	error: string | null;
	calendarDays: number;
	preparationDays: number;
	resumeDate: string | null;
	requiresApproval: boolean;
	approvalReason: string | null;
	conflictingAppointments: SprintConfirmedAppointmentSummary[];
}

export function computePausePreview(params: {
	reasonType: PauseReasonType;
	startDate: string;
	endDate: string;
	todayDate: string;
	preferredStudyDays: readonly number[];
	sprintDays: readonly SprintDayView[];
	pauseQuotas: PauseQuotaSummary;
	confirmedAppointments: readonly SprintConfirmedAppointmentSummary[];
}): PausePreviewResult {
	const {
		reasonType,
		startDate,
		endDate,
		todayDate,
		preferredStudyDays,
		sprintDays,
		pauseQuotas,
		confirmedAppointments,
	} = params;

	const empty: PausePreviewResult = {
		valid: false,
		error: null,
		calendarDays: 0,
		preparationDays: 0,
		resumeDate: null,
		requiresApproval: reasonType === "extended",
		approvalReason:
			reasonType === "extended"
				? "Extended breaks require administrator review before pause protections activate."
				: null,
		conflictingAppointments: [],
	};

	if (!startDate || !endDate) {
		return { ...empty, error: "Select both a start date and an end date." };
	}
	if (!isValidCalendarDate(startDate) || !isValidCalendarDate(endDate)) {
		return { ...empty, error: "Enter valid calendar dates." };
	}
	if (startDate < todayDate) {
		return { ...empty, error: "Start date cannot be in the past." };
	}
	const span = diffCalendarDays(startDate, endDate);
	if (span < 0) {
		return { ...empty, error: "End date must be on or after the start date." };
	}

	const passExpiryDate = pauseQuotas.passWindow.passExpiryDate;
	if (passExpiryDate && endDate > passExpiryDate) {
		return {
			...empty,
			error: `Pause dates cannot extend beyond your pass expiry date (${formatPauseDisplayDate(passExpiryDate)}).`,
		};
	}

	const dates = enumerateCalendarDates(startDate, endDate);
	const calendarDays = dates.length;
	const resumeDate = addCalendarDays(endDate, 1);

	if (calendarDays > 61) {
		return {
			...empty,
			error: "A single pause request cannot exceed 61 calendar days.",
		};
	}

	// Overlap check with existing active, scheduled, or pending pauses
	const occupiedPauseDates = new Set(
		pauseQuotas.upcomingAndActivePauses
			.filter((p) => p.dayType !== "rest" || p.pauseStatus === "self_declared")
			.map((p) => p.calendarDate),
	);
	const overlappingDate = dates.find((d) => occupiedPauseDates.has(d));
	if (overlappingDate) {
		return {
			...empty,
			calendarDays,
			resumeDate,
			error: `Selected range overlaps an existing pause on ${formatCalendarDate(overlappingDate)}.`,
		};
	}

	const studySet = new Set(preferredStudyDays);
	const sprintDayMap = new Map(sprintDays.map((d) => [d.calendarDate, d]));
	let preparationDays = 0;
	for (const d of dates) {
		const existing = sprintDayMap.get(d);
		if (existing?.persisted) {
			if (existing.dayType === "planned") preparationDays += 1;
		} else if (studySet.has(getIsoDayOfWeek(d))) {
			preparationDays += 1;
		}
	}

	const dateSet = new Set(dates);
	const conflictingAppointments = confirmedAppointments.filter((appt) =>
		dateSet.has(appt.calendarDate),
	);

	// Check configured policy limits to decide Confirm Pause vs Request Approval
	const maxConsecutive =
		pauseQuotas.config.limits.requireAdminApprovalAboveDays;
	let requiresApproval = false;
	let approvalReason: string | null = null;

	if (reasonType === "extended") {
		requiresApproval = true;
		approvalReason =
			"Extended or exceptional breaks require administrator approval before taking effect.";
	} else if (calendarDays > maxConsecutive) {
		requiresApproval = true;
		approvalReason = `Breaks longer than ${maxConsecutive} consecutive days require administrator approval.`;
	} else if (
		reasonType === "examination" &&
		calendarDays > pauseQuotas.currentPass.selfDeclaredExamPauseDaysRemaining
	) {
		requiresApproval = true;
		approvalReason = `Exceeds your remaining self-declared examination allowance (${pauseQuotas.currentPass.selfDeclaredExamPauseDaysRemaining} days left).`;
	} else if (
		reasonType === "holiday" &&
		calendarDays > pauseQuotas.currentPass.selfDeclaredHolidayPauseDaysRemaining
	) {
		requiresApproval = true;
		approvalReason = `Exceeds your remaining self-declared holiday allowance (${pauseQuotas.currentPass.selfDeclaredHolidayPauseDaysRemaining} days left).`;
	}

	return {
		valid: true,
		error: null,
		calendarDays,
		preparationDays,
		resumeDate,
		requiresApproval,
		approvalReason,
		conflictingAppointments,
	};
}

/** Highlights one most useful unfinished activity for the selected day (prefers Resume / in_progress). */
export function resolveRecommendedActivityId(
	tasks: readonly PlannedTaskItem[],
): string | null {
	const inProgress = tasks.find(
		(t) => !t.completed && t.status === "in_progress",
	);
	if (inProgress) return inProgress.id;
	const nextPending = tasks.find((t) => !t.completed);
	return nextPending?.id ?? null;
}

import type { CareerTrack } from "@/api/contracts/career-track";
import type {
	MissionAttempt,
	ReviewQueueItem,
} from "@/api/contracts/learner/career-quest";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type {
	Enrollment,
	IntakeProfile,
	PreparationPace,
	SprintPreparationGoal,
	StudySchedule,
	WeeklyHours,
} from "@/api/contracts/learner/enrollment";
import type {
	ExtendedPauseRequestView,
	PauseCalendarItem,
	PauseLifecycleState,
	PauseQuotaSummary,
	PauseReasonType,
	PauseRecordView,
	PlannedTaskItem,
	PlannedTaskType,
	PreparationScoringSummary,
	ScheduleConflictNotice,
	SprintConfirmedAppointmentSummary,
	SprintDayType,
	SprintDayView,
	SprintDayVisualState,
	SprintInterviewFeedbackSignal,
	SprintPersonalizationSummary,
	SprintWeekSummaryMetrics,
	SprintWhyExplanation,
	StoredPauseRecord,
	StoredSprintDay,
	StreakComputationResult,
} from "@/api/contracts/learner/sprint";
import {
	addCalendarDays,
	computeSprintWeekNumber,
	type DhakaWeekBounds,
	diffCalendarDays,
	enumerateCalendarDates,
	getDayNameFromIsoWeekday,
	getDhakaWeekBoundsForDate,
	getIsoDayOfWeek,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { hasActivePaidPass, isPassExpired } from "@/lib/learner-stage";
import {
	pauseLimitsConfig,
	scoringConfig,
	sprintPolicyConfig,
} from "@/mocks/config/policy-defaults";
import {
	getDailyQuestForBatchAndDate,
	getTrackMissions,
} from "@/mocks/data/career-quest";

const DEFAULT_STUDY_WEEKDAYS: Readonly<Record<number, readonly number[]>> = {
	1: [1],
	2: [1, 4],
	3: [1, 3, 5],
	4: [1, 2, 4, 6],
	5: [1, 2, 3, 4, 6],
	6: [1, 2, 3, 4, 5, 6],
	7: [1, 2, 3, 4, 5, 6, 7],
};

function roundTo2(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Matches backend `isSprintDayExcludedFromPlanned`:
 * - Regular rest days are excluded from planned days for Consistency.
 * - Self-declared or approved exam/holiday pauses are excluded.
 * - Extended pauses are excluded ONLY when approved (never when pending or rejected).
 */
export function isSprintDayExcludedFromPlanned(
	day: Pick<StoredSprintDay, "dayType" | "pauseStatus">,
): boolean {
	if (day.dayType === "rest") return true;
	if (day.dayType === "exam_pause" || day.dayType === "holiday_pause") {
		return (
			day.pauseStatus === "self_declared" || day.pauseStatus === "approved"
		);
	}
	if (day.dayType === "extended_pause") {
		return day.pauseStatus === "approved";
	}
	return false;
}

/**
 * Matches backend `isFreshnessPauseDay`:
 * - Self-declared/approved exam & holiday pauses suspend Skill Freshness decay.
 * - Extended pauses suspend freshness decay ONLY when approved.
 * - Regular weekly rest days do NOT suspend Skill Freshness decay.
 */
export function isFreshnessPauseDay(
	day: Pick<StoredSprintDay, "dayType" | "pauseStatus">,
): boolean {
	if (day.dayType === "exam_pause" || day.dayType === "holiday_pause") {
		return (
			day.pauseStatus === "self_declared" || day.pauseStatus === "approved"
		);
	}
	if (day.dayType === "extended_pause") {
		return day.pauseStatus === "approved";
	}
	return false;
}

export function isSprintDayActive(
	day: Pick<StoredSprintDay, "isActiveDay" | "focusedMinutes" | "plannedTasks">,
	activeDayMinMinutes: number = scoringConfig.activeDayMinMinutes,
): boolean {
	if (day.isActiveDay) return true;
	if (day.focusedMinutes >= activeDayMinMinutes) return true;
	const completedTasks = day.plannedTasks.filter((task) => task.completed);
	const hasDailyQuest = completedTasks.some(
		(task) => task.taskType === "daily_quest",
	);
	const hasAdditionalTask = completedTasks.some(
		(task) => task.taskType !== "daily_quest",
	);
	return hasDailyQuest && hasAdditionalTask;
}

export function isSprintDayLockedForRegeneration(
	day: StoredSprintDay,
): boolean {
	if (day.isActiveDay || day.focusedMinutes > 0) return true;
	if (day.plannedTasks.some((task) => task.completed)) return true;
	if (
		day.pauseStatus === "self_declared" ||
		day.pauseStatus === "pending_approval" ||
		day.pauseStatus === "approved"
	) {
		return true;
	}
	return false;
}

export function deriveWeeklyHoursFromPace(pace: PreparationPace): WeeklyHours {
	if (pace === "relaxed") return "under_5";
	if (pace === "intensive") return "15_plus";
	return "10_15";
}

export function deriveWeeklyHoursFromMinutes(
	totalWeeklyMinutes: number,
): WeeklyHours {
	if (totalWeeklyMinutes < 300) return "under_5";
	if (totalWeeklyMinutes <= 600) return "5_10";
	if (totalWeeklyMinutes <= 900) return "10_15";
	return "15_plus";
}

export function resolvePreferredPace(
	intake: IntakeProfile | null,
): PreparationPace {
	if (intake?.preferredPace) return intake.preferredPace;
	if (intake?.weeklyHours === "under_5") return "relaxed";
	if (intake?.weeklyHours === "15_plus") return "intensive";
	return sprintPolicyConfig.defaultPace;
}

export function resolvePreferredStudyDays(
	intake: IntakeProfile | null,
	override?: readonly number[],
): number[] {
	if (override && override.length > 0) {
		return Array.from(new Set(override))
			.filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
			.sort((a, b) => a - b);
	}
	if (intake?.preferredStudyDays && intake.preferredStudyDays.length > 0) {
		return Array.from(new Set(intake.preferredStudyDays))
			.filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
			.sort((a, b) => a - b);
	}
	if (intake?.weeklyStudyDays) {
		const clamped = Math.min(
			7,
			Math.max(1, Math.round(intake.weeklyStudyDays)),
		);
		return [...(DEFAULT_STUDY_WEEKDAYS[clamped] ?? [1, 2, 3, 4, 6])];
	}
	if (intake?.preferredSchedule === "weekends") {
		return [5, 6, 7];
	}
	if (intake?.weeklyHours === "under_5") return [1, 3, 5];
	if (intake?.weeklyHours === "5_10") return [1, 2, 4, 6];
	if (intake?.weeklyHours === "15_plus") return [1, 2, 3, 4, 5, 6];
	return [...sprintPolicyConfig.defaultStudyDays];
}

export function resolveDailyMinutes(
	intake: IntakeProfile | null,
	override?: number,
): number {
	const candidate = override ?? intake?.dailyMinutes;
	if (
		typeof candidate === "number" &&
		Number.isFinite(candidate) &&
		candidate >= sprintPolicyConfig.minDailyMinutes &&
		candidate <= sprintPolicyConfig.maxDailyMinutes
	) {
		return Math.round(candidate);
	}
	if (intake?.weeklyHours === "under_5") return 30;
	if (intake?.weeklyHours === "5_10") return 45;
	if (intake?.weeklyHours === "10_15") return 45;
	if (intake?.weeklyHours === "15_plus") return 60;
	return sprintPolicyConfig.defaultDailyMinutes;
}

/**
 * Keeps only valid whole-minute overrides belonging to currently selected weekdays.
 * Never sums or preserves inactive day overrides.
 */
export function sanitizeDailyMinuteOverrides(
	selectedDays: readonly number[],
	overrides?: Partial<Record<number, number>> | null,
): Partial<Record<number, number>> {
	if (!overrides) return {};
	const selectedSet = new Set(selectedDays);
	const clean: Partial<Record<number, number>> = {};
	for (const [key, rawValue] of Object.entries(overrides)) {
		const dayNum = Number(key);
		if (!selectedSet.has(dayNum)) continue;
		if (
			typeof rawValue === "number" &&
			Number.isInteger(rawValue) &&
			rawValue >= sprintPolicyConfig.minDailyMinutes &&
			rawValue <= sprintPolicyConfig.maxDailyMinutes
		) {
			clean[dayNum] = rawValue;
		}
	}
	return clean;
}

export function getEffectiveMinutesForWeekday(
	isoWeekday: number,
	dailyMinutes: number,
	overrides?: Partial<Record<number, number>> | null,
): number {
	const custom = overrides?.[isoWeekday];
	if (
		typeof custom === "number" &&
		Number.isInteger(custom) &&
		custom >= sprintPolicyConfig.minDailyMinutes &&
		custom <= sprintPolicyConfig.maxDailyMinutes
	) {
		return custom;
	}
	return dailyMinutes;
}

export function computeTotalWeeklyMinutes(
	selectedDays: readonly number[],
	dailyMinutes: number,
	overrides?: Partial<Record<number, number>> | null,
): number {
	const cleanOverrides = sanitizeDailyMinuteOverrides(selectedDays, overrides);
	let total = 0;
	for (const day of selectedDays) {
		total += getEffectiveMinutesForWeekday(day, dailyMinutes, cleanOverrides);
	}
	return total;
}

export function resolvePreparationGoal(
	intake: IntakeProfile | null,
	override?: SprintPreparationGoal,
): SprintPreparationGoal {
	if (override) return override;
	if (intake?.preparationGoal) return intake.preparationGoal;
	const goalText = intake?.goals?.toLowerCase() ?? "";
	if (goalText.includes("upcoming interview")) return "upcoming_interview";
	if (goalText.includes("interview")) return "interview_performance";
	if (goalText.includes("problem")) return "problem_solving";
	if (goalText.includes("fundamental")) return "fundamentals";
	return sprintPolicyConfig.defaultGoal;
}

export function getGoalLabel(goal: SprintPreparationGoal): string {
	switch (goal) {
		case "balanced":
			return "Balanced preparation";
		case "fundamentals":
			return "Strengthen technical fundamentals";
		case "problem_solving":
			return "Improve problem-solving";
		case "interview_performance":
			return "Improve interview performance";
		case "upcoming_interview":
			return "Prepare for an upcoming interview";
	}
}

export function deriveDaySummary(day: {
	dayType: SprintDayType;
	pauseStatus: StoredSprintDay["pauseStatus"];
	plannedTasks: readonly PlannedTaskItem[];
	daySummary?: string;
}): string {
	if (day.dayType === "rest") return "Rest day";
	if (day.dayType === "exam_pause") return "Paused (Exam)";
	if (day.dayType === "holiday_pause") return "Paused (Holiday)";
	if (day.dayType === "extended_pause") {
		if (day.pauseStatus === "pending_approval") return "Pause pending";
		if (day.pauseStatus === "approved") return "Paused (Extended)";
	}
	if (day.daySummary?.trim()) return day.daySummary.trim();

	const tasks = day.plannedTasks;
	if (tasks.length === 0) return "Rest day";

	const checkpoint = tasks.find((t) => t.taskType === "chapter_checkpoint");
	if (checkpoint) return "Chapter checkpoint";

	const proInterview = tasks.find((t) => t.taskType === "mentor_interview");
	if (proInterview) return "Professional mock interview";

	const peerInterview = tasks.find(
		(t) => t.taskType === "peer_interview" || t.taskType === "peer_interviewer",
	);
	if (peerInterview) {
		return peerInterview.taskType === "peer_interviewer"
			? "Peer interviewer session"
			: "Peer mock interview";
	}

	const primary = tasks.find((t) => t.taskType !== "daily_quest") ?? tasks[0];
	if (!primary) return "Preparation";
	return primary.skillName || primary.title;
}

export function resolveDayVisualState(
	day: Pick<
		StoredSprintDay,
		"calendarDate" | "dayType" | "pauseStatus" | "plannedTasks"
	>,
	todayDhaka: string,
): SprintDayVisualState {
	if (day.dayType === "rest") return "rest";
	if (
		day.dayType === "exam_pause" ||
		day.dayType === "holiday_pause" ||
		(day.dayType === "extended_pause" && day.pauseStatus === "approved")
	) {
		return "paused";
	}
	if (
		day.dayType === "extended_pause" &&
		day.pauseStatus === "pending_approval"
	) {
		return "pending_pause";
	}

	const total = day.plannedTasks.length;
	const completed = day.plannedTasks.filter((t) => t.completed).length;

	if (total === 0) return "rest";
	if (completed === total) return "completed";
	if (day.calendarDate === todayDhaka) {
		return completed > 0 ? "partial" : "today";
	}
	if (completed > 0) return "partial";
	if (day.calendarDate < todayDhaka) return "missed";
	return "upcoming";
}

function normalizeTaskForView(
	task: PlannedTaskItem,
	calendarDate: string,
	todayDhaka: string,
	inProgressMissionIds?: ReadonlySet<string>,
): PlannedTaskItem {
	const hasDraft =
		!task.completed &&
		Boolean(task.referenceId && inProgressMissionIds?.has(task.referenceId));

	let status = task.status;
	if (task.completed) {
		status = "completed";
	} else if (hasDraft) {
		status = "in_progress";
	} else if (!status) {
		if (task.appointment?.confirmed) {
			status = "booked";
		} else if (
			task.taskType === "peer_interview" ||
			task.taskType === "peer_interviewer"
		) {
			status = "unmatched";
		} else if (
			task.taskType === "chapter_checkpoint" &&
			calendarDate > todayDhaka
		) {
			status = "conditional";
		} else if (calendarDate < todayDhaka) {
			status = "missed";
		} else if (calendarDate === todayDhaka) {
			status = "ready";
		} else {
			status = "planned";
		}
	}

	let actionHint = task.actionHint;
	if (!actionHint) {
		if (status === "completed") {
			actionHint = "view_results";
		} else if (status === "in_progress") {
			actionHint = "resume";
		} else if (task.taskType === "targeted_review") {
			actionHint = "review";
		} else if (task.taskType === "chapter_checkpoint") {
			actionHint = "take_checkpoint";
		} else if (
			task.taskType === "peer_interview" ||
			task.taskType === "peer_interviewer"
		) {
			actionHint = task.appointment?.confirmed
				? "join_interview"
				: "find_partner";
		} else if (task.taskType === "mentor_interview") {
			actionHint = task.appointment?.confirmed ? "join_interview" : "book_slot";
		} else {
			actionHint = "start";
		}
	}

	return {
		...task,
		status,
		actionHint,
	};
}

export function formatSprintDayView(
	day: StoredSprintDay,
	todayDhaka: string = toDhakaDateString(new Date()),
	inProgressMissionIds?: ReadonlySet<string>,
): SprintDayView {
	const isoDow = getIsoDayOfWeek(day.calendarDate);
	const normalizedTasks = day.plannedTasks.map((task) =>
		normalizeTaskForView(
			task,
			day.calendarDate,
			todayDhaka,
			inProgressMissionIds,
		),
	);
	const completedTasksCount = normalizedTasks.filter((t) => t.completed).length;
	const plannedMinutes = normalizedTasks.reduce(
		(sum, task) => sum + task.estimatedMinutes,
		0,
	);
	const hasConfirmedAppointment = normalizedTasks.some((t) =>
		Boolean(t.appointment?.confirmed),
	);

	return {
		id: day.id,
		calendarDate: day.calendarDate,
		dayOfWeek: isoDow,
		dayName: getDayNameFromIsoWeekday(isoDow),
		sprintWeekNumber: day.sprintWeekNumber,
		dayType: day.dayType,
		pauseStatus: day.pauseStatus,
		pauseReviewRequestId: day.pauseReviewRequestId,
		excludedFromConsistency: isSprintDayExcludedFromPlanned(day),
		suspendsFreshnessDecay: isFreshnessPauseDay(day),
		plannedTasks: normalizedTasks,
		completedTasksCount,
		totalTasksCount: normalizedTasks.length,
		plannedMinutes,
		plannedBudgetMinutes: day.plannedBudgetMinutes ?? plannedMinutes,
		focusedMinutes: day.focusedMinutes,
		isActiveDay: isSprintDayActive(day),
		persisted: true,
		daySummary: deriveDaySummary({ ...day, plannedTasks: normalizedTasks }),
		dayVisualState: resolveDayVisualState(
			{ ...day, plannedTasks: normalizedTasks },
			todayDhaka,
		),
		hasConfirmedAppointment,
		resumedEarly: day.resumedEarly,
		note: day.note,
	};
}

export function buildUnpersistedDayPlaceholder(
	calendarDate: string,
	sprintWeekNumber: number,
): SprintDayView {
	const isoDow = getIsoDayOfWeek(calendarDate);
	return {
		id: null,
		calendarDate,
		dayOfWeek: isoDow,
		dayName: getDayNameFromIsoWeekday(isoDow),
		sprintWeekNumber,
		dayType: "rest",
		pauseStatus: "none",
		pauseReviewRequestId: null,
		excludedFromConsistency: true,
		suspendsFreshnessDecay: false,
		plannedTasks: [],
		completedTasksCount: 0,
		totalTasksCount: 0,
		plannedMinutes: 0,
		plannedBudgetMinutes: 0,
		focusedMinutes: 0,
		isActiveDay: false,
		persisted: false,
		daySummary: "Rest day",
		dayVisualState: "rest",
		hasConfirmedAppointment: false,
	};
}

export function computeSprintWeekMetrics(
	days: readonly SprintDayView[],
): SprintWeekSummaryMetrics {
	let plannedDaysCount = 0;
	let restDaysCount = 0;
	let pausedDaysCount = 0;
	let pendingPauseDaysCount = 0;
	let activeDaysCount = 0;
	let totalPlannedMinutes = 0;
	let totalFocusedMinutes = 0;
	let totalTasksCount = 0;
	let completedTasksCount = 0;

	for (const day of days) {
		if (day.persisted) {
			if (day.dayType === "planned") {
				plannedDaysCount += 1;
			} else if (day.dayType === "rest") {
				restDaysCount += 1;
			} else if (
				day.dayType === "extended_pause" &&
				day.pauseStatus === "pending_approval"
			) {
				pendingPauseDaysCount += 1;
			} else if (day.excludedFromConsistency) {
				pausedDaysCount += 1;
			} else {
				plannedDaysCount += 1;
			}
		}

		if (day.isActiveDay) activeDaysCount += 1;
		totalPlannedMinutes += day.plannedMinutes;
		totalFocusedMinutes += day.focusedMinutes;
		totalTasksCount += day.totalTasksCount;
		completedTasksCount += day.completedTasksCount;
	}

	const taskCompletionRatePercent =
		totalTasksCount > 0
			? roundTo2((completedTasksCount / totalTasksCount) * 100)
			: 0;

	return {
		totalDays: days.length,
		plannedDaysCount,
		restDaysCount,
		pausedDaysCount,
		pendingPauseDaysCount,
		activeDaysCount,
		totalPlannedMinutes,
		totalFocusedMinutes,
		totalTasksCount,
		completedTasksCount,
		taskCompletionRatePercent,
	};
}

/**
 * Pure Streak calculation aligned with backend `computeEnrollmentStreak`.
 * Active days increment the streak; rest days and approved/self-declared pauses
 * preserve the streak without resetting it; missed planned days reset it.
 */
export function computeEnrollmentStreak(params: {
	enrollment: Enrollment;
	sprintDaysList: readonly StoredSprintDay[];
	activeDayMinMinutes?: number;
	asOfDate?: Date;
}): StreakComputationResult {
	const {
		enrollment,
		sprintDaysList,
		activeDayMinMinutes = scoringConfig.activeDayMinMinutes,
		asOfDate = new Date(),
	} = params;

	const rawAsOfDateStr = toDhakaDateString(asOfDate);
	const expired = isPassExpired(enrollment, asOfDate);

	let effectiveAsOfDate = rawAsOfDateStr;
	if (expired && enrollment.passExpiresAt) {
		const expiryStr = toDhakaDateString(enrollment.passExpiresAt);
		if (expiryStr < effectiveAsOfDate) {
			effectiveAsOfDate = expiryStr;
		}
	}

	const activeDates = new Set<string>();
	const protectedDates = new Set<string>();

	for (const day of sprintDaysList) {
		if (day.calendarDate > effectiveAsOfDate) continue;
		if (isSprintDayActive(day, activeDayMinMinutes)) {
			activeDates.add(day.calendarDate);
		}
		if (isSprintDayExcludedFromPlanned(day)) {
			protectedDates.add(day.calendarDate);
		}
	}

	const sortedActive = Array.from(activeDates).sort();
	const earliest = sortedActive[0] ?? null;
	const lastActiveDate = sortedActive[sortedActive.length - 1] ?? null;
	const activeToday = activeDates.has(effectiveAsOfDate);

	if (!earliest || !lastActiveDate) {
		return {
			currentStreak: 0,
			longestStreak: enrollment.longestStreak ?? 0,
			activeToday: false,
			lastActiveDate: null,
			effectiveAsOfDate,
		};
	}

	let computedLongest = 0;
	let running = 0;
	const totalSpan = diffCalendarDays(earliest, lastActiveDate);
	for (let offset = 0; offset <= totalSpan; offset += 1) {
		const dateStr = addCalendarDays(earliest, offset);
		if (activeDates.has(dateStr)) {
			running += 1;
			if (running > computedLongest) computedLongest = running;
		} else if (!protectedDates.has(dateStr)) {
			running = 0;
		}
	}

	let currentStreak = 0;
	let cursor = activeToday
		? effectiveAsOfDate
		: addCalendarDays(effectiveAsOfDate, -1);

	while (cursor >= earliest) {
		if (activeDates.has(cursor)) {
			currentStreak += 1;
		} else if (!protectedDates.has(cursor)) {
			break;
		}
		cursor = addCalendarDays(cursor, -1);
	}

	return {
		currentStreak,
		longestStreak: Math.max(
			enrollment.longestStreak ?? 0,
			computedLongest,
			currentStreak,
		),
		activeToday,
		lastActiveDate,
		effectiveAsOfDate,
	};
}

function isDateWithinPassWindow(
	calendarDate: string,
	passStartDate: string | null,
	passExpiryDate: string | null,
): boolean {
	if (passStartDate && calendarDate < passStartDate) return false;
	if (passExpiryDate && calendarDate > passExpiryDate) return false;
	return true;
}

export function computeMaxContiguousRunTouchingDates(
	allPauseDates: ReadonlySet<string>,
	requestedDates: readonly string[],
): number {
	let maxRun = 0;
	for (const seed of requestedDates) {
		if (!allPauseDates.has(seed)) continue;
		let start = seed;
		while (allPauseDates.has(addCalendarDays(start, -1))) {
			start = addCalendarDays(start, -1);
		}
		let end = seed;
		while (allPauseDates.has(addCalendarDays(end, 1))) {
			end = addCalendarDays(end, 1);
		}
		const run = diffCalendarDays(start, end) + 1;
		if (run > maxRun) maxRun = run;
	}
	return maxRun;
}

export function countAffectedPreparationDays(params: {
	startDate: string;
	endDate: string;
	preferredStudyDays: readonly number[];
	sprintDays?: readonly StoredSprintDay[];
}): { calendarDays: number; preparationDays: number } {
	const dates = enumerateCalendarDates(params.startDate, params.endDate);
	const studySet = new Set(params.preferredStudyDays);
	const dayMap = new Map(
		(params.sprintDays ?? []).map((d) => [d.calendarDate, d]),
	);

	let preparationDays = 0;
	for (const dateStr of dates) {
		const existing = dayMap.get(dateStr);
		if (existing && existing.dayType === "planned") {
			preparationDays += 1;
		} else if (existing && existing.dayType === "rest") {
			// Regular rest day is not a preparation day
		} else if (studySet.has(getIsoDayOfWeek(dateStr))) {
			preparationDays += 1;
		}
	}

	return {
		calendarDays: dates.length,
		preparationDays,
	};
}

export function getPauseReasonLabel(reasonType: PauseReasonType): string {
	switch (reasonType) {
		case "examination":
			return "Examination";
		case "holiday":
			return "Holiday";
		case "extended":
			return "Other / Extended break";
	}
}

export function resolvePauseLifecycleState(
	record: StoredPauseRecord,
	todayDhaka: string,
): PauseLifecycleState {
	if (record.status === "resumed_early") return "resumed_early";
	if (record.status === "declined") return "declined";
	if (record.status === "pending_approval") return "approval_pending";
	if (record.status === "cancelled") return "resumed_early";

	// Effective pause (`confirmed` or `approved`)
	if (todayDhaka < record.startDate) {
		return record.status === "approved" ? "approved" : "scheduled";
	}
	if (todayDhaka <= record.endDate) {
		return "active";
	}
	return "completed";
}

export function formatPauseRecordView(params: {
	record: StoredPauseRecord;
	todayDhaka: string;
	preferredStudyDays: readonly number[];
	sprintDays: readonly StoredSprintDay[];
	hasActivePass: boolean;
}): PauseRecordView {
	const { record, todayDhaka, preferredStudyDays, sprintDays, hasActivePass } =
		params;
	const { calendarDays, preparationDays } = countAffectedPreparationDays({
		startDate: record.startDate,
		endDate: record.endDate,
		preferredStudyDays,
		sprintDays,
	});
	const lifecycleState = resolvePauseLifecycleState(record, todayDhaka);
	const canResumeEarly =
		hasActivePass &&
		(lifecycleState === "active" ||
			lifecycleState === "scheduled" ||
			lifecycleState === "approved");
	const canCancel =
		hasActivePass && lifecycleState === "scheduled" && !record.requiresApproval;

	return {
		id: record.id,
		reasonType: record.reasonType,
		reasonLabel: getPauseReasonLabel(record.reasonType),
		startDate: record.startDate,
		endDate: record.endDate,
		resumeDate: addCalendarDays(record.endDate, 1),
		calendarDays,
		preparationDays,
		lifecycleState,
		requiresApproval: record.requiresApproval,
		reviewRequestId: record.reviewRequestId,
		note: record.note,
		resolutionNote: record.resolutionNote,
		canResumeEarly,
		canCancel,
		resumedAt: record.resumedAt,
		createdAt: record.createdAt,
	};
}

export function buildPauseOverview(params: {
	enrollment: Enrollment;
	sprintDays: readonly StoredSprintDay[];
	pauseRecords: readonly StoredPauseRecord[];
	extendedPauseRequests: readonly ExtendedPauseRequestView[];
	todayDhaka: string;
	hasActivePass: boolean;
}): {
	activePause: PauseRecordView | null;
	scheduledPauses: PauseRecordView[];
	pendingApprovalPauses: PauseRecordView[];
	recentPauses: PauseRecordView[];
} {
	const {
		enrollment,
		sprintDays,
		pauseRecords,
		extendedPauseRequests,
		todayDhaka,
		hasActivePass,
	} = params;
	const preferredStudyDays = resolvePreferredStudyDays(
		enrollment.intakeProfile,
	);

	// Merge explicit pauseRecords with any legacy extendedPauseRequests not already represented
	const combined: StoredPauseRecord[] = [...pauseRecords];
	const knownReviewIds = new Set(
		pauseRecords
			.map((r) => r.reviewRequestId)
			.filter((id): id is string => Boolean(id)),
	);

	for (const req of extendedPauseRequests) {
		if (knownReviewIds.has(req.id)) continue;
		const mappedStatus: StoredPauseRecord["status"] =
			req.status === "approved"
				? "approved"
				: req.status === "rejected"
					? "declined"
					: "pending_approval";
		combined.push({
			id: `pr_${req.id}`,
			enrollmentId: req.enrollmentId,
			reasonType: req.pauseCategory === "exam" ? "examination" : "extended",
			startDate: req.startDate,
			endDate: req.endDate,
			requiresApproval: true,
			status: mappedStatus,
			reviewRequestId: req.id,
			note: req.reason,
			resolutionNote: req.resolutionNote,
			resumedAt: null,
			createdAt: req.createdAt,
		});
	}

	// Also synthesize grouped self-declared exam/holiday pauses from sprintDays if no StoredPauseRecord covers them
	const coveredDates = new Set<string>();
	for (const rec of combined) {
		if (rec.status === "cancelled") continue;
		for (const d of enumerateCalendarDates(rec.startDate, rec.endDate)) {
			coveredDates.add(d);
		}
	}

	const orphanSelfDays = sprintDays
		.filter(
			(d) =>
				(d.dayType === "exam_pause" || d.dayType === "holiday_pause") &&
				d.pauseStatus === "self_declared" &&
				!coveredDates.has(d.calendarDate),
		)
		.sort((a, b) => a.calendarDate.localeCompare(b.calendarDate));

	let groupStart: StoredSprintDay | null = null;
	let groupEnd: StoredSprintDay | null = null;

	const flushGroup = () => {
		if (!groupStart || !groupEnd) return;
		combined.push({
			id: `pr_synth_${groupStart.calendarDate}_${groupEnd.calendarDate}`,
			enrollmentId: enrollment.id,
			reasonType:
				groupStart.dayType === "exam_pause" ? "examination" : "holiday",
			startDate: groupStart.calendarDate,
			endDate: groupEnd.calendarDate,
			requiresApproval: false,
			status: "confirmed",
			reviewRequestId: null,
			note: groupStart.note ?? null,
			resolutionNote: null,
			resumedAt: null,
			createdAt: `${groupStart.calendarDate}T00:00:00.000Z`,
		});
		groupStart = null;
		groupEnd = null;
	};

	for (const day of orphanSelfDays) {
		if (
			groupStart &&
			groupEnd &&
			day.dayType === groupStart.dayType &&
			addCalendarDays(groupEnd.calendarDate, 1) === day.calendarDate
		) {
			groupEnd = day;
		} else {
			flushGroup();
			groupStart = day;
			groupEnd = day;
		}
	}
	flushGroup();

	const views = combined
		.map((rec) =>
			formatPauseRecordView({
				record: rec,
				todayDhaka,
				preferredStudyDays,
				sprintDays,
				hasActivePass,
			}),
		)
		.sort((a, b) => b.startDate.localeCompare(a.startDate));

	const activePause = views.find((v) => v.lifecycleState === "active") ?? null;
	const scheduledPauses = views
		.filter(
			(v) =>
				v.lifecycleState === "scheduled" || v.lifecycleState === "approved",
		)
		.sort((a, b) => a.startDate.localeCompare(b.startDate));
	const pendingApprovalPauses = views
		.filter((v) => v.lifecycleState === "approval_pending")
		.sort((a, b) => a.startDate.localeCompare(b.startDate));
	const recentPauses = views.filter(
		(v) =>
			v.lifecycleState === "declined" ||
			v.lifecycleState === "completed" ||
			v.lifecycleState === "resumed_early",
	);

	return {
		activePause,
		scheduledPauses,
		pendingApprovalPauses,
		recentPauses,
	};
}

export function buildPauseQuotaSummary(params: {
	enrollment: Enrollment;
	sprintDaysList: readonly StoredSprintDay[];
	asOfDate?: Date;
}): PauseQuotaSummary {
	const { enrollment, sprintDaysList, asOfDate = new Date() } = params;
	const todayDhaka = toDhakaDateString(asOfDate);
	const currentWeek = getDhakaWeekBoundsForDate(enrollment, todayDhaka);
	const passStartDate = enrollment.passStartedAt
		? toDhakaDateString(enrollment.passStartedAt)
		: null;
	const passExpiryDate = enrollment.passExpiresAt
		? toDhakaDateString(enrollment.passExpiresAt)
		: null;

	let selfDeclaredRestDaysUsed = 0;
	let scheduledRestDaysCount = 0;
	let selfDeclaredExamPauseDaysUsed = 0;
	let selfDeclaredHolidayPauseDaysUsed = 0;
	let approvedExtendedPauseDaysUsed = 0;
	let pendingExtendedPauseDaysCount = 0;

	const upcomingAndActivePauses: PauseCalendarItem[] = [];
	const pauseHistory: PauseCalendarItem[] = [];

	for (const day of [...sprintDaysList].sort((a, b) =>
		a.calendarDate.localeCompare(b.calendarDate),
	)) {
		const inCurrentWeek =
			day.calendarDate >= currentWeek.weekStartDate &&
			day.calendarDate <= currentWeek.weekEndDate;
		const inPassWindow = isDateWithinPassWindow(
			day.calendarDate,
			passStartDate,
			passExpiryDate,
		);

		if (inCurrentWeek && day.dayType === "rest") {
			if (day.pauseStatus === "self_declared") {
				selfDeclaredRestDaysUsed += 1;
			} else if (day.pauseStatus === "none") {
				scheduledRestDaysCount += 1;
			}
		}

		if (inPassWindow) {
			if (day.dayType === "exam_pause" && day.pauseStatus === "self_declared") {
				selfDeclaredExamPauseDaysUsed += 1;
			} else if (
				day.dayType === "holiday_pause" &&
				day.pauseStatus === "self_declared"
			) {
				selfDeclaredHolidayPauseDaysUsed += 1;
			} else if (day.dayType === "extended_pause") {
				if (day.pauseStatus === "approved") {
					approvedExtendedPauseDaysUsed += 1;
				} else if (day.pauseStatus === "pending_approval") {
					pendingExtendedPauseDaysCount += 1;
				}
			}
		}

		if (day.dayType !== "planned" && day.pauseStatus !== "none") {
			const item: PauseCalendarItem = {
				calendarDate: day.calendarDate,
				dayType: day.dayType,
				pauseStatus: day.pauseStatus,
				pauseReviewRequestId: day.pauseReviewRequestId,
				excludedFromConsistency: isSprintDayExcludedFromPlanned(day),
				suspendsFreshnessDecay: isFreshnessPauseDay(day),
				note: day.note,
			};
			if (day.calendarDate >= todayDhaka) {
				upcomingAndActivePauses.push(item);
			} else {
				pauseHistory.unshift(item);
			}
		}
	}

	return {
		todayDate: todayDhaka,
		config: {
			id: pauseLimitsConfig.configId,
			version: pauseLimitsConfig.configVersion,
			limits: {
				maxSelfDeclaredRestDaysPerWeek:
					pauseLimitsConfig.maxSelfDeclaredRestDaysPerWeek,
				maxSelfDeclaredExamPauseDaysPerPass:
					pauseLimitsConfig.maxSelfDeclaredExamPauseDaysPerPass,
				maxSelfDeclaredHolidayPauseDaysPerPass:
					pauseLimitsConfig.maxSelfDeclaredHolidayPauseDaysPerPass,
				requireAdminApprovalAboveDays:
					pauseLimitsConfig.requireAdminApprovalAboveDays,
			},
		},
		passWindow: {
			passStartedAt: enrollment.passStartedAt,
			passExpiresAt: enrollment.passExpiresAt,
			passStartDate,
			passExpiryDate,
			hasActivePaidPass: hasActivePaidPass(enrollment, asOfDate),
			pausesExtendPassExpiry: false,
		},
		currentWeek: {
			weekStartDate: currentWeek.weekStartDate,
			weekEndDate: currentWeek.weekEndDate,
			selfDeclaredRestDaysUsed,
			selfDeclaredRestDaysRemaining: Math.max(
				0,
				pauseLimitsConfig.maxSelfDeclaredRestDaysPerWeek -
					selfDeclaredRestDaysUsed,
			),
			scheduledRestDaysCount,
		},
		currentPass: {
			selfDeclaredExamPauseDaysUsed,
			selfDeclaredExamPauseDaysRemaining: Math.max(
				0,
				pauseLimitsConfig.maxSelfDeclaredExamPauseDaysPerPass -
					selfDeclaredExamPauseDaysUsed,
			),
			selfDeclaredHolidayPauseDaysUsed,
			selfDeclaredHolidayPauseDaysRemaining: Math.max(
				0,
				pauseLimitsConfig.maxSelfDeclaredHolidayPauseDaysPerPass -
					selfDeclaredHolidayPauseDaysUsed,
			),
			approvedExtendedPauseDaysUsed,
			pendingExtendedPauseDaysCount,
		},
		upcomingAndActivePauses,
		pauseHistory,
	};
}

/**
 * Service-layer mock scoring summary strictly separating Sprint completion,
 * active preparation days, streak, consistency, mastery, XP, and Readiness Score.
 */
export function buildPreparationScoringSummary(params: {
	enrollment: Enrollment;
	sprintDaysList: readonly StoredSprintDay[];
	weekMetrics: SprintWeekSummaryMetrics;
	streak: StreakComputationResult;
	asOfDate?: Date;
}): PreparationScoringSummary {
	const {
		enrollment,
		sprintDaysList,
		weekMetrics,
		streak,
		asOfDate = new Date(),
	} = params;
	const expired = isPassExpired(enrollment, asOfDate);
	const rawAsOfDate = toDhakaDateString(asOfDate);
	const effectiveAsOfDate =
		expired && enrollment.passExpiresAt
			? toDhakaDateString(enrollment.passExpiresAt)
			: rawAsOfDate;
	const windowStartDate = addCalendarDays(
		effectiveAsOfDate,
		-(scoringConfig.consistencyWindowDays - 1),
	);

	let activePreparationDaysCount = 0;
	let weightedActive = 0;
	let weightedPlanned = 0;
	let excludedInWindow = 0;

	for (const day of sprintDaysList) {
		const active = isSprintDayActive(day);
		if (active) activePreparationDaysCount += 1;

		if (
			day.calendarDate < windowStartDate ||
			day.calendarDate > effectiveAsOfDate
		) {
			continue;
		}

		const ageDays = Math.max(
			0,
			diffCalendarDays(day.calendarDate, effectiveAsOfDate),
		);
		const weight = 0.5 ** (ageDays / scoringConfig.consistencyHalfLifeDays);
		const excluded = isSprintDayExcludedFromPlanned(day);

		if (excluded) {
			excludedInWindow += 1;
			if (active) weightedActive += weight;
			continue;
		}

		weightedPlanned += weight;
		if (active) weightedActive += weight;
	}

	const consistencyPercent =
		weightedPlanned > 0
			? roundTo2(Math.min(100, (100 * weightedActive) / weightedPlanned))
			: activePreparationDaysCount > 0
				? 100
				: null;

	const hasPracticeEvidence =
		typeof enrollment.preMentorScore === "number" &&
		enrollment.preMentorScore > 0;

	return {
		sprintTaskCompletionPercent: weekMetrics.taskCompletionRatePercent,
		activePreparationDaysCount,
		currentStreak: streak.currentStreak,
		longestStreak: streak.longestStreak,
		consistencyPercent,
		consistencyNote: expired
			? "Frozen when pass expired; approved pauses excluded."
			: excludedInWindow > 0
				? `Rolling 28-day window (${excludedInWindow} rest/approved pause day${excludedInWindow === 1 ? "" : "s"} excluded).`
				: "Rolling 28-day exponentially weighted consistency over planned study days.",
		masteryPercent: hasPracticeEvidence
			? Math.min(100, Math.round((enrollment.preMentorScore ?? 0) * 1.45))
			: null,
		masteryNote: hasPracticeEvidence
			? "Estimated from independent practice evidence. Hints and reviews do not contribute."
			: "Updated only by eligible independent Career Quest and Checkpoint assessments.",
		xpTotal: enrollment.xpTotal ?? 0,
		preMentorScore: hasPracticeEvidence
			? {
					value: enrollment.preMentorScore ?? 0,
					max: 60,
					evidence: `Derived from mock practice evidence across ${activePreparationDaysCount} active preparation day${activePreparationDaysCount === 1 ? "" : "s"}. Unlock threshold for Professional Mock Interviews is ${scoringConfig.mockInterviewMinPreMentorScore}/60 plus required checkpoints.`,
				}
			: null,
		readinessScore:
			typeof enrollment.readinessScore === "number" &&
			enrollment.readinessScore > 0
				? enrollment.readinessScore
				: null,
		readinessNote:
			"Finalized only after completing eligible Professional Mock Interviews. Tracked separately from XP and Sprint completion.",
		decaySuspendedByPassExpiry: expired,
	};
}

export interface BuildWeeklyPlanDraftParams {
	enrollment: Enrollment;
	track: CareerTrack;
	report: SkillGapReport | null;
	weekBounds: DhakaWeekBounds;
	preferredStudyDays: readonly number[];
	preferredPace: PreparationPace;
	dailyMinutes?: number;
	dailyMinuteOverrides?: Partial<Record<number, number>>;
	preparationGoal?: SprintPreparationGoal;
	upcomingInterviewDate?: string | null;
	lockedDates: ReadonlySet<string>;
	todayDate?: string;
	reviewQueue?: readonly ReviewQueueItem[];
	missionAttempts?: readonly MissionAttempt[];
	interviewFeedback?: readonly SprintInterviewFeedbackSignal[];
	proInterviewEligible?: boolean;
	proInterviewAlreadyInWeek?: boolean;
	carryoverTasks?: readonly PlannedTaskItem[];
	preservedTasksByDate?: ReadonlyMap<string, readonly PlannedTaskItem[]>;
}

export interface WeeklyPlanDraft {
	days: Array<{
		calendarDate: string;
		sprintWeekNumber: number;
		dayType: "planned" | "rest";
		plannedBudgetMinutes: number;
		daySummary: string;
		plannedTasks: PlannedTaskItem[];
	}>;
	personalization: SprintPersonalizationSummary;
	conflicts: ScheduleConflictNotice[];
}

/**
 * Deterministic mock Sprint planner behind the service boundary.
 * - Uses confirmed diagnostic weaknesses (never treating unanswered questions as weak).
 * - Incorporates due Targeted Reviews, previous Career Quest attempts, and interview feedback.
 * - Strictly respects daily time budgets and per-day overrides regardless of pace.
 * - Preserves confirmed appointments, in-progress drafts, and mandatory Chapter Checkpoints.
 * - Never schedules mandatory tasks on rest days, approved pauses, or past dates.
 */
export function buildDeterministicWeeklyPlan(
	params: BuildWeeklyPlanDraftParams,
): WeeklyPlanDraft {
	const {
		enrollment,
		track,
		report,
		weekBounds,
		preferredStudyDays,
		preferredPace,
		dailyMinutes = resolveDailyMinutes(enrollment.intakeProfile),
		dailyMinuteOverrides = sanitizeDailyMinuteOverrides(
			preferredStudyDays,
			enrollment.intakeProfile?.dailyMinuteOverrides,
		),
		preparationGoal = resolvePreparationGoal(enrollment.intakeProfile),
		lockedDates,
		todayDate,
		reviewQueue = [],
		missionAttempts = [],
		interviewFeedback = [],
		proInterviewEligible,
		proInterviewAlreadyInWeek = false,
		carryoverTasks = [],
		preservedTasksByDate,
	} = params;

	const cleanOverrides = sanitizeDailyMinuteOverrides(
		preferredStudyDays,
		dailyMinuteOverrides,
	);
	const totalWeeklyMinutes = computeTotalWeeklyMinutes(
		preferredStudyDays,
		dailyMinutes,
		cleanOverrides,
	);
	const weeklyHours: WeeklyHours =
		deriveWeeklyHoursFromMinutes(totalWeeklyMinutes);
	const studyWeekdaySet = new Set(preferredStudyDays);

	// Only treat ASSESSED diagnostic skills (estimate !== null, proficiency !== "not_assessed")
	// as confirmed weaknesses. Unanswered skills remain baseline / lower priority than confirmed gaps.
	const assessedReportSkills = report
		? report.skills
				.filter((s) => s.proficiency !== "not_assessed" && s.estimate !== null)
				.sort(
					(a, b) =>
						(a.estimate ?? 100) - (b.estimate ?? 100) ||
						a.skillName.localeCompare(b.skillName),
				)
		: [];

	const unassessedReportSkills = report
		? report.skills.filter(
				(s) => s.proficiency === "not_assessed" || s.estimate === null,
			)
		: track.curriculum.map((group) => ({
				skillId: group.id,
				skillName: group.skill,
				estimate: null,
				proficiency: "not_assessed" as const,
				strengths: [],
				improvementAreas: [],
				concepts: [],
			}));

	const prioritizedSkills = [
		...assessedReportSkills,
		...unassessedReportSkills,
	];

	const dueReviews = reviewQueue.filter((item) => item.status === "due");
	const failedMissionIds = new Set(
		missionAttempts
			.filter((a) => a.status === "evaluated" && !a.passed)
			.map((a) => a.missionId),
	);
	const passedIndependentMissionIds = new Set(
		missionAttempts
			.filter(
				(a) =>
					a.status === "evaluated" &&
					a.passed &&
					a.isIndependent &&
					a.isScoringEligible,
			)
			.map((a) => a.missionId),
	);
	const inProgressMissionIds = new Set(
		missionAttempts
			.filter((a) => a.status === "in_progress")
			.map((a) => a.missionId),
	);
	const feedbackTopics = interviewFeedback.flatMap((sig) => sig.weakTopics);

	const weakConcepts = report?.weakConcepts ?? [];
	const priorities = report?.priorities ?? [];

	const tasksByDate = new Map<string, PlannedTaskItem[]>();
	const budgetByDate = new Map<string, number>();
	const plannedDates: string[] = [];
	const conflicts: ScheduleConflictNotice[] = [];

	for (const dateStr of weekBounds.calendarDates) {
		const preserved = (preservedTasksByDate?.get(dateStr) ?? []).map((t) => ({
			...t,
		}));
		tasksByDate.set(dateStr, preserved);
		const isoDow = getIsoDayOfWeek(dateStr);
		const isSelectedDay = studyWeekdaySet.has(isoDow);
		const budget = isSelectedDay
			? getEffectiveMinutesForWeekday(isoDow, dailyMinutes, cleanOverrides)
			: 0;
		budgetByDate.set(dateStr, budget);

		// Flag conflict if a confirmed interview sits on a newly deselected rest day
		if (!isSelectedDay && !lockedDates.has(dateStr)) {
			for (const task of preserved) {
				if (task.appointment?.confirmed) {
					conflicts.push({
						calendarDate: dateStr,
						title: task.title,
						scheduledTimeLabel: task.appointment.scheduledTimeLabel,
						message: `${task.title} (${task.appointment.scheduledTimeLabel}) remains booked on ${dateStr}. Reschedule it from Interviews if needed.`,
					});
				}
			}
		}

		if (isSelectedDay && !lockedDates.has(dateStr)) {
			plannedDates.push(dateStr);
		}
	}

	const usedMinutesOn = (dateStr: string) =>
		(tasksByDate.get(dateStr) ?? []).reduce(
			(sum, item) => sum + item.estimatedMinutes,
			0,
		);
	const remainingMinutesOn = (dateStr: string) =>
		Math.max(0, (budgetByDate.get(dateStr) ?? 0) - usedMinutesOn(dateStr));

	const weekSeed = weekBounds.sprintWeekNumber;
	let taskCounter = 0;
	const nextTaskId = (dateStr: string) => {
		taskCounter += 1;
		return `tsk_w${weekSeed}_${dateStr.replace(/-/g, "")}_${taskCounter}`;
	};

	const trackMissions = getTrackMissions(track.slug);
	const standardMissions = trackMissions.filter(
		(m) => m.missionType === "standard",
	);
	const checkpointMissions = trackMissions.filter(
		(m) => m.missionType === "chapter_checkpoint",
	);

	// Order standard missions: in-progress drafts -> failed retries -> feedback topics -> weak skills -> unpassed
	const rankedStandardMissions = [...standardMissions].sort((a, b) => {
		const scoreMission = (m: (typeof standardMissions)[number]) => {
			let rank = 100;
			if (inProgressMissionIds.has(m.id)) rank -= 50;
			if (failedMissionIds.has(m.id)) rank -= 35;
			if (
				feedbackTopics.some(
					(topic) =>
						m.conceptName.toLowerCase().includes(topic.toLowerCase()) ||
						m.skillName.toLowerCase().includes(topic.toLowerCase()),
				)
			) {
				rank -= 30;
			}
			const skillIdx = assessedReportSkills.findIndex(
				(s) => s.skillId === m.skillId,
			);
			if (skillIdx !== -1) rank -= Math.max(0, 25 - skillIdx * 5);
			if (passedIndependentMissionIds.has(m.id)) rank += 40;
			return rank;
		};
		return scoreMission(a) - scoreMission(b) || a.order - b.order;
	});

	const hasTaskTypeInWeek = (taskType: PlannedTaskType) => {
		for (const tasks of tasksByDate.values()) {
			if (tasks.some((t) => t.taskType === taskType)) return true;
		}
		return false;
	};

	const isInterviewGoal =
		preparationGoal === "interview_performance" ||
		preparationGoal === "upcoming_interview";

	// 1. Carryover unfinished high-priority work (never carrying missed Daily Quests as backlog!)
	const eligibleCarryover = carryoverTasks.filter(
		(t) => !t.completed && t.taskType !== "daily_quest",
	);
	for (const carried of eligibleCarryover) {
		const targetDate = plannedDates.find((d) => {
			const rem = remainingMinutesOn(d);
			const existing = tasksByDate.get(d) ?? [];
			return (
				rem >= Math.min(carried.estimatedMinutes, 10) &&
				!existing.some(
					(item) =>
						item.id === carried.id ||
						(carried.referenceId && item.referenceId === carried.referenceId),
				)
			);
		});
		if (!targetDate) break;
		const rem = remainingMinutesOn(targetDate);
		const fitMinutes = Math.min(carried.estimatedMinutes, rem);
		if (fitMinutes < 5) continue;
		tasksByDate.get(targetDate)?.push({
			...carried,
			id: carried.id || nextTaskId(targetDate),
			estimatedMinutes: fitMinutes,
			status: carried.status === "in_progress" ? "in_progress" : "planned",
		});
	}

	// 2. Mandatory Chapter Checkpoint (never bypassed; scaled so a checkpoint stays focused ~8-10m)
	const unpassedCheckpoints = checkpointMissions.filter(
		(cp) => !passedIndependentMissionIds.has(cp.id),
	);
	if (plannedDates.length > 0 && !hasTaskTypeInWeek("chapter_checkpoint")) {
		const checkpointDate = plannedDates[plannedDates.length - 1];
		if (checkpointDate) {
			const rem = remainingMinutesOn(checkpointDate);
			const cpMinutes = Math.min(10, Math.max(5, rem));
			if (rem >= 5) {
				const checkpointSkill =
					prioritizedSkills[
						(weekSeed - 1) % Math.max(1, prioritizedSkills.length)
					];
				const matchedCheckpoint =
					unpassedCheckpoints.find(
						(m) => m.skillId === checkpointSkill?.skillId,
					) ??
					unpassedCheckpoints[0] ??
					checkpointMissions[
						(weekSeed - 1) % Math.max(1, checkpointMissions.length)
					];

				tasksByDate.get(checkpointDate)?.push({
					id: nextTaskId(checkpointDate),
					taskType: "chapter_checkpoint",
					title:
						matchedCheckpoint?.title ??
						`Chapter Checkpoint: ${checkpointSkill?.skillName ?? track.title}`,
					skillName:
						matchedCheckpoint?.skillName ??
						checkpointSkill?.skillName ??
						track.title,
					conceptLabel: matchedCheckpoint?.chapterTitle,
					estimatedMinutes: Math.min(
						matchedCheckpoint?.estimatedMinutes ?? 10,
						cpMinutes,
					),
					referenceId: matchedCheckpoint?.id,
					completed: false,
					status:
						todayDate && checkpointDate === todayDate ? "ready" : "conditional",
					actionHint: "take_checkpoint",
					prerequisiteNote:
						"Complete the chapter's practice tasks before taking this checkpoint.",
					availableInCurrentPhase: Boolean(matchedCheckpoint),
				});
			}
		}
	}

	// 3. Professional Mock Interview ONLY when active pass + >= 51/60 + all required checkpoints passed (max 1/week)
	const proUnlocked =
		proInterviewEligible ??
		(Boolean(enrollment.mockInterviewUnlocked) &&
			hasActivePaidPass(enrollment));
	if (
		plannedDates.length > 0 &&
		proUnlocked &&
		!proInterviewAlreadyInWeek &&
		!hasTaskTypeInWeek("mentor_interview")
	) {
		const candidateDate =
			plannedDates[Math.max(0, Math.floor((plannedDates.length - 1) * 0.6))] ??
			plannedDates[0];
		if (candidateDate && remainingMinutesOn(candidateDate) >= 10) {
			tasksByDate.get(candidateDate)?.push({
				id: nextTaskId(candidateDate),
				taskType: "mentor_interview",
				title: `Professional Mock Interview (${track.title})`,
				skillName: track.title,
				conceptLabel: "10-minute mentor assessment · 1 per eligible week",
				estimatedMinutes: 10,
				completed: false,
				status: "ready",
				actionHint: "book_slot",
				appointment: null,
				availableInCurrentPhase: false,
				availabilityNote:
					"Professional Mock Interview slot booking opens in an upcoming phase. You already meet the Pre-Mentor Score and Chapter Checkpoint eligibility rules.",
			});
		}
	}

	// 4. Peer Mock Interview (recommended unmatched slot — never fabricated as a confirmed booking)
	if (
		plannedDates.length >= 2 &&
		(preferredPace !== "relaxed" || isInterviewGoal) &&
		!hasTaskTypeInWeek("peer_interview")
	) {
		const peerIdx = Math.min(
			plannedDates.length - 1,
			Math.max(0, plannedDates.length >= 4 ? plannedDates.length - 2 : 1),
		);
		const peerDate = plannedDates[peerIdx];
		if (peerDate && remainingMinutesOn(peerDate) >= 20) {
			const peerMinutes = Math.min(20, remainingMinutesOn(peerDate));
			tasksByDate.get(peerDate)?.push({
				id: nextTaskId(peerDate),
				taskType: "peer_interview",
				title: "Peer mock interview",
				skillName: prioritizedSkills[0]?.skillName ?? track.title,
				conceptLabel: "1-on-1 Squad / Batch practice · Candidate",
				estimatedMinutes: peerMinutes,
				completed: false,
				status: "unmatched",
				actionHint: "find_partner",
				appointment: null,
				availableInCurrentPhase: false,
				availabilityNote:
					"Peer Mock Interview matchmaking and Squad Rooms open in an upcoming phase.",
			});
		}
	}

	// 4b. Interviewer practice slot for interview-focused goals when >= 4 study days and budget allows
	if (
		isInterviewGoal &&
		plannedDates.length >= 4 &&
		!hasTaskTypeInWeek("peer_interviewer")
	) {
		const interviewerDate = plannedDates.find(
			(d) =>
				remainingMinutesOn(d) >= 20 &&
				!(tasksByDate.get(d) ?? []).some(
					(t) =>
						t.taskType === "peer_interview" ||
						t.taskType === "chapter_checkpoint",
				),
		);
		if (interviewerDate) {
			tasksByDate.get(interviewerDate)?.push({
				id: nextTaskId(interviewerDate),
				taskType: "peer_interviewer",
				title: "Conduct a peer mock interview",
				skillName: prioritizedSkills[1]?.skillName ?? track.title,
				conceptLabel: "Interviewer role · AI Interview Assistant guide",
				estimatedMinutes: 20,
				completed: false,
				status: "unmatched",
				actionHint: "find_partner",
				appointment: null,
				availableInCurrentPhase: false,
				availabilityNote:
					"Peer Mock Interview interviewer sessions open in an upcoming phase.",
			});
		}
	}

	// 5. Targeted Reviews driven by due Review Queue items & confirmed diagnostic weak concepts
	const reviewBudgetCount =
		preferredPace === "intensive"
			? Math.min(3, plannedDates.length)
			: preferredPace === "standard"
				? Math.min(2, plannedDates.length)
				: plannedDates.length >= 2
					? 1
					: 0;

	for (let slot = 0; slot < reviewBudgetCount; slot += 1) {
		const candidateDate = [...plannedDates]
			.filter((d) => remainingMinutesOn(d) >= 10)
			.sort((a, b) => remainingMinutesOn(b) - remainingMinutesOn(a))[0];
		if (!candidateDate) break;

		const dueItem = dueReviews[slot];
		const priority = priorities[slot % Math.max(1, priorities.length)];
		const relatedSkill =
			(dueItem
				? prioritizedSkills.find((s) => s.skillId === dueItem.skillId)
				: null) ??
			(priority
				? prioritizedSkills.find((s) => s.skillId === priority.skillId)
				: null) ??
			prioritizedSkills[slot % Math.max(1, prioritizedSkills.length)];
		const reviewMission =
			(dueItem
				? standardMissions.find((m) => m.id === dueItem.missionId)
				: null) ??
			rankedStandardMissions.find((m) => m.skillId === relatedSkill?.skillId) ??
			rankedStandardMissions[
				(slot + weekSeed - 1) % Math.max(1, rankedStandardMissions.length)
			];

		const rem = remainingMinutesOn(candidateDate);
		const reviewMinutes = Math.min(rem, preferredPace === "relaxed" ? 15 : 20);
		if (reviewMinutes < 10) continue;

		tasksByDate.get(candidateDate)?.push({
			id: nextTaskId(candidateDate),
			taskType: "targeted_review",
			title:
				dueItem?.conceptName ??
				reviewMission?.conceptName ??
				relatedSkill?.skillName ??
				"Weak concept review",
			skillName:
				dueItem?.skillName ??
				reviewMission?.skillName ??
				relatedSkill?.skillName ??
				track.title,
			conceptLabel: dueItem?.reason ?? reviewMission?.chapterTitle,
			estimatedMinutes: reviewMinutes,
			referenceId: dueItem?.missionId ?? reviewMission?.id,
			completed: false,
			status: todayDate && candidateDate === todayDate ? "ready" : "planned",
			actionHint: "review",
			availableInCurrentPhase: true,
		});
	}

	// 6. Fill each planned day strictly within its daily budget using Daily Quest, Quest Missions, and Independent Challenges
	let missionCursor =
		(weekSeed - 1) % Math.max(1, rankedStandardMissions.length);

	for (const dateStr of plannedDates) {
		const bucket = tasksByDate.get(dateStr) ?? [];
		const dayBudget = budgetByDate.get(dateStr) ?? dailyMinutes;

		// Add Daily Quest (5 min) when pace is standard/intensive (or light with >= 25m budget) and budget permits
		const hasDailyQuest = bucket.some((t) => t.taskType === "daily_quest");
		const shouldIncludeDailyQuest =
			!hasDailyQuest &&
			remainingMinutesOn(dateStr) >= 5 &&
			(preferredPace !== "relaxed" || dayBudget >= 25);

		if (shouldIncludeDailyQuest) {
			const dqMission = getDailyQuestForBatchAndDate(
				track.slug,
				enrollment.batchId,
				dateStr,
			);
			const dqMinutes = Math.min(5, remainingMinutesOn(dateStr));
			bucket.unshift({
				id: nextTaskId(dateStr),
				taskType: "daily_quest",
				title: dqMission.conceptName || dqMission.title,
				skillName: dqMission.skillName,
				conceptLabel: "5-minute Batch daily challenge",
				estimatedMinutes: dqMinutes,
				referenceId: dqMission.id,
				completed: false,
				status: todayDate && dateStr === todayDate ? "ready" : "planned",
				actionHint: "start",
				availableInCurrentPhase: true,
			});
		}

		// Fill remaining time with Career Quest missions & independent challenges (never exceeding dayBudget!)
		let guard = 0;
		const maxAdditionalTasks =
			preferredPace === "relaxed" ? 2 : preferredPace === "intensive" ? 4 : 3;

		while (
			remainingMinutesOn(dateStr) >= 10 &&
			bucket.length < maxAdditionalTasks + 1 &&
			guard < 6
		) {
			guard += 1;
			const rem = remainingMinutesOn(dateStr);
			const chosenMission =
				rankedStandardMissions[
					missionCursor % Math.max(1, rankedStandardMissions.length)
				];
			const skill =
				prioritizedSkills[
					missionCursor % Math.max(1, prioritizedSkills.length)
				];
			missionCursor += 1;

			// Decide between Quest Mission and Independent Challenge based on pace & preparation goal
			const preferChallenge =
				(preparationGoal === "problem_solving" ||
					preferredPace === "intensive") &&
				bucket.some((t) => t.taskType === "quest_mission");

			const taskType: PlannedTaskType = preferChallenge
				? "independent_challenge"
				: "quest_mission";

			// Allocate remaining minutes sensibly without creating tiny 2-minute slivers
			const idealSlot =
				preferredPace === "relaxed"
					? Math.min(rem, 25)
					: preferredPace === "intensive"
						? rem <= 35
							? rem
							: Math.min(25, rem)
						: rem <= 35
							? rem
							: Math.min(25, rem);

			const allocatedMinutes = rem - idealSlot < 10 ? rem : idealSlot;
			if (allocatedMinutes < 5) break;

			const isDraft = Boolean(
				chosenMission && inProgressMissionIds.has(chosenMission.id),
			);

			bucket.push({
				id: nextTaskId(dateStr),
				taskType,
				title:
					chosenMission?.conceptName ??
					chosenMission?.title ??
					`${skill?.skillName ?? track.title} practice`,
				skillName: chosenMission?.skillName ?? skill?.skillName ?? track.title,
				conceptLabel: chosenMission?.chapterTitle,
				estimatedMinutes: allocatedMinutes,
				referenceId: chosenMission?.id,
				completed: false,
				status: isDraft
					? "in_progress"
					: todayDate && dateStr === todayDate
						? "ready"
						: "planned",
				actionHint: isDraft ? "resume" : "start",
				availableInCurrentPhase: Boolean(chosenMission),
			});
		}

		// Order tasks logically within the day: Daily Quest -> In-progress / Quest Mission -> Challenge / Review -> Interviews -> Checkpoint
		const typeOrder: Record<PlannedTaskType, number> = {
			daily_quest: 0,
			quest_mission: 1,
			independent_challenge: 2,
			targeted_review: 3,
			peer_interview: 4,
			peer_interviewer: 5,
			mentor_interview: 6,
			chapter_checkpoint: 7,
		};
		bucket.sort((a, b) => {
			if (a.completed !== b.completed) return a.completed ? -1 : 1;
			return (typeOrder[a.taskType] ?? 9) - (typeOrder[b.taskType] ?? 9);
		});

		tasksByDate.set(dateStr, bucket);
	}

	const plannedSet = new Set(plannedDates);
	const days = weekBounds.calendarDates.map((calendarDate) => {
		const tasks = tasksByDate.get(calendarDate) ?? [];
		const dayType: "planned" | "rest" =
			plannedSet.has(calendarDate) || tasks.length > 0 ? "planned" : "rest";
		return {
			calendarDate,
			sprintWeekNumber: computeSprintWeekNumber(enrollment, calendarDate),
			dayType,
			plannedBudgetMinutes: budgetByDate.get(calendarDate) ?? 0,
			daySummary: deriveDaySummary({
				dayType,
				pauseStatus: "none",
				plannedTasks: tasks,
			}),
			plannedTasks: tasks,
		};
	});

	const personalization: SprintPersonalizationSummary = {
		careerTrack: {
			slug: track.slug,
			name: track.title,
		},
		diagnosticCompleted: Boolean(report),
		diagnosticWeakConcepts: weakConcepts.slice(0, 5),
		diagnosticPriorities: priorities.slice(0, 4).map((p) => p.title),
		priorityWeakSkills: assessedReportSkills.slice(0, 4).map((s) => ({
			skillId: s.skillId,
			name: s.skillName,
			proficiency: s.proficiency,
			estimate: s.estimate,
		})),
		preferredStudyDays: [...preferredStudyDays],
		preferredPace,
		weeklyHours,
		mandatoryAssessmentsPreserved: true,
		professionalMockInterviewUnlocked: proUnlocked,
	};

	return { days, personalization, conflicts };
}

export function buildPersonalizationSummary(params: {
	enrollment: Enrollment;
	track: CareerTrack;
	report: SkillGapReport | null;
	proInterviewUnlocked?: boolean;
}): SprintPersonalizationSummary {
	const { enrollment, track, report, proInterviewUnlocked } = params;
	const preferredStudyDays = resolvePreferredStudyDays(
		enrollment.intakeProfile,
	);
	const preferredPace = resolvePreferredPace(enrollment.intakeProfile);
	const dailyMinutes = resolveDailyMinutes(enrollment.intakeProfile);
	const totalWeeklyMinutes = computeTotalWeeklyMinutes(
		preferredStudyDays,
		dailyMinutes,
		enrollment.intakeProfile?.dailyMinuteOverrides,
	);
	const weeklyHours = deriveWeeklyHoursFromMinutes(totalWeeklyMinutes);

	const assessedSkills = report
		? report.skills
				.filter((s) => s.proficiency !== "not_assessed" && s.estimate !== null)
				.sort((a, b) => (a.estimate ?? 100) - (b.estimate ?? 100))
		: [];

	return {
		careerTrack: { slug: track.slug, name: track.title },
		diagnosticCompleted: Boolean(report),
		diagnosticWeakConcepts: (report?.weakConcepts ?? []).slice(0, 5),
		diagnosticPriorities: (report?.priorities ?? [])
			.slice(0, 4)
			.map((p) => p.title),
		priorityWeakSkills: assessedSkills.slice(0, 4).map((s) => ({
			skillId: s.skillId,
			name: s.skillName,
			proficiency: s.proficiency,
			estimate: s.estimate,
		})),
		preferredStudyDays,
		preferredPace,
		weeklyHours,
		mandatoryAssessmentsPreserved: true,
		professionalMockInterviewUnlocked:
			proInterviewUnlocked ??
			(Boolean(enrollment.mockInterviewUnlocked) &&
				hasActivePaidPass(enrollment)),
	};
}

export function buildWhyThisSprint(params: {
	track: CareerTrack;
	report: SkillGapReport | null;
	reviewQueue: readonly ReviewQueueItem[];
	missionAttempts: readonly MissionAttempt[];
	interviewFeedback: readonly SprintInterviewFeedbackSignal[];
	focusOverride?: string | null;
}): SprintWhyExplanation {
	const {
		track,
		report,
		reviewQueue,
		missionAttempts,
		interviewFeedback,
		focusOverride,
	} = params;

	const reasons: string[] = [];
	const evidenceSources = new Set<
		SprintWhyExplanation["evidenceSources"][number]
	>();

	const assessedWeakSkills = report
		? report.skills
				.filter(
					(s) =>
						s.proficiency !== "not_assessed" &&
						s.estimate !== null &&
						s.estimate < 70,
				)
				.sort((a, b) => (a.estimate ?? 100) - (b.estimate ?? 100))
		: [];

	if (report && report.answeredCount > 0) {
		evidenceSources.add("diagnostic");
		if (report.priorities.length >= 2) {
			reasons.push(
				`Your Skill Test highlighted ${report.priorities[0]!.title.toLowerCase()} and ${report.priorities[1]!.title.toLowerCase()} as top preparation priorities.`,
			);
		} else if (assessedWeakSkills.length >= 2) {
			reasons.push(
				`Your Skill Test showed gaps in ${assessedWeakSkills[0]!.skillName.toLowerCase()} and ${assessedWeakSkills[1]!.skillName.toLowerCase()}.`,
			);
		} else if (assessedWeakSkills.length === 1) {
			reasons.push(
				`Your Skill Test identified ${assessedWeakSkills[0]!.skillName.toLowerCase()} as your highest-priority area.`,
			);
		}
	}

	const dueReviews = reviewQueue.filter((r) => r.status === "due");
	if (dueReviews.length > 0) {
		evidenceSources.add("review_queue");
		const names = dueReviews
			.slice(0, 2)
			.map((r) => r.conceptName.toLowerCase())
			.join(" and ");
		reasons.push(
			`${dueReviews.length} concept${dueReviews.length === 1 ? "" : "s"} (${names}) ${dueReviews.length === 1 ? "is" : "are"} due in your Targeted Review Queue.`,
		);
	}

	const recentFailed = missionAttempts.filter(
		(a) => a.status === "evaluated" && !a.passed,
	);
	if (recentFailed.length > 0) {
		evidenceSources.add("career_quest");
		reasons.push(
			"Recent Career Quest attempts needing another independent pass are prioritized for focused follow-up.",
		);
	}

	for (const signal of interviewFeedback.slice(0, 2)) {
		evidenceSources.add(signal.source);
		reasons.push(signal.summary);
	}

	const summary =
		focusOverride?.trim() ||
		reasons[0] ||
		`Your weekly Sprint balances core ${track.title} concepts, targeted reviews, and required checkpoints within your available schedule.`;

	return {
		summary,
		reasons: reasons.length > 0 ? reasons : [summary],
		evidenceSources: Array.from(evidenceSources),
	};
}

export function extractConfirmedAppointments(
	sprintDays: readonly StoredSprintDay[],
): SprintConfirmedAppointmentSummary[] {
	const results: SprintConfirmedAppointmentSummary[] = [];
	for (const day of sprintDays) {
		for (const task of day.plannedTasks) {
			if (
				task.appointment?.confirmed &&
				(task.taskType === "peer_interview" ||
					task.taskType === "peer_interviewer" ||
					task.taskType === "mentor_interview")
			) {
				results.push({
					id: task.appointment.bookingId,
					calendarDate: day.calendarDate,
					taskType:
						task.taskType === "mentor_interview"
							? "mentor_interview"
							: "peer_interview",
					title: task.title,
					scheduledTimeLabel: task.appointment.scheduledTimeLabel,
					partnerOrMentorName: task.appointment.partnerOrMentorName,
				});
			}
		}
	}
	return results.sort((a, b) => a.calendarDate.localeCompare(b.calendarDate));
}

export const defaultStudyScheduleFromDays = (
	days: readonly number[],
): StudySchedule => {
	const allWeekend = days.every((d) => d >= 5);
	if (allWeekend) return "weekends";
	const allWeekday = days.every((d) => d <= 5);
	if (allWeekday) return "weekday_evenings";
	return "flexible";
};

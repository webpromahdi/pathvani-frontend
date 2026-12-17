import type { CareerTrack } from "@/api/contracts/career-track";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type {
	Enrollment,
	IntakeProfile,
	PreparationPace,
	StudySchedule,
	WeeklyHours,
} from "@/api/contracts/learner/enrollment";
import type {
	PauseCalendarItem,
	PauseQuotaSummary,
	PlannedTaskItem,
	PreparationScoringSummary,
	SprintDayView,
	SprintPersonalizationSummary,
	SprintWeekSummaryMetrics,
	StoredSprintDay,
	StreakComputationResult,
} from "@/api/contracts/learner/sprint";
import {
	addCalendarDays,
	computeSprintWeekNumber,
	type DhakaWeekBounds,
	diffCalendarDays,
	getDayNameFromIsoWeekday,
	getDhakaWeekBoundsForDate,
	getIsoDayOfWeek,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { hasActivePaidPass, isPassExpired } from "@/lib/learner-stage";
import {
	pauseLimitsConfig,
	scoringConfig,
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
	5: [1, 2, 3, 4, 5],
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

export function resolvePreferredPace(
	intake: IntakeProfile | null,
): PreparationPace {
	if (intake?.preferredPace) return intake.preferredPace;
	if (intake?.weeklyHours === "under_5") return "relaxed";
	if (intake?.weeklyHours === "15_plus") return "intensive";
	return "standard";
}

export function resolvePreferredStudyDays(
	intake: IntakeProfile | null,
	override?: readonly number[],
): number[] {
	if (override && override.length > 0) {
		return Array.from(new Set(override)).sort((a, b) => a - b);
	}
	if (intake?.preferredStudyDays && intake.preferredStudyDays.length > 0) {
		return Array.from(new Set(intake.preferredStudyDays)).sort((a, b) => a - b);
	}
	if (intake?.weeklyStudyDays) {
		const clamped = Math.min(
			7,
			Math.max(1, Math.round(intake.weeklyStudyDays)),
		);
		return [...(DEFAULT_STUDY_WEEKDAYS[clamped] ?? [1, 2, 3, 4, 5])];
	}
	if (intake?.preferredSchedule === "weekends") {
		return [5, 6, 7];
	}
	if (intake?.weeklyHours === "under_5") return [1, 3, 5];
	if (intake?.weeklyHours === "5_10") return [1, 2, 4, 6];
	if (intake?.weeklyHours === "15_plus") return [1, 2, 3, 4, 5, 6];
	return [1, 2, 3, 4, 5];
}

export function formatSprintDayView(day: StoredSprintDay): SprintDayView {
	const isoDow = getIsoDayOfWeek(day.calendarDate);
	const completedTasksCount = day.plannedTasks.filter(
		(t) => t.completed,
	).length;
	const plannedMinutes = day.plannedTasks.reduce(
		(sum, task) => sum + task.estimatedMinutes,
		0,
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
		plannedTasks: day.plannedTasks,
		completedTasksCount,
		totalTasksCount: day.plannedTasks.length,
		plannedMinutes,
		focusedMinutes: day.focusedMinutes,
		isActiveDay: isSprintDayActive(day),
		persisted: true,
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
		focusedMinutes: 0,
		isActiveDay: false,
		persisted: false,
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

function getDailyTaskTarget(
	pace: PreparationPace,
	weeklyHours: WeeklyHours,
): number {
	if (pace === "relaxed") return 1;
	if (pace === "intensive" || weeklyHours === "15_plus") return 3;
	return 2;
}

export interface BuildWeeklyPlanDraftParams {
	enrollment: Enrollment;
	track: CareerTrack;
	report: SkillGapReport | null;
	weekBounds: DhakaWeekBounds;
	preferredStudyDays: readonly number[];
	preferredPace: PreparationPace;
	lockedDates: ReadonlySet<string>;
}

export interface WeeklyPlanDraft {
	days: Array<{
		calendarDate: string;
		sprintWeekNumber: number;
		dayType: "planned" | "rest";
		plannedTasks: PlannedTaskItem[];
	}>;
	personalization: SprintPersonalizationSummary;
}

/**
 * Deterministic mock Sprint planner aligned with backend `buildWeeklySprintPlan`.
 * Uses Career Track, Skill-Gap Report weak skills/concepts, and learner schedule preferences.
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
		lockedDates,
	} = params;

	const weeklyHours: WeeklyHours =
		enrollment.intakeProfile?.weeklyHours ??
		deriveWeeklyHoursFromPace(preferredPace);
	const studyWeekdaySet = new Set(preferredStudyDays);
	const targetTasksPerDay = getDailyTaskTarget(preferredPace, weeklyHours);
	const prefersShortSessions =
		enrollment.intakeProfile?.preparationPreferences.includes(
			"Short daily sessions",
		) ?? false;
	const missionMinutes = prefersShortSessions
		? 20
		: preferredPace === "intensive"
			? 35
			: 25;

	// Rank skills by weakness (lowest diagnostic estimate first)
	const prioritizedSkills = report
		? [...report.skills].sort((a, b) => {
				const aScore = a.estimate ?? 40;
				const bScore = b.estimate ?? 40;
				return aScore - bScore || a.skillName.localeCompare(b.skillName);
			})
		: track.curriculum.map((group) => ({
				skillId: group.id,
				skillName: group.skill,
				estimate: null,
				proficiency: "not_assessed" as const,
				strengths: [],
				improvementAreas: [],
				concepts: [],
			}));

	const weakConcepts = report?.weakConcepts ?? [];
	const priorities = report?.priorities ?? [];

	const tasksByDate = new Map<string, PlannedTaskItem[]>();
	const plannedDates: string[] = [];

	for (const dateStr of weekBounds.calendarDates) {
		tasksByDate.set(dateStr, []);
		const isoDow = getIsoDayOfWeek(dateStr);
		if (studyWeekdaySet.has(isoDow) && !lockedDates.has(dateStr)) {
			plannedDates.push(dateStr);
		}
	}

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

	// 1. Mandatory Chapter Checkpoint on the final study day of the week (never bypassed)
	if (plannedDates.length > 0) {
		const checkpointSkill =
			prioritizedSkills[(weekSeed - 1) % Math.max(1, prioritizedSkills.length)];
		const matchedCheckpoint =
			checkpointMissions.find((m) => m.skillId === checkpointSkill?.skillId) ??
			checkpointMissions[
				(weekSeed - 1) % Math.max(1, checkpointMissions.length)
			];
		const checkpointDate = plannedDates[plannedDates.length - 1];
		if (checkpointDate) {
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
				estimatedMinutes: matchedCheckpoint?.estimatedMinutes ?? 8,
				referenceId: matchedCheckpoint?.id,
				completed: false,
				availableInCurrentPhase: Boolean(matchedCheckpoint),
			});
		}
	}

	// 2. Professional Mock Interview ONLY if learner already unlocked eligibility gate
	const proUnlocked =
		Boolean(enrollment.mockInterviewUnlocked) && hasActivePaidPass(enrollment);
	if (plannedDates.length > 0 && proUnlocked) {
		const targetIdx = Math.max(0, Math.floor((plannedDates.length - 1) * 0.6));
		const proDate = plannedDates[targetIdx];
		if (proDate) {
			tasksByDate.get(proDate)?.push({
				id: nextTaskId(proDate),
				taskType: "mentor_interview",
				title: `Weekly Professional Mock Interview (${track.title})`,
				skillName: track.title,
				conceptLabel: "10-minute mentor assessment",
				estimatedMinutes: 10,
				completed: false,
				availableInCurrentPhase: false,
				availabilityNote:
					"Professional Mock Interview booking opens in a later phase.",
			});
		}
	}

	// 3. Illustrative Peer Mock Interview on standard/intensive schedules with >= 4 study days
	if (plannedDates.length >= 4 && preferredPace !== "relaxed") {
		const peerIdx = Math.min(
			plannedDates.length - 2,
			Math.max(1, Math.floor(plannedDates.length / 2)),
		);
		const peerDate = plannedDates[peerIdx];
		if (peerDate) {
			tasksByDate.get(peerDate)?.push({
				id: nextTaskId(peerDate),
				taskType: "peer_interview",
				title: `Peer Mock Interview practice (${track.title})`,
				skillName: prioritizedSkills[0]?.skillName ?? track.title,
				conceptLabel: "1-on-1 Squad / Batch practice",
				estimatedMinutes: 30,
				completed: false,
				availableInCurrentPhase: false,
				availabilityNote:
					"Squad Rooms and Peer Mock Interviews open in a later phase.",
			});
		}
	}

	// 4. Targeted Reviews driven by diagnostic weak concepts
	const reviewBudget =
		preferredPace === "intensive"
			? Math.min(3, plannedDates.length)
			: preferredPace === "standard"
				? Math.min(2, plannedDates.length)
				: plannedDates.length >= 3
					? 1
					: 0;

	let reviewCursor = 0;
	for (let slot = 0; slot < reviewBudget; slot += 1) {
		const targetDate = [...plannedDates].sort(
			(a, b) =>
				(tasksByDate.get(a)?.length ?? 0) - (tasksByDate.get(b)?.length ?? 0),
		)[0];
		if (!targetDate) break;

		const priority = priorities[reviewCursor % Math.max(1, priorities.length)];
		const relatedSkill =
			prioritizedSkills.find((s) => s.skillId === priority?.skillId) ??
			prioritizedSkills[reviewCursor % Math.max(1, prioritizedSkills.length)];
		const reviewMission =
			standardMissions.find((m) => m.skillId === relatedSkill?.skillId) ??
			standardMissions[
				(reviewCursor + weekSeed - 1) % Math.max(1, standardMissions.length)
			];
		reviewCursor += 1;

		tasksByDate.get(targetDate)?.push({
			id: nextTaskId(targetDate),
			taskType: "targeted_review",
			title: reviewMission
				? `Targeted Review: ${reviewMission.conceptName}`
				: `Targeted Review: ${relatedSkill?.skillName ?? "Core concepts"}`,
			skillName:
				reviewMission?.skillName ?? relatedSkill?.skillName ?? track.title,
			conceptLabel: reviewMission?.chapterTitle,
			estimatedMinutes: reviewMission?.estimatedMinutes ?? 8,
			referenceId: reviewMission?.id,
			completed: false,
			availableInCurrentPhase: true,
		});
	}

	// 5. Fill each planned day with Daily Quest (standard/intensive) and Quest Missions for weak skills
	let skillCursor = weekSeed - 1;

	for (let dayIdx = 0; dayIdx < plannedDates.length; dayIdx += 1) {
		const dateStr = plannedDates[dayIdx];
		if (!dateStr) continue;
		const bucket = tasksByDate.get(dateStr) ?? [];

		const makeQuestMission = (): PlannedTaskItem => {
			const skill =
				prioritizedSkills[skillCursor % Math.max(1, prioritizedSkills.length)];
			const skillPool = standardMissions.filter(
				(m) => m.skillId === skill?.skillId,
			);
			const chosenMission =
				skillPool[skillCursor % Math.max(1, skillPool.length)] ??
				standardMissions[skillCursor % Math.max(1, standardMissions.length)];
			skillCursor += 1;

			return {
				id: nextTaskId(dateStr),
				taskType: "quest_mission",
				title:
					chosenMission?.title ??
					`Core Concept Mission: ${skill?.skillName ?? track.title}`,
				skillName: chosenMission?.skillName ?? skill?.skillName ?? track.title,
				conceptLabel: chosenMission?.conceptName,
				estimatedMinutes: chosenMission?.estimatedMinutes ?? missionMinutes,
				referenceId: chosenMission?.id,
				completed: false,
				availableInCurrentPhase: Boolean(chosenMission),
			};
		};

		if (bucket.length === 0) {
			bucket.push(makeQuestMission());
		}

		const hasDailyQuest = bucket.some((t) => t.taskType === "daily_quest");
		if (
			!hasDailyQuest &&
			preferredPace !== "relaxed" &&
			bucket.length < targetTasksPerDay
		) {
			const dqMission = getDailyQuestForBatchAndDate(
				track.slug,
				enrollment.batchId,
				dateStr,
			);
			bucket.unshift({
				id: nextTaskId(dateStr),
				taskType: "daily_quest",
				title: dqMission.title,
				skillName: dqMission.skillName,
				conceptLabel: "5-minute Batch daily challenge",
				estimatedMinutes: dqMission.estimatedMinutes,
				referenceId: dqMission.id,
				completed: false,
				availableInCurrentPhase: true,
			});
		}

		while (bucket.length < targetTasksPerDay) {
			bucket.push(makeQuestMission());
		}

		tasksByDate.set(dateStr, bucket);
	}

	const plannedSet = new Set(plannedDates);
	const days = weekBounds.calendarDates.map((calendarDate) => {
		const tasks = tasksByDate.get(calendarDate) ?? [];
		return {
			calendarDate,
			sprintWeekNumber: computeSprintWeekNumber(enrollment, calendarDate),
			dayType:
				plannedSet.has(calendarDate) || tasks.length > 0
					? ("planned" as const)
					: ("rest" as const),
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
		priorityWeakSkills: prioritizedSkills.slice(0, 4).map((s) => ({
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

	return { days, personalization };
}

export function buildPersonalizationSummary(params: {
	enrollment: Enrollment;
	track: CareerTrack;
	report: SkillGapReport | null;
}): SprintPersonalizationSummary {
	const { enrollment, track, report } = params;
	const preferredStudyDays = resolvePreferredStudyDays(
		enrollment.intakeProfile,
	);
	const preferredPace = resolvePreferredPace(enrollment.intakeProfile);
	const weeklyHours =
		enrollment.intakeProfile?.weeklyHours ??
		deriveWeeklyHoursFromPace(preferredPace);
	const prioritizedSkills = report
		? [...report.skills].sort((a, b) => (a.estimate ?? 40) - (b.estimate ?? 40))
		: [];

	return {
		careerTrack: { slug: track.slug, name: track.title },
		diagnosticCompleted: Boolean(report),
		diagnosticWeakConcepts: (report?.weakConcepts ?? []).slice(0, 5),
		diagnosticPriorities: (report?.priorities ?? [])
			.slice(0, 4)
			.map((p) => p.title),
		priorityWeakSkills: prioritizedSkills.slice(0, 4).map((s) => ({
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
			Boolean(enrollment.mockInterviewUnlocked) &&
			hasActivePaidPass(enrollment),
	};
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

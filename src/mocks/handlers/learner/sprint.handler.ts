import type {
	Enrollment,
	IntakeProfile,
	PreparationPace,
	SprintPreparationGoal,
} from "@/api/contracts/learner/enrollment";
import type {
	CancelSelfPauseResult,
	DeclareSelfPauseInput,
	DeclareSelfPauseResult,
	ExtendedPauseRequestView,
	GenerateSprintInput,
	PendingScheduleChange,
	PlannedTaskItem,
	PreparationActivityRecord,
	RecordPreparationActivityInput,
	RecordPreparationActivityResult,
	RequestExtendedPauseInput,
	ResumePreparationResult,
	ScheduleConflictNotice,
	SprintWeekResponse,
	StoredPauseRecord,
	StoredSprintDay,
	SubmitExtendedPauseResult,
	UpdateSprintScheduleInput,
	UpdateSprintScheduleResult,
} from "@/api/contracts/learner/sprint";
import {
	addCalendarDays,
	computeSprintWeekNumber,
	type DhakaWeekBounds,
	diffCalendarDays,
	enumerateCalendarDates,
	getDhakaWeekBoundsForDate,
	getDhakaWeekBoundsForWeekNumber,
	getIsoDayOfWeek,
	getMondayOfWeek,
	isValidCalendarDate,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { hasActivePaidPass, isPassExpired } from "@/lib/learner-stage";
import {
	pauseLimitsConfig,
	scoringConfig,
	sprintPolicyConfig,
} from "@/mocks/config/policy-defaults";
import { refreshReviewQueueStatuses } from "@/mocks/engines/review-queue-engine";
import {
	buildScoringConfiguration,
	computeFullScoringEvaluation,
} from "@/mocks/engines/scoring-engine";
import { findTrack, requireEnrollment } from "@/mocks/engines/shared";
import {
	buildDeterministicWeeklyPlan,
	buildPauseOverview,
	buildPauseQuotaSummary,
	buildPersonalizationSummary,
	buildPreparationScoringSummary,
	buildUnpersistedDayPlaceholder,
	buildWhyThisSprint,
	computeEnrollmentStreak,
	computeMaxContiguousRunTouchingDates,
	computeSprintWeekMetrics,
	computeTotalWeeklyMinutes,
	countAffectedPreparationDays,
	defaultStudyScheduleFromDays,
	deriveDaySummary,
	deriveWeeklyHoursFromMinutes,
	extractConfirmedAppointments,
	formatPauseRecordView,
	formatSprintDayView,
	getEffectiveMinutesForWeekday,
	isSprintDayActive,
	resolveDailyMinutes,
	resolvePreferredPace,
	resolvePreferredStudyDays,
	resolvePreparationGoal,
	sanitizeDailyMinuteOverrides,
} from "@/mocks/engines/sprint-engine";
import { apiFail, mockApi } from "@/mocks/runtime";
import {
	type LearnerRecord,
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

const EXTENDED_PAUSE_POLICY_NOTICE =
	"Your extended pause request is pending Platform Admin review. Pending requests do not exclude days from Consistency or suspend freshness decay until approved. Approved pauses never extend the 3-Month Pass expiry date.";

export function getEffectiveSprintNow(record: LearnerRecord): Date {
	if (record.mockReferenceNowIso) {
		const parsed = new Date(record.mockReferenceNowIso);
		if (!Number.isNaN(parsed.getTime())) return parsed;
	}
	return new Date();
}

function validateScheduleInputs(params: {
	preferredStudyDays?: number[];
	dailyMinutes?: number;
	dailyMinuteOverrides?: Partial<Record<number, number>>;
	preparationGoal?: SprintPreparationGoal;
	upcomingInterviewDate?: string | null;
	todayDhaka: string;
}) {
	if (params.preferredStudyDays !== undefined) {
		if (
			params.preferredStudyDays.length < 1 ||
			params.preferredStudyDays.length > 7 ||
			params.preferredStudyDays.some(
				(d) => !Number.isInteger(d) || d < 1 || d > 7,
			)
		) {
			apiFail(
				"VALIDATION_ERROR",
				"Select between 1 and 7 valid preparation days per week.",
			);
		}
	}

	if (params.dailyMinutes !== undefined) {
		if (
			!Number.isInteger(params.dailyMinutes) ||
			params.dailyMinutes < sprintPolicyConfig.minDailyMinutes ||
			params.dailyMinutes > sprintPolicyConfig.maxDailyMinutes
		) {
			apiFail(
				"VALIDATION_ERROR",
				`Daily preparation time must be a whole number between ${sprintPolicyConfig.minDailyMinutes} and ${sprintPolicyConfig.maxDailyMinutes} minutes.`,
			);
		}
	}

	if (params.dailyMinuteOverrides) {
		const selectedSet = params.preferredStudyDays
			? new Set(params.preferredStudyDays)
			: null;
		for (const [key, val] of Object.entries(params.dailyMinuteOverrides)) {
			const dayNum = Number(key);
			if (selectedSet && !selectedSet.has(dayNum)) continue;
			if (val === undefined) continue;
			if (
				!Number.isInteger(val) ||
				val < sprintPolicyConfig.minDailyMinutes ||
				val > sprintPolicyConfig.maxDailyMinutes
			) {
				apiFail(
					"VALIDATION_ERROR",
					`Custom day duration must be a whole number between ${sprintPolicyConfig.minDailyMinutes} and ${sprintPolicyConfig.maxDailyMinutes} minutes.`,
				);
			}
		}
	}

	if (
		params.preparationGoal === "upcoming_interview" &&
		params.upcomingInterviewDate
	) {
		if (!isValidCalendarDate(params.upcomingInterviewDate)) {
			apiFail("VALIDATION_ERROR", "Select a valid upcoming interview date.");
		}
		if (params.upcomingInterviewDate < params.todayDhaka) {
			apiFail(
				"VALIDATION_ERROR",
				"Upcoming interview date cannot be in the past.",
			);
		}
	}
}

function findNextAvailablePreparationDate(params: {
	todayDhaka: string;
	preferredStudyDays: readonly number[];
	sprintDays: readonly StoredSprintDay[];
	passExpiryDate: string | null;
}): string | null {
	const studySet = new Set(params.preferredStudyDays);
	const dayByDate = new Map(params.sprintDays.map((d) => [d.calendarDate, d]));

	for (let offset = 1; offset <= 45; offset += 1) {
		const candidate = addCalendarDays(params.todayDhaka, offset);
		if (params.passExpiryDate && candidate > params.passExpiryDate) {
			return null;
		}
		const existing = dayByDate.get(candidate);
		if (existing) {
			if (
				existing.dayType === "planned" &&
				existing.plannedTasks.some((t) => !t.completed)
			) {
				return candidate;
			}
			continue;
		}
		if (studySet.has(getIsoDayOfWeek(candidate))) {
			return candidate;
		}
	}
	return null;
}

function assembleSprintWeek(params: {
	record: LearnerRecord;
	weekBounds: DhakaWeekBounds;
	asOfDate: Date;
	generationMeta?: SprintWeekResponse["generationMeta"];
}): SprintWeekResponse {
	const { record, weekBounds, asOfDate, generationMeta } = params;
	const enrollment = requireEnrollment(record);
	const track = findTrack(enrollment.careerTrackSlug);
	const todayDhaka = toDhakaDateString(asOfDate);

	const inProgressMissionIds = new Set(
		record.missionAttempts
			.filter((a) => a.status === "in_progress")
			.map((a) => a.missionId),
	);

	const dayByDate = new Map<string, StoredSprintDay>(
		record.sprintDays.map((day) => [day.calendarDate, day]),
	);

	const days = weekBounds.calendarDates.map((dateStr) => {
		const persisted = dayByDate.get(dateStr);
		if (persisted) {
			return formatSprintDayView(persisted, todayDhaka, inProgressMissionIds);
		}
		return buildUnpersistedDayPlaceholder(
			dateStr,
			computeSprintWeekNumber(enrollment, dateStr),
		);
	});

	const metrics = computeSprintWeekMetrics(days);
	const streak = computeEnrollmentStreak({
		enrollment,
		sprintDaysList: record.sprintDays,
		asOfDate,
	});
	const pauseQuotas = buildPauseQuotaSummary({
		enrollment,
		sprintDaysList: record.sprintDays,
		asOfDate,
	});
	const refreshedReviews = refreshReviewQueueStatuses(
		record.reviewQueue,
		todayDhaka,
	);
	const baseScoringSummary = buildPreparationScoringSummary({
		enrollment,
		sprintDaysList: record.sprintDays,
		weekMetrics: metrics,
		streak,
		asOfDate,
	});
	const fullScoring = computeFullScoringEvaluation({
		enrollment,
		sprintDays: record.sprintDays,
		missionAttempts: record.missionAttempts,
		scoreLedger: record.scoreLedger,
		reviewQueue: refreshedReviews,
		xpEvents: record.xpEvents,
		persistedAchievements: record.persistedAchievements,
		dailyHistory: record.dailyScoreHistory,
		scoringConfigMode: record.scoringConfigMode,
		asOfDate,
	});
	const scoringSummary = {
		...baseScoringSummary,
		consistencyPercent:
			fullScoring.readiness.consistency.plannedDaysCount > 0 ||
			fullScoring.readiness.consistency.activeDaysInWindowCount > 0
				? fullScoring.readiness.consistency.consistencyScore
				: baseScoringSummary.consistencyPercent,
		masteryPercent:
			fullScoring.readiness.mastery.assessedSkillsCount > 0
				? fullScoring.readiness.mastery.overallMastery
				: null,
		xpTotal: fullScoring.readiness.xpAndEngagement.xpTotal,
		preMentorScore:
			fullScoring.readiness.mastery.assessedSkillsCount > 0 ||
			fullScoring.readiness.consistency.totalLifetimeActiveDays > 0
				? {
						value: fullScoring.readiness.scores.preMentorScore,
						max: 60 as const,
						evidence: `${fullScoring.readiness.config.label} · Mastery ${fullScoring.readiness.mastery.overallMastery.toFixed(0)}% & Consistency ${fullScoring.readiness.consistency.consistencyScore.toFixed(0)}%.`,
					}
				: null,
		readinessScore: fullScoring.readiness.scores.isCompleteReadinessScore
			? fullScoring.readiness.scores.readinessScore
			: null,
	};

	const activePaidPass = hasActivePaidPass(enrollment, asOfDate);
	const mockGate = fullScoring.readiness.gates.mockInterviewGate;
	const proInterviewEligible =
		activePaidPass &&
		mockGate.scoreThresholdMet &&
		mockGate.checkpointsMet &&
		mockGate.hasActivePaidPass;

	const personalization = buildPersonalizationSummary({
		enrollment,
		track,
		report: record.report,
		proInterviewUnlocked: proInterviewEligible,
	});

	const preferredStudyDays = resolvePreferredStudyDays(
		enrollment.intakeProfile,
	);
	const preferredPace = resolvePreferredPace(enrollment.intakeProfile);
	const dailyMinutes = resolveDailyMinutes(enrollment.intakeProfile);
	const dailyMinuteOverrides = sanitizeDailyMinuteOverrides(
		preferredStudyDays,
		enrollment.intakeProfile?.dailyMinuteOverrides,
	);
	const totalWeeklyMinutes = computeTotalWeeklyMinutes(
		preferredStudyDays,
		dailyMinutes,
		dailyMinuteOverrides,
	);
	const weeklyHours =
		enrollment.intakeProfile?.weeklyHours ??
		deriveWeeklyHoursFromMinutes(totalWeeklyMinutes);
	const preferredSchedule =
		enrollment.intakeProfile?.preferredSchedule ??
		defaultStudyScheduleFromDays(preferredStudyDays);
	const preparationGoal = resolvePreparationGoal(enrollment.intakeProfile);
	const upcomingInterviewDate =
		preparationGoal === "upcoming_interview"
			? (enrollment.intakeProfile?.upcomingInterviewDate ?? null)
			: null;

	const availableWeekNumbers = Array.from(
		new Set(record.sprintDays.map((day) => day.sprintWeekNumber)),
	).sort((a, b) => a - b);

	const currentWeekNumber = computeSprintWeekNumber(enrollment, todayDhaka);
	const expiryWeekNumber = enrollment.passExpiresAt
		? computeSprintWeekNumber(
				enrollment,
				toDhakaDateString(enrollment.passExpiresAt),
			)
		: currentWeekNumber;
	const highestExisting =
		availableWeekNumbers[availableWeekNumbers.length - 1] ?? 1;
	const maxNavigableWeek = activePaidPass
		? Math.max(
				currentWeekNumber + 1,
				highestExisting,
				Math.min(expiryWeekNumber, currentWeekNumber + 2),
			)
		: Math.max(1, highestExisting);

	const isCurrentWeek =
		todayDhaka >= weekBounds.weekStartDate &&
		todayDhaka <= weekBounds.weekEndDate;

	const pauseOverview = buildPauseOverview({
		enrollment,
		sprintDays: record.sprintDays,
		pauseRecords: record.pauseRecords ?? [],
		extendedPauseRequests: record.extendedPauseRequests,
		todayDhaka,
		hasActivePass: activePaidPass,
	});

	const whyThisSprint = buildWhyThisSprint({
		track,
		report: record.report,
		reviewQueue: refreshedReviews,
		missionAttempts: record.missionAttempts,
		interviewFeedback: record.interviewFeedback ?? [],
		focusOverride: record.sprintWhyFocusOverride,
	});

	const confirmedAppointments = extractConfirmedAppointments(record.sprintDays);
	const proBookedThisWeek = days.some((d) =>
		d.plannedTasks.some(
			(t) =>
				t.taskType === "mentor_interview" && Boolean(t.appointment?.confirmed),
		),
	);

	const passExpiryDate = enrollment.passExpiresAt
		? toDhakaDateString(enrollment.passExpiresAt)
		: null;

	const nextAvailablePreparationDate = findNextAvailablePreparationDate({
		todayDhaka,
		preferredStudyDays,
		sprintDays: record.sprintDays,
		passExpiryDate,
	});

	const setupCompleted = Boolean(
		record.sprintSetupCompleted || record.sprintDays.length > 0,
	);

	return {
		enrollmentId: enrollment.id,
		userId: enrollment.learnerId,
		careerTrackSlug: track.slug,
		careerTrackName: track.title,
		timezone: "Asia/Dhaka",
		todayDate: todayDhaka,
		hasGeneratedPlan: record.sprintDays.length > 0,
		setupCompleted,
		hasPersistedDaysInWeek: days.some((d) => d.persisted),
		availableWeekNumbers,
		maxNavigableWeek,
		week: {
			sprintWeekNumber: weekBounds.sprintWeekNumber,
			weekStartDate: weekBounds.weekStartDate,
			weekEndDate: weekBounds.weekEndDate,
			isCurrentWeek,
		},
		schedulePreferences: {
			weeklyStudyDays: preferredStudyDays.length,
			preferredStudyDays,
			dailyMinutes,
			dailyMinuteOverrides,
			totalWeeklyMinutes,
			preferredPace,
			weeklyHours,
			preferredSchedule,
			preparationPreferences:
				enrollment.intakeProfile?.preparationPreferences ?? [],
			preparationGoal,
			upcomingInterviewDate,
			goals: enrollment.intakeProfile?.goals ?? null,
		},
		pendingNextWeekSchedule: record.pendingNextWeekSchedule ?? null,
		accessState: {
			accessTier: enrollment.accessTier,
			status: isPassExpired(enrollment, asOfDate)
				? "expired"
				: enrollment.status,
			hasActivePaidPass: activePaidPass,
			isPassExpired: isPassExpired(enrollment, asOfDate),
			passStartedAt: enrollment.passStartedAt,
			passExpiresAt: enrollment.passExpiresAt,
			mockInterviewUnlocked: proInterviewEligible,
			diagnosticCompleted:
				record.attempt?.status === "submitted" && Boolean(record.report),
		},
		streak,
		activeDayMinMinutes: scoringConfig.activeDayMinMinutes,
		metrics,
		scoringSummary,
		days,
		pauseQuotas,
		pauseOverview,
		personalization,
		whyThisSprint,
		interviewEligibility: {
			canIncludePeerInterview: activePaidPass,
			canIncludeProInterview: proInterviewEligible,
			preMentorScoreUnrounded: mockGate.preMentorScoreUnrounded,
			requiredPreMentorScore: mockGate.requiredPreMentorScore,
			requiredCheckpointsPassed: mockGate.requiredCheckpointsPassed,
			requiredCheckpointsTotal: mockGate.requiredCheckpointsTotal,
			proInterviewBookedThisWeek: proBookedThisWeek,
		},
		confirmedAppointments,
		nextAvailablePreparationDate,
		aiCoachAdjustmentHook: {
			available: false,
			lastAdjustedAt: null,
			note: "AI Coach schedule adjustment hooks connect in an upcoming phase.",
		},
		devViewHint: record.devFlags.sprintViewHint ?? null,
		...(generationMeta ? { generationMeta } : {}),
	};
}

function mergeScheduleIntoIntake(
	existing: IntakeProfile | null,
	input: {
		preferredStudyDays?: number[];
		weeklyStudyDays?: number;
		dailyMinutes?: number;
		dailyMinuteOverrides?: Partial<Record<number, number>>;
		preferredPace?: IntakeProfile["preferredPace"];
		weeklyHours?: IntakeProfile["weeklyHours"];
		preferredSchedule?: IntakeProfile["preferredSchedule"];
		preparationPreferences?: string[];
		preparationGoal?: SprintPreparationGoal;
		upcomingInterviewDate?: string | null;
		goals?: string | null;
	},
): IntakeProfile {
	const base: IntakeProfile = existing ?? {
		educationLevel: "bachelors",
		currentStatus: "recent_graduate",
		technicalSkills: [],
		weeklyHours: "5_10",
		preferredSchedule: "weekday_evenings",
		preparationPreferences: [],
	};

	const nextPreferredDays =
		input.preferredStudyDays !== undefined
			? Array.from(new Set(input.preferredStudyDays)).sort((a, b) => a - b)
			: resolvePreferredStudyDays(base);

	const nextWeeklyStudyDays = input.weeklyStudyDays ?? nextPreferredDays.length;
	const nextPace = input.preferredPace ?? resolvePreferredPace(base);
	const nextDailyMinutes = resolveDailyMinutes(base, input.dailyMinutes);
	const nextOverrides = sanitizeDailyMinuteOverrides(
		nextPreferredDays,
		input.dailyMinuteOverrides !== undefined
			? input.dailyMinuteOverrides
			: base.dailyMinuteOverrides,
	);
	const totalWeeklyMinutes = computeTotalWeeklyMinutes(
		nextPreferredDays,
		nextDailyMinutes,
		nextOverrides,
	);
	const nextWeeklyHours =
		input.weeklyHours ?? deriveWeeklyHoursFromMinutes(totalWeeklyMinutes);
	const nextSchedule =
		input.preferredSchedule ??
		base.preferredSchedule ??
		defaultStudyScheduleFromDays(nextPreferredDays);
	const nextGoal = resolvePreparationGoal(base, input.preparationGoal);
	const nextInterviewDate =
		nextGoal === "upcoming_interview"
			? input.upcomingInterviewDate !== undefined
				? input.upcomingInterviewDate || null
				: (base.upcomingInterviewDate ?? null)
			: null;

	return {
		...base,
		weeklyStudyDays: nextWeeklyStudyDays,
		preferredStudyDays: nextPreferredDays,
		dailyMinutes: nextDailyMinutes,
		dailyMinuteOverrides: nextOverrides,
		preferredPace: nextPace,
		weeklyHours: nextWeeklyHours,
		preferredSchedule: nextSchedule,
		preparationPreferences:
			input.preparationPreferences ?? base.preparationPreferences,
		preparationGoal: nextGoal,
		upcomingInterviewDate: nextInterviewDate,
		goals:
			input.goals === null
				? undefined
				: input.goals !== undefined
					? input.goals.trim() || undefined
					: base.goals,
	};
}

function isEffectivePauseDay(day: StoredSprintDay): boolean {
	if (day.dayType === "exam_pause" || day.dayType === "holiday_pause") {
		return (
			day.pauseStatus === "self_declared" || day.pauseStatus === "approved"
		);
	}
	if (day.dayType === "extended_pause") {
		return day.pauseStatus === "approved";
	}
	if (day.dayType === "rest" && day.pauseStatus === "self_declared") {
		return true;
	}
	return false;
}

function applyWeeklyGenerationToRecord(params: {
	record: LearnerRecord;
	enrollment: Enrollment;
	weekBounds: DhakaWeekBounds;
	preferredStudyDays: readonly number[];
	dailyMinutes: number;
	dailyMinuteOverrides: Partial<Record<number, number>>;
	preferredPace: PreparationPace;
	preparationGoal: SprintPreparationGoal;
	upcomingInterviewDate: string | null;
	regenerate: boolean;
	asOfDate: Date;
	carryoverTasks?: readonly PlannedTaskItem[];
}): {
	nextSprintDays: StoredSprintDay[];
	generationMeta: NonNullable<SprintWeekResponse["generationMeta"]>;
	conflicts: ScheduleConflictNotice[];
} {
	const {
		record,
		enrollment,
		weekBounds,
		preferredStudyDays,
		dailyMinutes,
		dailyMinuteOverrides,
		preferredPace,
		preparationGoal,
		upcomingInterviewDate,
		regenerate,
		asOfDate,
		carryoverTasks = [],
	} = params;

	const todayDhaka = toDhakaDateString(asOfDate);
	const passExpiryDate = enrollment.passExpiresAt
		? toDhakaDateString(enrollment.passExpiresAt)
		: null;

	if (weekBounds.weekEndDate < todayDhaka) {
		apiFail(
			"SPRINT_WEEK_IN_PAST",
			`Sprint week ${weekBounds.weekStartDate} to ${weekBounds.weekEndDate} has already ended and cannot be generated retroactively.`,
		);
	}

	if (passExpiryDate && weekBounds.weekStartDate > passExpiryDate) {
		apiFail(
			"PASS_EXPIRES_BEFORE_SPRINT_WEEK",
			`Cannot generate a Sprint week starting on ${weekBounds.weekStartDate} because your 3-Month Pass expires on ${passExpiryDate}.`,
		);
	}

	const existingByDate = new Map<string, StoredSprintDay>(
		record.sprintDays.map((day) => [day.calendarDate, day]),
	);

	const lockedDates = new Set<string>();
	const preservedTasksByDate = new Map<string, PlannedTaskItem[]>();
	let proInterviewAlreadyInWeek = false;

	for (const dateStr of weekBounds.calendarDates) {
		const existing = existingByDate.get(dateStr);

		if (existing) {
			if (
				existing.plannedTasks.some((t) => t.taskType === "mentor_interview")
			) {
				proInterviewAlreadyInWeek = true;
			}
		}

		// Never create or modify past-dated tasks
		if (dateStr < todayDhaka) {
			lockedDates.add(dateStr);
			if (existing) {
				preservedTasksByDate.set(dateStr, existing.plannedTasks);
			}
			continue;
		}

		// Never generate past subscription expiry
		if (passExpiryDate && dateStr > passExpiryDate) {
			lockedDates.add(dateStr);
			if (existing) {
				preservedTasksByDate.set(dateStr, existing.plannedTasks);
			}
			continue;
		}

		if (existing) {
			// Effective pauses are always protected from regeneration
			if (isEffectivePauseDay(existing)) {
				lockedDates.add(dateStr);
				preservedTasksByDate.set(dateStr, existing.plannedTasks);
				continue;
			}

			if (!regenerate) {
				lockedDates.add(dateStr);
				preservedTasksByDate.set(dateStr, existing.plannedTasks);
				continue;
			}

			// Rebalancing an existing unlocked day: preserve completed tasks, in-progress drafts,
			// and confirmed interview appointments! Only unfinished flexible tasks are replanned.
			const mustKeep = existing.plannedTasks.filter(
				(task) =>
					task.completed ||
					task.status === "in_progress" ||
					Boolean(task.appointment?.confirmed),
			);

			// If all tasks on this day are already completed, keep the day completely locked
			const allDone =
				existing.plannedTasks.length > 0 &&
				existing.plannedTasks.every((t) => t.completed);
			if (allDone) {
				lockedDates.add(dateStr);
				preservedTasksByDate.set(dateStr, existing.plannedTasks);
				continue;
			}

			if (mustKeep.length > 0) {
				preservedTasksByDate.set(dateStr, mustKeep);
			}
		}
	}

	const refreshedReviews = refreshReviewQueueStatuses(
		record.reviewQueue,
		todayDhaka,
	);
	const fullScoring = computeFullScoringEvaluation({
		enrollment,
		sprintDays: record.sprintDays,
		missionAttempts: record.missionAttempts,
		scoreLedger: record.scoreLedger,
		reviewQueue: refreshedReviews,
		xpEvents: record.xpEvents,
		persistedAchievements: record.persistedAchievements,
		dailyHistory: record.dailyScoreHistory,
		scoringConfigMode: record.scoringConfigMode,
		asOfDate,
	});
	const mockGate = fullScoring.readiness.gates.mockInterviewGate;
	const proInterviewEligible =
		hasActivePaidPass(enrollment, asOfDate) &&
		mockGate.scoreThresholdMet &&
		mockGate.checkpointsMet &&
		mockGate.hasActivePaidPass;

	const track = findTrack(enrollment.careerTrackSlug);
	const draft = buildDeterministicWeeklyPlan({
		enrollment,
		track,
		report: record.report,
		weekBounds,
		preferredStudyDays,
		preferredPace,
		dailyMinutes,
		dailyMinuteOverrides,
		preparationGoal,
		upcomingInterviewDate,
		lockedDates,
		todayDate: todayDhaka,
		reviewQueue: refreshedReviews,
		missionAttempts: record.missionAttempts,
		interviewFeedback: record.interviewFeedback ?? [],
		proInterviewEligible,
		proInterviewAlreadyInWeek,
		carryoverTasks,
		preservedTasksByDate,
	});

	let createdDaysCount = 0;
	let updatedDaysCount = 0;
	let preservedDaysCount = 0;
	let skippedPastDaysCount = 0;
	let skippedPostExpiryDaysCount = 0;

	const updatedMap = new Map<string, StoredSprintDay>(existingByDate);

	for (const draftDay of draft.days) {
		const { calendarDate } = draftDay;
		const existing = updatedMap.get(calendarDate);

		if (calendarDate < todayDhaka) {
			if (existing) preservedDaysCount += 1;
			else skippedPastDaysCount += 1;
			continue;
		}

		if (passExpiryDate && calendarDate > passExpiryDate) {
			if (existing) preservedDaysCount += 1;
			else skippedPostExpiryDaysCount += 1;
			continue;
		}

		if (existing && lockedDates.has(calendarDate)) {
			preservedDaysCount += 1;
			continue;
		}

		if (existing) {
			// Preserve pending_approval pause status while rebalancing regular work
			const keepPendingPause =
				existing.dayType === "extended_pause" &&
				existing.pauseStatus === "pending_approval";

			updatedMap.set(calendarDate, {
				...existing,
				sprintWeekNumber: draftDay.sprintWeekNumber,
				dayType: keepPendingPause ? existing.dayType : draftDay.dayType,
				pauseStatus: keepPendingPause ? existing.pauseStatus : "none",
				pauseReviewRequestId: keepPendingPause
					? existing.pauseReviewRequestId
					: null,
				plannedBudgetMinutes: draftDay.plannedBudgetMinutes,
				daySummary: draftDay.daySummary,
				plannedTasks: draftDay.plannedTasks,
			});
			updatedDaysCount += 1;
		} else {
			updatedMap.set(calendarDate, {
				id: `sday_${enrollment.id}_${calendarDate}`,
				enrollmentId: enrollment.id,
				userId: enrollment.learnerId,
				calendarDate,
				sprintWeekNumber: draftDay.sprintWeekNumber,
				dayType: draftDay.dayType,
				pauseStatus: "none",
				pauseReviewRequestId: null,
				plannedBudgetMinutes: draftDay.plannedBudgetMinutes,
				daySummary: draftDay.daySummary,
				plannedTasks: draftDay.plannedTasks,
				focusedMinutes: 0,
				isActiveDay: false,
			});
			createdDaysCount += 1;
		}
	}

	const nextSprintDays = Array.from(updatedMap.values()).sort((a, b) =>
		a.calendarDate.localeCompare(b.calendarDate),
	);

	return {
		nextSprintDays,
		generationMeta: {
			createdDaysCount,
			updatedDaysCount,
			preservedDaysCount,
			skippedPastDaysCount,
			skippedPostExpiryDaysCount,
			regenerated: regenerate,
		},
		conflicts: draft.conflicts,
	};
}

/**
 * Automatic weekly rollover & pending next-week schedule promotion:
 * - If a pending next-week schedule has become effective, apply it to `intakeProfile`.
 * - If the learner already completed Sprint Setup, has an active pass, and the current
 *   Asia/Dhaka week has no persisted days yet, automatically generate the week without
 *   requiring Sprint Setup again!
 */
function ensureWeeklyRollover(
	userId: string,
	record: LearnerRecord,
	asOfDate: Date,
): LearnerRecord {
	const enrollment = record.enrollment;
	if (!enrollment || !hasActivePaidPass(enrollment, asOfDate)) {
		return record;
	}

	const todayDhaka = toDhakaDateString(asOfDate);
	const currentWeekBounds = getDhakaWeekBoundsForDate(enrollment, todayDhaka);
	const passExpiryDate = enrollment.passExpiresAt
		? toDhakaDateString(enrollment.passExpiresAt)
		: null;

	let working = record;
	let dirty = false;

	// 1. Promote pending next-week schedule once its effective week arrives
	const pending = working.pendingNextWeekSchedule;
	if (
		pending &&
		pending.effectiveWeekStartDate <= currentWeekBounds.weekStartDate
	) {
		const promotedProfile = mergeScheduleIntoIntake(
			working.enrollment!.intakeProfile,
			{
				preferredStudyDays: pending.preferredStudyDays,
				dailyMinutes: pending.dailyMinutes,
				dailyMinuteOverrides: pending.dailyMinuteOverrides,
				preferredPace: pending.preferredPace,
				preparationGoal: pending.preparationGoal,
				upcomingInterviewDate: pending.upcomingInterviewDate,
			},
		);
		working = {
			...working,
			enrollment: {
				...working.enrollment!,
				intakeProfile: promotedProfile,
			},
			pendingNextWeekSchedule: null,
		};
		dirty = true;
	}

	// 2. Automatically generate current week if setup is already completed and current week is empty
	const setupDone = Boolean(
		working.sprintSetupCompleted || working.sprintDays.length > 0,
	);
	const hasCurrentWeekDays = working.sprintDays.some((d) =>
		currentWeekBounds.calendarDates.includes(d.calendarDate),
	);

	if (
		setupDone &&
		!hasCurrentWeekDays &&
		(!passExpiryDate || currentWeekBounds.weekStartDate <= passExpiryDate)
	) {
		const activeEnrollment = working.enrollment!;
		const preferredStudyDays = resolvePreferredStudyDays(
			activeEnrollment.intakeProfile,
		);
		const dailyMinutes = resolveDailyMinutes(activeEnrollment.intakeProfile);
		const dailyMinuteOverrides = sanitizeDailyMinuteOverrides(
			preferredStudyDays,
			activeEnrollment.intakeProfile?.dailyMinuteOverrides,
		);
		const preferredPace = resolvePreferredPace(activeEnrollment.intakeProfile);
		const preparationGoal = resolvePreparationGoal(
			activeEnrollment.intakeProfile,
		);
		const upcomingInterviewDate =
			activeEnrollment.intakeProfile?.upcomingInterviewDate ?? null;

		// Carry over high-priority incomplete non-Daily-Quest tasks from the immediately preceding week
		const prevWeekStart = addCalendarDays(currentWeekBounds.weekStartDate, -7);
		const prevWeekEnd = addCalendarDays(currentWeekBounds.weekStartDate, -1);
		const carryoverTasks = working.sprintDays
			.filter(
				(d) =>
					d.calendarDate >= prevWeekStart &&
					d.calendarDate <= prevWeekEnd &&
					d.dayType === "planned",
			)
			.flatMap((d) => d.plannedTasks)
			.filter(
				(t) =>
					!t.completed &&
					t.taskType !== "daily_quest" &&
					t.taskType !== "peer_interview" &&
					t.taskType !== "peer_interviewer" &&
					t.taskType !== "mentor_interview",
			)
			.slice(0, 2);

		const generated = applyWeeklyGenerationToRecord({
			record: working,
			enrollment: activeEnrollment,
			weekBounds: currentWeekBounds,
			preferredStudyDays,
			dailyMinutes,
			dailyMinuteOverrides,
			preferredPace,
			preparationGoal,
			upcomingInterviewDate,
			regenerate: false,
			asOfDate,
			carryoverTasks,
		});

		working = {
			...working,
			sprintDays: generated.nextSprintDays,
		};
		dirty = true;
	}

	if (dirty) {
		learnerStore.write(userId, working);
	}
	return working;
}

function assertActivePaidPass(
	enrollment: Enrollment,
	asOfDate: Date,
	action: string,
) {
	if (enrollment.accessTier !== "paid_pass") {
		apiFail(
			"PAID_PASS_REQUIRED",
			`An active 3-Month Pass is required to ${action}.`,
		);
	}
	if (!hasActivePaidPass(enrollment, asOfDate)) {
		apiFail(
			"PASS_EXPIRED",
			`Your 3-Month Pass has expired. Renew your pass to ${action}.`,
		);
	}
}

export const sprintService = {
	getCurrentWeekSprint() {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				let record = learnerStore.read(user.id);
				requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				const todayDhaka = toDhakaDateString(now);

				record = ensureWeeklyRollover(user.id, record, now);
				const activeEnrollment = requireEnrollment(record);

				// For expired learners, default to the latest week that has Sprint history (or current week if none)
				let weekBounds = getDhakaWeekBoundsForDate(
					activeEnrollment,
					todayDhaka,
				);
				if (
					isPassExpired(activeEnrollment, now) &&
					record.sprintDays.length > 0
				) {
					const latestWeek = Math.max(
						...record.sprintDays.map((day) => day.sprintWeekNumber),
					);
					weekBounds = getDhakaWeekBoundsForWeekNumber(
						activeEnrollment,
						latestWeek,
					);
				}

				return assembleSprintWeek({ record, weekBounds, asOfDate: now });
			},
			"Current weekly Sprint fetched successfully.",
			200,
		);
	},

	getSprintWeek(weekNumber: number) {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				let record = learnerStore.read(user.id);
				const now = getEffectiveSprintNow(record);
				record = ensureWeeklyRollover(user.id, record, now);
				const enrollment = requireEnrollment(record);
				const safeWeek = Math.max(1, Math.min(104, Math.floor(weekNumber)));
				const weekBounds = getDhakaWeekBoundsForWeekNumber(
					enrollment,
					safeWeek,
				);
				return assembleSprintWeek({ record, weekBounds, asOfDate: now });
			},
			`Sprint week ${weekNumber} fetched successfully.`,
			180,
		);
	},

	generateWeeklySprint(input: GenerateSprintInput = {}) {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				const todayDhaka = toDhakaDateString(now);
				assertActivePaidPass(
					enrollment,
					now,
					"generate a personalized weekly Sprint",
				);

				if (record.attempt?.status !== "submitted" || !record.report) {
					apiFail(
						"DIAGNOSTIC_REQUIRED",
						"Complete your Skill Test first so we can personalize your weekly Sprint.",
					);
				}

				validateScheduleInputs({
					preferredStudyDays: input.preferredStudyDays,
					dailyMinutes: input.dailyMinutes,
					dailyMinuteOverrides: input.dailyMinuteOverrides,
					preparationGoal: input.preparationGoal,
					upcomingInterviewDate: input.upcomingInterviewDate,
					todayDhaka,
				});

				// Single-shot simulated generation failure: preserves draft & existing valid Sprint!
				if (record.devFlags.failNextSprintGeneration) {
					learnerStore.write(user.id, {
						...record,
						devFlags: {
							...record.devFlags,
							failNextSprintGeneration: false,
						},
					});
					apiFail(
						"SPRINT_GENERATION_FAILED",
						"We couldn't build your weekly Sprint right now. Your preferences and any saved progress are preserved — please try again.",
					);
				}

				const updatedProfile = mergeScheduleIntoIntake(
					enrollment.intakeProfile,
					{
						preferredStudyDays: input.preferredStudyDays,
						dailyMinutes: input.dailyMinutes,
						dailyMinuteOverrides: input.dailyMinuteOverrides,
						preferredPace: input.preferredPace,
						weeklyHours: input.weeklyHours,
						preferredSchedule: input.preferredSchedule,
						preparationPreferences: input.preparationPreferences,
						preparationGoal: input.preparationGoal,
						upcomingInterviewDate: input.upcomingInterviewDate,
						goals: input.goals,
					},
				);

				const updatedEnrollment: Enrollment = {
					...enrollment,
					intakeProfile: updatedProfile,
				};

				const weekBounds =
					input.weekNumber !== undefined
						? getDhakaWeekBoundsForWeekNumber(
								updatedEnrollment,
								input.weekNumber,
							)
						: input.weekStartDate !== undefined
							? getDhakaWeekBoundsForDate(
									updatedEnrollment,
									input.weekStartDate,
								)
							: getDhakaWeekBoundsForDate(updatedEnrollment, todayDhaka);

				// Duplicate generation protection via idempotency key
				if (
					input.idempotencyKey &&
					record.lastSprintGenerationKey === input.idempotencyKey &&
					record.sprintDays.some((d) =>
						weekBounds.calendarDates.includes(d.calendarDate),
					)
				) {
					return assembleSprintWeek({
						record,
						weekBounds,
						asOfDate: now,
					});
				}

				const preferredStudyDays = resolvePreferredStudyDays(
					updatedProfile,
					input.preferredStudyDays,
				);
				const preferredPace = resolvePreferredPace(updatedProfile);
				const dailyMinutes = resolveDailyMinutes(
					updatedProfile,
					input.dailyMinutes,
				);
				const dailyMinuteOverrides = sanitizeDailyMinuteOverrides(
					preferredStudyDays,
					updatedProfile.dailyMinuteOverrides,
				);
				const preparationGoal = resolvePreparationGoal(updatedProfile);
				const upcomingInterviewDate =
					updatedProfile.upcomingInterviewDate ?? null;

				const { nextSprintDays, generationMeta } =
					applyWeeklyGenerationToRecord({
						record,
						enrollment: updatedEnrollment,
						weekBounds,
						preferredStudyDays,
						dailyMinutes,
						dailyMinuteOverrides,
						preferredPace,
						preparationGoal,
						upcomingInterviewDate,
						regenerate: Boolean(input.regenerate),
						asOfDate: now,
					});

				const nextRecord: LearnerRecord = {
					...record,
					enrollment: updatedEnrollment,
					sprintDays: nextSprintDays,
					sprintSetupCompleted: true,
					lastSprintGenerationKey: input.idempotencyKey ?? null,
					devFlags: {
						...record.devFlags,
						sprintViewHint: null,
					},
				};
				learnerStore.write(user.id, nextRecord);

				return assembleSprintWeek({
					record: nextRecord,
					weekBounds,
					asOfDate: now,
					generationMeta,
				});
			},
			"Personalized weekly Sprint generated successfully.",
			350,
		);
	},

	updateSprintSchedule(input: UpdateSprintScheduleInput) {
		return mockApi(
			(): UpdateSprintScheduleResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				const todayDhaka = toDhakaDateString(now);
				assertActivePaidPass(
					enrollment,
					now,
					"update your preparation schedule",
				);

				validateScheduleInputs({
					preferredStudyDays: input.preferredStudyDays,
					dailyMinutes: input.dailyMinutes,
					dailyMinuteOverrides: input.dailyMinuteOverrides,
					preparationGoal: input.preparationGoal,
					upcomingInterviewDate: input.upcomingInterviewDate,
					todayDhaka,
				});

				const nextProfile = mergeScheduleIntoIntake(
					enrollment.intakeProfile,
					input,
				);

				const passExpiryDate = enrollment.passExpiresAt
					? toDhakaDateString(enrollment.passExpiresAt)
					: null;
				const currentWeekBounds = getDhakaWeekBoundsForDate(
					enrollment,
					todayDhaka,
				);

				const preferredStudyDays = resolvePreferredStudyDays(
					nextProfile,
					input.preferredStudyDays,
				);
				const preferredPace = resolvePreferredPace(nextProfile);
				const dailyMinutes = resolveDailyMinutes(
					nextProfile,
					input.dailyMinutes,
				);
				const dailyMinuteOverrides = sanitizeDailyMinuteOverrides(
					preferredStudyDays,
					nextProfile.dailyMinuteOverrides,
				);
				const preparationGoal = resolvePreparationGoal(nextProfile);
				const upcomingInterviewDate = nextProfile.upcomingInterviewDate ?? null;
				const totalWeeklyMinutes = computeTotalWeeklyMinutes(
					preferredStudyDays,
					dailyMinutes,
					dailyMinuteOverrides,
				);

				const applyToCurrentWeek = input.applyToCurrentWeek ?? false;
				const applyToNextWeek = input.applyToNextWeek ?? !applyToCurrentWeek;

				let workingRecord: LearnerRecord = { ...record };
				let currentWeekUpdated = false;
				let nextWeekUpdated = false;
				let currentWeekMeta: SprintWeekResponse["generationMeta"] | undefined;
				let conflicts: ScheduleConflictNotice[] = [];
				let pendingNextWeekSchedule: PendingScheduleChange | null =
					record.pendingNextWeekSchedule ?? null;

				// Case A: Applying to Rest of this week (immediate rebalance of eligible unfinished work)
				if (applyToCurrentWeek) {
					const updatedEnrollment: Enrollment = {
						...enrollment,
						intakeProfile: nextProfile,
					};
					workingRecord = {
						...workingRecord,
						enrollment: updatedEnrollment,
						pendingNextWeekSchedule: null,
					};
					pendingNextWeekSchedule = null;

					if (
						!passExpiryDate ||
						currentWeekBounds.weekStartDate <= passExpiryDate
					) {
						const applied = applyWeeklyGenerationToRecord({
							record: workingRecord,
							enrollment: updatedEnrollment,
							weekBounds: currentWeekBounds,
							preferredStudyDays,
							dailyMinutes,
							dailyMinuteOverrides,
							preferredPace,
							preparationGoal,
							upcomingInterviewDate,
							regenerate: true,
							asOfDate: now,
						});
						workingRecord = {
							...workingRecord,
							sprintDays: applied.nextSprintDays,
						};
						currentWeekMeta = applied.generationMeta;
						conflicts = applied.conflicts;
						currentWeekUpdated =
							applied.generationMeta.createdDaysCount +
								applied.generationMeta.updatedDaysCount >
							0;
					}
				}

				// Case B: Applying to Next week (leaves current week untouched when applyToCurrentWeek is false!)
				if (applyToNextWeek) {
					const nextWeekStart = addCalendarDays(
						currentWeekBounds.weekStartDate,
						7,
					);

					if (!applyToCurrentWeek) {
						pendingNextWeekSchedule = {
							effectiveWeekStartDate: nextWeekStart,
							preferredStudyDays,
							dailyMinutes,
							dailyMinuteOverrides,
							preferredPace,
							preparationGoal,
							upcomingInterviewDate,
							totalWeeklyMinutes,
							updatedAt: now.toISOString(),
						};
						workingRecord = {
							...workingRecord,
							pendingNextWeekSchedule,
						};
					}

					if (!passExpiryDate || nextWeekStart <= passExpiryDate) {
						const nextWeekBounds = getDhakaWeekBoundsForDate(
							workingRecord.enrollment!,
							nextWeekStart,
						);
						const applied = applyWeeklyGenerationToRecord({
							record: workingRecord,
							enrollment: {
								...workingRecord.enrollment!,
								intakeProfile: nextProfile,
							},
							weekBounds: nextWeekBounds,
							preferredStudyDays,
							dailyMinutes,
							dailyMinuteOverrides,
							preferredPace,
							preparationGoal,
							upcomingInterviewDate,
							regenerate: true,
							asOfDate: now,
						});
						workingRecord = {
							...workingRecord,
							sprintDays: applied.nextSprintDays,
						};
						nextWeekUpdated =
							applied.generationMeta.createdDaysCount +
								applied.generationMeta.updatedDaysCount >
							0;
						if (!applyToCurrentWeek && applied.conflicts.length > 0) {
							conflicts = applied.conflicts;
						}
					}
				}

				learnerStore.write(user.id, workingRecord);

				return {
					enrollmentId: workingRecord.enrollment!.id,
					intakeProfile: workingRecord.enrollment!.intakeProfile ?? nextProfile,
					mandatoryAssessmentsPreserved: true,
					passExpiresAtUnchanged: true,
					currentWeekUpdated,
					nextWeekUpdated,
					pendingNextWeekSchedule,
					conflicts,
					currentWeekSprint: assembleSprintWeek({
						record: workingRecord,
						weekBounds: currentWeekBounds,
						asOfDate: now,
						generationMeta: currentWeekMeta,
					}),
				};
			},
			"Preparation schedule updated while preserving completed activity and approved pauses.",
			320,
		);
	},

	/**
	 * Reusable mock preparation activity service compatible with backend
	 * `POST /sprints/enrollments/:enrollmentId/activity` (`recordPreparationActivity`).
	 * Never awards Mastery, XP, or Readiness points for arbitrary clicks.
	 */
	recordPreparationActivity(input: RecordPreparationActivityInput) {
		return mockApi(
			(): RecordPreparationActivityResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				assertActivePaidPass(
					enrollment,
					now,
					"record paid preparation activity",
				);

				const todayDhaka = toDhakaDateString(now);
				const targetDate = input.calendarDate ?? todayDhaka;
				if (targetDate !== todayDhaka) {
					apiFail(
						"INVALID_ACTIVITY_DATE",
						`Preparation activity can only be recorded for today's Asia/Dhaka date (${todayDhaka}).`,
					);
				}

				const addedMinutes = Math.max(
					0,
					Math.min(240, Math.floor(input.focusedMinutesDelta ?? 0)),
				);

				if (
					addedMinutes === 0 &&
					!input.completedTaskId &&
					!input.completedTaskType
				) {
					apiFail(
						"VALIDATION_ERROR",
						"Provide focused preparation minutes or an eligible completed task.",
					);
				}

				const idempotencyKey =
					input.idempotencyKey ??
					`act_${enrollment.id}_${targetDate}_${input.source}_${input.completedTaskId ?? addedMinutes}`;

				const existingActivity = record.activityRecords.find(
					(act) => act.idempotencyKey === idempotencyKey,
				);
				if (existingActivity) {
					const existingDay = record.sprintDays.find(
						(d) => d.calendarDate === targetDate,
					);
					const streak = computeEnrollmentStreak({
						enrollment,
						sprintDaysList: record.sprintDays,
						asOfDate: now,
					});
					const dayView = existingDay
						? formatSprintDayView(existingDay, todayDhaka)
						: buildUnpersistedDayPlaceholder(
								targetDate,
								computeSprintWeekNumber(enrollment, targetDate),
							);
					return {
						enrollmentId: enrollment.id,
						calendarDate: targetDate,
						duplicateIgnored: true,
						activityRecord: existingActivity,
						sprintDay: dayView,
						activeDayMinMinutes: scoringConfig.activeDayMinMinutes,
						addedFocusedMinutes: 0,
						completedTask: null,
						isActiveDay: dayView.isActiveDay,
						newlyQualifiedActiveDay: false,
						qualificationReason: dayView.isActiveDay
							? "already_active"
							: "not_yet_qualified",
						streak,
					};
				}

				const dayIdx = record.sprintDays.findIndex(
					(d) => d.calendarDate === targetDate,
				);
				const existingDay: StoredSprintDay =
					dayIdx !== -1
						? {
								...record.sprintDays[dayIdx]!,
								plannedTasks: record.sprintDays[dayIdx]!.plannedTasks.map(
									(t) => ({
										...t,
									}),
								),
							}
						: {
								id: `sday_${enrollment.id}_${targetDate}`,
								enrollmentId: enrollment.id,
								userId: user.id,
								calendarDate: targetDate,
								sprintWeekNumber: computeSprintWeekNumber(
									enrollment,
									targetDate,
								),
								dayType: "planned",
								pauseStatus: "none",
								pauseReviewRequestId: null,
								plannedTasks: [],
								focusedMinutes: 0,
								isActiveDay: false,
							};

				const wasActive = isSprintDayActive(existingDay);
				let completedTask: PlannedTaskItem | null = null;

				if (input.completedTaskId) {
					const matched = existingDay.plannedTasks.find(
						(t) => t.id === input.completedTaskId,
					);
					if (!matched) {
						apiFail(
							"SPRINT_TASK_NOT_FOUND",
							`Planned task was not found on ${targetDate}.`,
						);
					}
					if (!matched.availableInCurrentPhase) {
						apiFail(
							"ACTIVITY_NOT_AVAILABLE",
							matched.availabilityNote ??
								"This preparation activity opens in a future phase and cannot be marked completed here.",
						);
					}
					matched.completed = true;
					matched.status = "completed";
					matched.actionHint = "view_results";
					completedTask = matched;
				}

				const nextFocusedMinutes = Math.min(
					scoringConfig.maxFocusedMinutesPerDay,
					existingDay.focusedMinutes + addedMinutes,
				);

				const completedTasks = existingDay.plannedTasks.filter(
					(t) => t.completed,
				);
				const hasDaily = completedTasks.some(
					(t) => t.taskType === "daily_quest",
				);
				const hasOther = completedTasks.some(
					(t) => t.taskType !== "daily_quest",
				);
				const qualifiedByMinutes =
					nextFocusedMinutes >= scoringConfig.activeDayMinMinutes;
				const qualifiedByTasks = hasDaily && hasOther;

				let qualificationReason: RecordPreparationActivityResult["qualificationReason"] =
					"not_yet_qualified";
				let isActiveDay = wasActive;
				let newlyQualifiedActiveDay = false;

				if (wasActive) {
					qualificationReason = "already_active";
					isActiveDay = true;
				} else if (qualifiedByMinutes && qualifiedByTasks) {
					qualificationReason = "focused_minutes_and_tasks";
					isActiveDay = true;
					newlyQualifiedActiveDay = true;
				} else if (qualifiedByMinutes) {
					qualificationReason = "focused_minutes";
					isActiveDay = true;
					newlyQualifiedActiveDay = true;
				} else if (qualifiedByTasks) {
					qualificationReason = "daily_quest_plus_task";
					isActiveDay = true;
					newlyQualifiedActiveDay = true;
				}

				const updatedDay: StoredSprintDay = {
					...existingDay,
					focusedMinutes: nextFocusedMinutes,
					isActiveDay,
				};

				const nextSprintDays = [...record.sprintDays];
				if (dayIdx !== -1) nextSprintDays[dayIdx] = updatedDay;
				else {
					nextSprintDays.push(updatedDay);
					nextSprintDays.sort((a, b) =>
						a.calendarDate.localeCompare(b.calendarDate),
					);
				}

				const streak = computeEnrollmentStreak({
					enrollment,
					sprintDaysList: nextSprintDays,
					asOfDate: now,
				});

				const updatedEnrollment: Enrollment = {
					...enrollment,
					currentStreak: streak.currentStreak,
					longestStreak: streak.longestStreak,
				};

				const activityRecord: PreparationActivityRecord = {
					id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
					idempotencyKey,
					enrollmentId: enrollment.id,
					calendarDate: targetDate,
					source: input.source,
					focusedMinutesDelta: addedMinutes,
					completedTaskId: completedTask?.id ?? null,
					completedTaskType: completedTask?.taskType ?? null,
					summary:
						input.summary?.trim() ||
						`Logged ${addedMinutes} focused minutes of preparation.`,
					recordedAt: now.toISOString(),
				};

				const nextScoreLedger = [...record.scoreLedger];
				if (isActiveDay) {
					const hasActiveLedgerToday = nextScoreLedger.some(
						(e) =>
							e.eventType === "active_day" &&
							toDhakaDateString(e.createdAt) === targetDate,
					);
					if (!hasActiveLedgerToday) {
						const cfg = buildScoringConfiguration(record.scoringConfigMode);
						nextScoreLedger.push({
							id: `led_active_${enrollment.id}_${targetDate}`,
							enrollmentId: enrollment.id,
							userId: user.id,
							careerTrackSlug: enrollment.careerTrackSlug,
							configId: cfg.id,
							configVersion: cfg.version,
							configType: "scoring_weights",
							packId: null,
							packVersion: null,
							skillNodeId: null,
							skillNodeName: null,
							skillNodeType: null,
							eventType: "active_day",
							missionAttemptId: null,
							scorecardId: null,
							sprintDayId: updatedDay.id,
							correctsEntryId: null,
							isSuperseded: false,
							normalizedScore: 100,
							pointsDelta: 0,
							evidence: {
								summary: `Qualified active preparation day on ${targetDate} (${nextFocusedMinutes} focused min).`,
								activityTitle: "Active Preparation Day",
								isIndependent: true,
								isScoringEligible: true,
							},
							createdAt: now.toISOString(),
						});
					}
				}

				learnerStore.write(user.id, {
					...record,
					enrollment: updatedEnrollment,
					sprintDays: nextSprintDays,
					activityRecords: [activityRecord, ...record.activityRecords],
					scoreLedger: nextScoreLedger,
				});

				return {
					enrollmentId: enrollment.id,
					calendarDate: targetDate,
					duplicateIgnored: false,
					activityRecord,
					sprintDay: formatSprintDayView(updatedDay, todayDhaka),
					activeDayMinMinutes: scoringConfig.activeDayMinMinutes,
					addedFocusedMinutes: addedMinutes,
					completedTask,
					isActiveDay,
					newlyQualifiedActiveDay,
					qualificationReason,
					streak,
				};
			},
			"Preparation activity recorded.",
			260,
		);
	},

	getPauseSummary() {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				return buildPauseQuotaSummary({
					enrollment,
					sprintDaysList: record.sprintDays,
					asOfDate: now,
				});
			},
			"Pause summary fetched successfully.",
			180,
		);
	},

	declareSelfPause(input: DeclareSelfPauseInput) {
		return mockApi(
			(): DeclareSelfPauseResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				assertActivePaidPass(enrollment, now, "declare rest days or pauses");

				const todayDhaka = toDhakaDateString(now);
				const startDate = input.startDate;
				const endDate = input.endDate || input.startDate;

				if (!isValidCalendarDate(startDate) || !isValidCalendarDate(endDate)) {
					apiFail("INVALID_DATE", "Provide valid YYYY-MM-DD calendar dates.");
				}

				const span = diffCalendarDays(startDate, endDate);
				if (span < 0) {
					apiFail(
						"INVALID_DATE_RANGE",
						"End date must be on or after start date.",
					);
				}
				if (span > pauseLimitsConfig.maxSelfPauseSpanDays) {
					apiFail(
						"PAUSE_SPAN_TOO_LONG",
						"Self-declared pause span cannot exceed 30 days. Submit an extended pause request for longer periods.",
					);
				}

				if (startDate < todayDhaka) {
					apiFail(
						"CANNOT_PAUSE_PAST_DATE",
						"Self-declared rest days and pauses cannot be applied to past calendar dates.",
					);
				}

				const passStartDate = enrollment.passStartedAt
					? toDhakaDateString(enrollment.passStartedAt)
					: null;
				const passExpiryDate = enrollment.passExpiresAt
					? toDhakaDateString(enrollment.passExpiresAt)
					: null;

				if (passExpiryDate && endDate > passExpiryDate) {
					apiFail(
						"PAUSE_EXCEEDS_PASS_EXPIRY",
						`Pause dates cannot extend beyond your 3-Month Pass expiry date (${passExpiryDate}). Pauses do not extend pass expiry.`,
					);
				}

				const requestedDates = enumerateCalendarDates(startDate, endDate);
				const existingByDate = new Map<string, StoredSprintDay>(
					record.sprintDays.map((day) => [day.calendarDate, day]),
				);

				for (const dateStr of requestedDates) {
					const existing = existingByDate.get(dateStr);
					if (!existing) continue;
					if (isSprintDayActive(existing)) {
						apiFail(
							"DAY_ALREADY_ACTIVE",
							`Cannot declare a pause on ${dateStr} because it is already an active preparation day.`,
						);
					}
					if (
						(existing.dayType === "exam_pause" ||
							existing.dayType === "holiday_pause") &&
						existing.pauseStatus === "self_declared"
					) {
						apiFail(
							"PAUSE_CONFLICT",
							`${dateStr} already overlaps an existing scheduled pause.`,
						);
					}
					if (
						existing.dayType === "extended_pause" &&
						(existing.pauseStatus === "pending_approval" ||
							existing.pauseStatus === "approved")
					) {
						apiFail(
							"PAUSE_CONFLICT",
							`${dateStr} is already covered by an extended pause request (${existing.pauseStatus.replace("_", " ")}).`,
						);
					}
				}

				if (input.dayType === "rest") {
					const byWeek = new Map<string, string[]>();
					for (const dateStr of requestedDates) {
						const monday = getMondayOfWeek(dateStr);
						const list = byWeek.get(monday) ?? [];
						list.push(dateStr);
						byWeek.set(monday, list);
					}

					for (const [monday, weekRequested] of byWeek) {
						const sunday = addCalendarDays(monday, 6);
						const selfRestSet = new Set<string>();
						for (const day of record.sprintDays) {
							if (
								day.calendarDate >= monday &&
								day.calendarDate <= sunday &&
								day.dayType === "rest" &&
								day.pauseStatus === "self_declared"
							) {
								selfRestSet.add(day.calendarDate);
							}
						}
						for (const dateStr of weekRequested) selfRestSet.add(dateStr);

						if (
							selfRestSet.size >
							pauseLimitsConfig.maxSelfDeclaredRestDaysPerWeek
						) {
							apiFail(
								"PAUSE_LIMIT_EXCEEDED",
								`Self-declared rest days for the week starting ${monday} would reach ${selfRestSet.size}, exceeding the allowance of ${pauseLimitsConfig.maxSelfDeclaredRestDaysPerWeek} per week.`,
							);
						}
					}
				} else {
					const sameTypeDates = new Set<string>();
					const breakDates = new Set<string>();

					for (const day of record.sprintDays) {
						if (passStartDate && day.calendarDate < passStartDate) continue;
						if (passExpiryDate && day.calendarDate > passExpiryDate) continue;
						if (
							day.dayType === input.dayType &&
							day.pauseStatus === "self_declared"
						) {
							sameTypeDates.add(day.calendarDate);
						}
						if (
							(day.dayType === "exam_pause" ||
								day.dayType === "holiday_pause") &&
							day.pauseStatus === "self_declared"
						) {
							breakDates.add(day.calendarDate);
						}
					}

					for (const dateStr of requestedDates) {
						sameTypeDates.add(dateStr);
						breakDates.add(dateStr);
					}

					const maxAllowed =
						input.dayType === "exam_pause"
							? pauseLimitsConfig.maxSelfDeclaredExamPauseDaysPerPass
							: pauseLimitsConfig.maxSelfDeclaredHolidayPauseDaysPerPass;

					if (sameTypeDates.size > maxAllowed) {
						apiFail(
							"PAUSE_LIMIT_EXCEEDED",
							`Self-declared ${input.dayType === "exam_pause" ? "examination pause" : "holiday pause"} days (${sameTypeDates.size}) would exceed your ${maxAllowed}-day allowance for this pass. Submit an extended pause request for longer breaks.`,
						);
					}

					const contiguousRun = computeMaxContiguousRunTouchingDates(
						breakDates,
						requestedDates,
					);
					if (contiguousRun > pauseLimitsConfig.requireAdminApprovalAboveDays) {
						apiFail(
							"EXTENDED_PAUSE_APPROVAL_REQUIRED",
							`Consecutive pause duration (${contiguousRun} days) exceeds the ${pauseLimitsConfig.requireAdminApprovalAboveDays}-day self-declaration limit. Submit an extended pause request for Platform Admin review.`,
						);
					}
				}

				const preferredStudyDays = resolvePreferredStudyDays(
					enrollment.intakeProfile,
				);
				const counts = countAffectedPreparationDays({
					startDate,
					endDate,
					preferredStudyDays,
					sprintDays: record.sprintDays,
				});

				const updatedMap = new Map<string, StoredSprintDay>(existingByDate);
				const affectedDays: StoredSprintDay[] = [];

				for (const dateStr of requestedDates) {
					const existing = updatedMap.get(dateStr);
					// Preserve any confirmed booked sessions unless explicitly rescheduled in their own workflow!
					const keptAppointments = (existing?.plannedTasks ?? []).filter((t) =>
						Boolean(t.appointment?.confirmed),
					);
					const nextDay: StoredSprintDay = existing
						? {
								...existing,
								dayType: input.dayType,
								pauseStatus: "self_declared",
								pauseReviewRequestId: null,
								plannedTasks: keptAppointments,
								daySummary: deriveDaySummary({
									dayType: input.dayType,
									pauseStatus: "self_declared",
									plannedTasks: keptAppointments,
								}),
								note: input.note?.trim() || existing.note,
							}
						: {
								id: `sday_${enrollment.id}_${dateStr}`,
								enrollmentId: enrollment.id,
								userId: user.id,
								calendarDate: dateStr,
								sprintWeekNumber: computeSprintWeekNumber(enrollment, dateStr),
								dayType: input.dayType,
								pauseStatus: "self_declared",
								pauseReviewRequestId: null,
								plannedTasks: [],
								focusedMinutes: 0,
								isActiveDay: false,
								daySummary: deriveDaySummary({
									dayType: input.dayType,
									pauseStatus: "self_declared",
									plannedTasks: [],
								}),
								note: input.note?.trim() || undefined,
							};
					updatedMap.set(dateStr, nextDay);
					affectedDays.push(nextDay);
				}

				const nextSprintDays = Array.from(updatedMap.values()).sort((a, b) =>
					a.calendarDate.localeCompare(b.calendarDate),
				);

				const streak = computeEnrollmentStreak({
					enrollment,
					sprintDaysList: nextSprintDays,
					asOfDate: now,
				});

				const updatedEnrollment: Enrollment = {
					...enrollment,
					currentStreak: streak.currentStreak,
					longestStreak: streak.longestStreak,
				};

				const storedPauseRecord: StoredPauseRecord = {
					id: `pr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
					enrollmentId: enrollment.id,
					reasonType:
						input.dayType === "holiday_pause" ? "holiday" : "examination",
					startDate,
					endDate,
					requiresApproval: false,
					status: "confirmed",
					reviewRequestId: null,
					note: input.note?.trim() || null,
					resolutionNote: null,
					resumedAt: null,
					createdAt: now.toISOString(),
				};

				const nextPauseRecords =
					input.dayType === "rest"
						? (record.pauseRecords ?? [])
						: [storedPauseRecord, ...(record.pauseRecords ?? [])];

				learnerStore.write(user.id, {
					...record,
					enrollment: updatedEnrollment,
					sprintDays: nextSprintDays,
					pauseRecords: nextPauseRecords,
				});

				const pauseQuotas = buildPauseQuotaSummary({
					enrollment: updatedEnrollment,
					sprintDaysList: nextSprintDays,
					asOfDate: now,
				});

				return {
					enrollmentId: enrollment.id,
					dayType: input.dayType,
					pauseStatus: "self_declared",
					startDate,
					endDate,
					resumeDate: addCalendarDays(endDate, 1),
					calendarDays: counts.calendarDays,
					preparationDays: counts.preparationDays,
					affectedDates: requestedDates,
					passExpiresAtUnchanged: true,
					passExpiresAt: enrollment.passExpiresAt,
					streak,
					pauseQuotas,
					days: affectedDays.map((d) => formatSprintDayView(d, todayDhaka)),
					pauseRecord: formatPauseRecordView({
						record: storedPauseRecord,
						todayDhaka,
						preferredStudyDays,
						sprintDays: nextSprintDays,
						hasActivePass: true,
					}),
				};
			},
			"Pause saved. Pass expiry remains unchanged.",
			260,
		);
	},

	cancelSelfPause(calendarDate: string) {
		return mockApi(
			(): CancelSelfPauseResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				assertActivePaidPass(enrollment, now, "cancel a pause");

				const todayDhaka = toDhakaDateString(now);
				if (calendarDate < todayDhaka) {
					apiFail(
						"CANNOT_MODIFY_PAST_DATE",
						"Past pause days cannot be cancelled retroactively.",
					);
				}

				const idx = record.sprintDays.findIndex(
					(d) => d.calendarDate === calendarDate,
				);
				if (idx === -1) {
					apiFail(
						"SPRINT_DAY_NOT_FOUND",
						`No Sprint day found for ${calendarDate}.`,
					);
				}

				const existing = record.sprintDays[idx]!;
				if (existing.dayType === "extended_pause") {
					apiFail(
						"CANNOT_CANCEL_EXTENDED_PAUSE",
						"Extended pauses are managed through Platform Admin review and cannot be cancelled directly.",
					);
				}
				if (existing.pauseStatus !== "self_declared") {
					apiFail(
						"NOT_A_SELF_DECLARED_PAUSE",
						`${calendarDate} does not have an active self-declared pause to cancel.`,
					);
				}

				const previousDayType = existing.dayType;
				const updatedDay: StoredSprintDay = {
					...existing,
					dayType: "planned",
					pauseStatus: "none",
					pauseReviewRequestId: null,
					note: undefined,
				};

				const nextSprintDays = [...record.sprintDays];
				nextSprintDays[idx] = updatedDay;

				const streak = computeEnrollmentStreak({
					enrollment,
					sprintDaysList: nextSprintDays,
					asOfDate: now,
				});

				const updatedEnrollment: Enrollment = {
					...enrollment,
					currentStreak: streak.currentStreak,
					longestStreak: streak.longestStreak,
				};

				learnerStore.write(user.id, {
					...record,
					enrollment: updatedEnrollment,
					sprintDays: nextSprintDays,
				});

				const pauseQuotas = buildPauseQuotaSummary({
					enrollment: updatedEnrollment,
					sprintDaysList: nextSprintDays,
					asOfDate: now,
				});

				return {
					enrollmentId: enrollment.id,
					calendarDate,
					previousDayType,
					day: formatSprintDayView(updatedDay, todayDhaka),
					streak,
					pauseQuotas,
				};
			},
			"Pause cancelled and day restored to your plan.",
			240,
		);
	},

	/**
	 * Resumes preparation early from an active or scheduled pause.
	 * Preserves past paused days and completed history, restores today and remaining
	 * pause dates to the learner's normal schedule, and regenerates tasks within daily limits.
	 */
	resumePreparation(pauseId?: string) {
		return mockApi(
			(): ResumePreparationResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				assertActivePaidPass(enrollment, now, "resume preparation");

				const todayDhaka = toDhakaDateString(now);
				const preferredStudyDays = resolvePreferredStudyDays(
					enrollment.intakeProfile,
				);
				const studySet = new Set(preferredStudyDays);
				const dailyMinutes = resolveDailyMinutes(enrollment.intakeProfile);
				const dailyMinuteOverrides = sanitizeDailyMinuteOverrides(
					preferredStudyDays,
					enrollment.intakeProfile?.dailyMinuteOverrides,
				);
				const preferredPace = resolvePreferredPace(enrollment.intakeProfile);
				const preparationGoal = resolvePreparationGoal(
					enrollment.intakeProfile,
				);
				const upcomingInterviewDate =
					enrollment.intakeProfile?.upcomingInterviewDate ?? null;

				const pauseRecords = [...(record.pauseRecords ?? [])];
				const targetIdx = pauseId
					? pauseRecords.findIndex((p) => p.id === pauseId)
					: pauseRecords.findIndex(
							(p) =>
								(p.status === "confirmed" || p.status === "approved") &&
								p.endDate >= todayDhaka,
						);

				let targetPause: StoredPauseRecord | null =
					targetIdx !== -1 ? pauseRecords[targetIdx]! : null;

				// Determine dates to restore from today onward
				let datesToRestore: string[] = [];
				if (targetPause) {
					const restoreStart =
						targetPause.startDate.localeCompare(todayDhaka) > 0
							? targetPause.startDate
							: todayDhaka;
					datesToRestore = enumerateCalendarDates(
						restoreStart,
						targetPause.endDate,
					);
				} else {
					// Fallback: restore contiguous effective pause days starting from todayDhaka
					datesToRestore = record.sprintDays
						.filter(
							(d) => d.calendarDate >= todayDhaka && isEffectivePauseDay(d),
						)
						.map((d) => d.calendarDate);
				}

				if (datesToRestore.length === 0) {
					apiFail(
						"NO_ACTIVE_PAUSE",
						"There is no active or scheduled pause to resume from.",
					);
				}

				const restoreSet = new Set(datesToRestore);
				const clearedSprintDays: StoredSprintDay[] = record.sprintDays.map(
					(day) => {
						if (!restoreSet.has(day.calendarDate)) return day;
						const isStudyDay = studySet.has(getIsoDayOfWeek(day.calendarDate));
						const dayType = isStudyDay ? "planned" : "rest";
						return {
							...day,
							dayType,
							pauseStatus: "none",
							pauseReviewRequestId: null,
							resumedEarly: day.calendarDate === todayDhaka,
							plannedBudgetMinutes: isStudyDay
								? getEffectiveMinutesForWeekday(
										getIsoDayOfWeek(day.calendarDate),
										dailyMinutes,
										dailyMinuteOverrides,
									)
								: 0,
							daySummary: isStudyDay ? "Preparation" : "Rest day",
							note: undefined,
						};
					},
				);

				if (targetPause && targetIdx !== -1) {
					targetPause = {
						...targetPause,
						status: "resumed_early",
						resumedAt: now.toISOString(),
					};
					pauseRecords[targetIdx] = targetPause;
				}

				let workingRecord: LearnerRecord = {
					...record,
					sprintDays: clearedSprintDays,
					pauseRecords,
				};

				// Re-populate tasks for restored study days in each affected week
				const affectedMondays = Array.from(
					new Set(datesToRestore.map((d) => getMondayOfWeek(d))),
				).sort();

				for (const monday of affectedMondays) {
					const weekBounds = getDhakaWeekBoundsForDate(enrollment, monday);
					const passExpiryDate = enrollment.passExpiresAt
						? toDhakaDateString(enrollment.passExpiresAt)
						: null;
					if (passExpiryDate && weekBounds.weekStartDate > passExpiryDate) {
						continue;
					}
					const regenerated = applyWeeklyGenerationToRecord({
						record: workingRecord,
						enrollment,
						weekBounds,
						preferredStudyDays,
						dailyMinutes,
						dailyMinuteOverrides,
						preferredPace,
						preparationGoal,
						upcomingInterviewDate,
						regenerate: true,
						asOfDate: now,
					});
					workingRecord = {
						...workingRecord,
						sprintDays: regenerated.nextSprintDays.map((day) =>
							day.calendarDate === todayDhaka
								? { ...day, resumedEarly: true }
								: day,
						),
					};
				}

				const streak = computeEnrollmentStreak({
					enrollment,
					sprintDaysList: workingRecord.sprintDays,
					asOfDate: now,
				});
				const updatedEnrollment: Enrollment = {
					...enrollment,
					currentStreak: streak.currentStreak,
					longestStreak: streak.longestStreak,
				};
				workingRecord = {
					...workingRecord,
					enrollment: updatedEnrollment,
				};

				learnerStore.write(user.id, workingRecord);

				const currentWeekBounds = getDhakaWeekBoundsForDate(
					updatedEnrollment,
					todayDhaka,
				);

				return {
					enrollmentId: updatedEnrollment.id,
					resumedOnDate: todayDhaka,
					restoredDates: datesToRestore,
					pauseRecord: targetPause
						? formatPauseRecordView({
								record: targetPause,
								todayDhaka,
								preferredStudyDays,
								sprintDays: workingRecord.sprintDays,
								hasActivePass: true,
							})
						: null,
					currentWeekSprint: assembleSprintWeek({
						record: workingRecord,
						weekBounds: currentWeekBounds,
						asOfDate: now,
					}),
				};
			},
			"Preparation resumed. Your schedule is ready.",
			260,
		);
	},

	submitExtendedPauseRequest(input: RequestExtendedPauseInput) {
		return mockApi(
			(): SubmitExtendedPauseResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = getEffectiveSprintNow(record);
				const todayDhaka = toDhakaDateString(now);
				assertActivePaidPass(
					enrollment,
					now,
					"submit an extended pause request",
				);

				if (
					!isValidCalendarDate(input.startDate) ||
					!isValidCalendarDate(input.endDate)
				) {
					apiFail("INVALID_DATE", "Provide valid YYYY-MM-DD calendar dates.");
				}

				const span = diffCalendarDays(input.startDate, input.endDate);
				if (span < 0) {
					apiFail(
						"INVALID_DATE_RANGE",
						"End date must be on or after start date.",
					);
				}
				if (span >= pauseLimitsConfig.maxExtendedPauseSpanDays) {
					apiFail(
						"EXTENDED_PAUSE_TOO_LONG",
						"A single extended pause request cannot exceed 61 calendar days.",
					);
				}

				if (input.startDate < todayDhaka) {
					apiFail(
						"CANNOT_PAUSE_PAST_DATE",
						"Pause start date cannot be in the past.",
					);
				}

				const reason = input.reason.trim();
				if (reason.length < 10) {
					apiFail(
						"VALIDATION_ERROR",
						"Please provide a clear reason (at least 10 characters).",
					);
				}

				const passStartDate = enrollment.passStartedAt
					? toDhakaDateString(enrollment.passStartedAt)
					: null;
				const passExpiryDate = enrollment.passExpiresAt
					? toDhakaDateString(enrollment.passExpiresAt)
					: null;

				if (passStartDate && input.startDate < passStartDate) {
					apiFail(
						"PAUSE_BEFORE_PASS_START",
						`Extended pause start date cannot precede your 3-Month Pass start date (${passStartDate}).`,
					);
				}
				if (passExpiryDate && input.endDate > passExpiryDate) {
					apiFail(
						"PAUSE_EXCEEDS_PASS_EXPIRY",
						`Extended pause end date cannot exceed your 3-Month Pass expiry date (${passExpiryDate}). Approved pauses do not extend pass expiry.`,
					);
				}

				const calendarDates = enumerateCalendarDates(
					input.startDate,
					input.endDate,
				);
				const requestedSet = new Set(calendarDates);

				for (const req of record.extendedPauseRequests) {
					if (req.status !== "open" && req.status !== "in_review") continue;
					if (req.calendarDates.some((d) => requestedSet.has(d))) {
						apiFail(
							"OVERLAPPING_EXTENDED_PAUSE",
							"An extended pause request covering overlapping dates is already pending review.",
						);
					}
				}

				const existingByDate = new Map<string, StoredSprintDay>(
					record.sprintDays.map((day) => [day.calendarDate, day]),
				);
				for (const dateStr of calendarDates) {
					const existing = existingByDate.get(dateStr);
					if (!existing) continue;
					if (
						(existing.dayType === "exam_pause" ||
							existing.dayType === "holiday_pause") &&
						existing.pauseStatus === "self_declared"
					) {
						apiFail(
							"OVERLAPPING_EXTENDED_PAUSE",
							`${dateStr} already overlaps an existing scheduled pause.`,
						);
					}
					if (
						existing.dayType === "extended_pause" &&
						(existing.pauseStatus === "pending_approval" ||
							existing.pauseStatus === "approved")
					) {
						apiFail(
							"OVERLAPPING_EXTENDED_PAUSE",
							`${dateStr} already has an extended pause (${existing.pauseStatus.replace("_", " ")}).`,
						);
					}
				}

				const nowIso = now.toISOString();
				const reviewRequest: ExtendedPauseRequestView = {
					id: `rev_ep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
					requestType: "extended_pause",
					status: "open",
					enrollmentId: enrollment.id,
					submittedByUserId: user.id,
					reason,
					pauseCategory: input.pauseCategory,
					startDate: input.startDate,
					endDate: input.endDate,
					requestedDays: calendarDates.length,
					calendarDates,
					doesNotExtendPassExpiry: true,
					resolutionNote: null,
					resolvedAt: null,
					createdAt: nowIso,
					updatedAt: nowIso,
				};

				const storedPauseRecord: StoredPauseRecord = {
					id: `pr_${reviewRequest.id}`,
					enrollmentId: enrollment.id,
					reasonType:
						input.pauseCategory === "exam" ? "examination" : "extended",
					startDate: input.startDate,
					endDate: input.endDate,
					requiresApproval: true,
					status: "pending_approval",
					reviewRequestId: reviewRequest.id,
					note: reason,
					resolutionNote: null,
					resumedAt: null,
					createdAt: nowIso,
				};

				// Pending approval MUST NOT suspend work or scoring: preserve plannedTasks on existing days!
				const updatedMap = new Map<string, StoredSprintDay>(existingByDate);
				const affectedDays: StoredSprintDay[] = [];

				for (const dateStr of calendarDates) {
					const existing = updatedMap.get(dateStr);
					const nextDay: StoredSprintDay = existing
						? {
								...existing,
								dayType: "extended_pause",
								pauseStatus: "pending_approval",
								pauseReviewRequestId: reviewRequest.id,
							}
						: {
								id: `sday_${enrollment.id}_${dateStr}`,
								enrollmentId: enrollment.id,
								userId: user.id,
								calendarDate: dateStr,
								sprintWeekNumber: computeSprintWeekNumber(enrollment, dateStr),
								dayType: "extended_pause",
								pauseStatus: "pending_approval",
								pauseReviewRequestId: reviewRequest.id,
								plannedTasks: [],
								focusedMinutes: 0,
								isActiveDay: false,
							};
					updatedMap.set(dateStr, nextDay);
					affectedDays.push(nextDay);
				}

				const nextSprintDays = Array.from(updatedMap.values()).sort((a, b) =>
					a.calendarDate.localeCompare(b.calendarDate),
				);

				learnerStore.write(user.id, {
					...record,
					sprintDays: nextSprintDays,
					extendedPauseRequests: [
						reviewRequest,
						...record.extendedPauseRequests,
					],
					pauseRecords: [storedPauseRecord, ...(record.pauseRecords ?? [])],
				});

				const preferredStudyDays = resolvePreferredStudyDays(
					enrollment.intakeProfile,
				);

				return {
					reviewRequest,
					affectedDays: affectedDays.map((d) =>
						formatSprintDayView(d, todayDhaka),
					),
					pauseRecord: formatPauseRecordView({
						record: storedPauseRecord,
						todayDhaka,
						preferredStudyDays,
						sprintDays: nextSprintDays,
						hasActivePass: true,
					}),
					passExpiresAtUnchanged: true,
					passExpiresAt: enrollment.passExpiresAt,
					policyNotice: EXTENDED_PAUSE_POLICY_NOTICE,
				};
			},
			"Extended pause request submitted for Platform Admin review.",
			320,
		);
	},

	listExtendedPauseRequests() {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				return [...record.extendedPauseRequests].sort((a, b) =>
					b.createdAt.localeCompare(a.createdAt),
				);
			},
			"Extended pause requests fetched successfully.",
			180,
		);
	},
};

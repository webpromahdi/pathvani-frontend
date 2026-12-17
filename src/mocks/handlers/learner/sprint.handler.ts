import type {
	Enrollment,
	IntakeProfile,
} from "@/api/contracts/learner/enrollment";
import type {
	CancelSelfPauseResult,
	DeclareSelfPauseInput,
	DeclareSelfPauseResult,
	ExtendedPauseRequestView,
	GenerateSprintInput,
	PlannedTaskItem,
	PreparationActivityRecord,
	RecordPreparationActivityInput,
	RecordPreparationActivityResult,
	RequestExtendedPauseInput,
	SprintWeekResponse,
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
	getMondayOfWeek,
	isValidCalendarDate,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { hasActivePaidPass, isPassExpired } from "@/lib/learner-stage";
import {
	pauseLimitsConfig,
	scoringConfig,
} from "@/mocks/config/policy-defaults";
import {
	buildScoringConfiguration,
	computeFullScoringEvaluation,
} from "@/mocks/engines/scoring-engine";
import { findTrack, requireEnrollment } from "@/mocks/engines/shared";
import {
	buildDeterministicWeeklyPlan,
	buildPauseQuotaSummary,
	buildPersonalizationSummary,
	buildPreparationScoringSummary,
	buildUnpersistedDayPlaceholder,
	computeEnrollmentStreak,
	computeMaxContiguousRunTouchingDates,
	computeSprintWeekMetrics,
	defaultStudyScheduleFromDays,
	deriveWeeklyHoursFromPace,
	formatSprintDayView,
	isSprintDayActive,
	isSprintDayLockedForRegeneration,
	resolvePreferredPace,
	resolvePreferredStudyDays,
} from "@/mocks/engines/sprint-engine";
import { apiFail, mockApi } from "@/mocks/runtime";
import {
	type LearnerRecord,
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

const EXTENDED_PAUSE_POLICY_NOTICE =
	"Your extended pause request is pending Platform Admin review. Pending requests do not exclude days from Consistency or suspend freshness decay until approved. Approved pauses never extend the 3-Month Pass expiry date.";

function assembleSprintWeek(params: {
	record: LearnerRecord;
	weekBounds: DhakaWeekBounds;
	asOfDate?: Date;
	generationMeta?: SprintWeekResponse["generationMeta"];
}): SprintWeekResponse {
	const { record, weekBounds, asOfDate = new Date(), generationMeta } = params;
	const enrollment = requireEnrollment(record);
	const track = findTrack(enrollment.careerTrackSlug);
	const todayDhaka = toDhakaDateString(asOfDate);

	const dayByDate = new Map<string, StoredSprintDay>(
		record.sprintDays.map((day) => [day.calendarDate, day]),
	);

	const days = weekBounds.calendarDates.map((dateStr) => {
		const persisted = dayByDate.get(dateStr);
		if (persisted) return formatSprintDayView(persisted);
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
		reviewQueue: record.reviewQueue,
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
	const personalization = buildPersonalizationSummary({
		enrollment,
		track,
		report: record.report,
	});

	const preferredStudyDays = resolvePreferredStudyDays(
		enrollment.intakeProfile,
	);
	const preferredPace = resolvePreferredPace(enrollment.intakeProfile);
	const weeklyHours =
		enrollment.intakeProfile?.weeklyHours ??
		deriveWeeklyHoursFromPace(preferredPace);
	const preferredSchedule =
		enrollment.intakeProfile?.preferredSchedule ??
		defaultStudyScheduleFromDays(preferredStudyDays);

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
	const maxNavigableWeek = hasActivePaidPass(enrollment, asOfDate)
		? Math.max(
				currentWeekNumber + 1,
				highestExisting,
				Math.min(expiryWeekNumber, currentWeekNumber + 2),
			)
		: Math.max(1, highestExisting);

	const isCurrentWeek =
		todayDhaka >= weekBounds.weekStartDate &&
		todayDhaka <= weekBounds.weekEndDate;

	return {
		enrollmentId: enrollment.id,
		userId: enrollment.learnerId,
		careerTrackSlug: track.slug,
		careerTrackName: track.title,
		timezone: "Asia/Dhaka",
		todayDate: todayDhaka,
		hasGeneratedPlan: record.sprintDays.length > 0,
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
			preferredPace,
			weeklyHours,
			preferredSchedule,
			preparationPreferences:
				enrollment.intakeProfile?.preparationPreferences ?? [],
			goals: enrollment.intakeProfile?.goals ?? null,
		},
		accessState: {
			accessTier: enrollment.accessTier,
			status: isPassExpired(enrollment, asOfDate)
				? "expired"
				: enrollment.status,
			hasActivePaidPass: hasActivePaidPass(enrollment, asOfDate),
			isPassExpired: isPassExpired(enrollment, asOfDate),
			passStartedAt: enrollment.passStartedAt,
			passExpiresAt: enrollment.passExpiresAt,
			mockInterviewUnlocked: Boolean(enrollment.mockInterviewUnlocked),
		},
		streak,
		activeDayMinMinutes: scoringConfig.activeDayMinMinutes,
		metrics,
		scoringSummary,
		days,
		pauseQuotas,
		personalization,
		...(generationMeta ? { generationMeta } : {}),
	};
}

function mergeScheduleIntoIntake(
	existing: IntakeProfile | null,
	input: {
		preferredStudyDays?: number[];
		weeklyStudyDays?: number;
		preferredPace?: IntakeProfile["preferredPace"];
		weeklyHours?: IntakeProfile["weeklyHours"];
		preferredSchedule?: IntakeProfile["preferredSchedule"];
		preparationPreferences?: string[];
		goals?: string | null;
	},
): IntakeProfile {
	const base: IntakeProfile = existing ?? {
		educationLevel: "bachelors",
		currentStatus: "recent_graduate",
		technicalSkills: [],
		weeklyHours: "10_15",
		preferredSchedule: "weekday_evenings",
		preparationPreferences: [],
	};

	const nextPreferredDays =
		input.preferredStudyDays !== undefined
			? Array.from(new Set(input.preferredStudyDays)).sort((a, b) => a - b)
			: resolvePreferredStudyDays(base);

	const nextWeeklyStudyDays = input.weeklyStudyDays ?? nextPreferredDays.length;
	const nextPace = input.preferredPace ?? resolvePreferredPace(base);
	const nextWeeklyHours =
		input.weeklyHours ??
		base.weeklyHours ??
		deriveWeeklyHoursFromPace(nextPace);
	const nextSchedule =
		input.preferredSchedule ??
		base.preferredSchedule ??
		defaultStudyScheduleFromDays(nextPreferredDays);

	return {
		...base,
		weeklyStudyDays: nextWeeklyStudyDays,
		preferredStudyDays: nextPreferredDays,
		preferredPace: nextPace,
		weeklyHours: nextWeeklyHours,
		preferredSchedule: nextSchedule,
		preparationPreferences:
			input.preparationPreferences ?? base.preparationPreferences,
		goals:
			input.goals === null
				? undefined
				: input.goals !== undefined
					? input.goals.trim() || undefined
					: base.goals,
	};
}

function applyWeeklyGenerationToRecord(params: {
	record: LearnerRecord;
	enrollment: Enrollment;
	weekBounds: DhakaWeekBounds;
	preferredStudyDays: readonly number[];
	preferredPace: NonNullable<IntakeProfile["preferredPace"]>;
	regenerate: boolean;
	asOfDate: Date;
}): {
	nextSprintDays: StoredSprintDay[];
	generationMeta: NonNullable<SprintWeekResponse["generationMeta"]>;
} {
	const {
		record,
		enrollment,
		weekBounds,
		preferredStudyDays,
		preferredPace,
		regenerate,
		asOfDate,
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
	for (const dateStr of weekBounds.calendarDates) {
		if (dateStr < todayDhaka) {
			lockedDates.add(dateStr);
			continue;
		}
		if (passExpiryDate && dateStr > passExpiryDate) {
			lockedDates.add(dateStr);
			continue;
		}
		const existing = existingByDate.get(dateStr);
		if (
			existing &&
			(!regenerate || isSprintDayLockedForRegeneration(existing))
		) {
			lockedDates.add(dateStr);
		}
	}

	const track = findTrack(enrollment.careerTrackSlug);
	const draft = buildDeterministicWeeklyPlan({
		enrollment,
		track,
		report: record.report,
		weekBounds,
		preferredStudyDays,
		preferredPace,
		lockedDates,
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

		if (existing) {
			if (!regenerate || isSprintDayLockedForRegeneration(existing)) {
				preservedDaysCount += 1;
				continue;
			}

			updatedMap.set(calendarDate, {
				...existing,
				sprintWeekNumber: draftDay.sprintWeekNumber,
				dayType: draftDay.dayType,
				pauseStatus: "none",
				pauseReviewRequestId: null,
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
	};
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
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
				const todayDhaka = toDhakaDateString(now);

				// For expired learners, default to the latest week that has Sprint history (or current week if none)
				let weekBounds = getDhakaWeekBoundsForDate(enrollment, todayDhaka);
				if (isPassExpired(enrollment, now) && record.sprintDays.length > 0) {
					const latestWeek = Math.max(
						...record.sprintDays.map((day) => day.sprintWeekNumber),
					);
					weekBounds = getDhakaWeekBoundsForWeekNumber(enrollment, latestWeek);
				}

				return assembleSprintWeek({ record, weekBounds, asOfDate: now });
			},
			"Current weekly Sprint fetched successfully.",
			240,
		);
	},

	getSprintWeek(weekNumber: number) {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const safeWeek = Math.max(1, Math.min(104, Math.floor(weekNumber)));
				const weekBounds = getDhakaWeekBoundsForWeekNumber(
					enrollment,
					safeWeek,
				);
				return assembleSprintWeek({ record, weekBounds });
			},
			`Sprint week ${weekNumber} fetched successfully.`,
			200,
		);
	},

	generateWeeklySprint(input: GenerateSprintInput = {}) {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
				assertActivePaidPass(
					enrollment,
					now,
					"generate a personalized weekly Sprint",
				);

				const updatedProfile = mergeScheduleIntoIntake(
					enrollment.intakeProfile,
					{
						preferredStudyDays: input.preferredStudyDays,
						preferredPace: input.preferredPace,
						weeklyHours: input.weeklyHours,
						preferredSchedule: input.preferredSchedule,
						preparationPreferences: input.preparationPreferences,
						goals: input.goals,
					},
				);

				const updatedEnrollment: Enrollment = {
					...enrollment,
					intakeProfile: updatedProfile,
				};

				const todayDhaka = toDhakaDateString(now);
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

				const preferredStudyDays = resolvePreferredStudyDays(
					updatedProfile,
					input.preferredStudyDays,
				);
				const preferredPace = resolvePreferredPace(updatedProfile);

				const { nextSprintDays, generationMeta } =
					applyWeeklyGenerationToRecord({
						record,
						enrollment: updatedEnrollment,
						weekBounds,
						preferredStudyDays,
						preferredPace,
						regenerate: Boolean(input.regenerate),
						asOfDate: now,
					});

				const nextRecord: LearnerRecord = {
					...record,
					enrollment: updatedEnrollment,
					sprintDays: nextSprintDays,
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
			420,
		);
	},

	updateSprintSchedule(input: UpdateSprintScheduleInput) {
		return mockApi(
			(): UpdateSprintScheduleResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
				assertActivePaidPass(
					enrollment,
					now,
					"update your preparation schedule",
				);

				if (
					input.preferredStudyDays &&
					(input.preferredStudyDays.length < 1 ||
						input.preferredStudyDays.length > 7)
				) {
					apiFail(
						"VALIDATION_ERROR",
						"Select between 1 and 7 preparation days per week.",
					);
				}

				const nextProfile = mergeScheduleIntoIntake(
					enrollment.intakeProfile,
					input,
				);
				const updatedEnrollment: Enrollment = {
					...enrollment,
					intakeProfile: nextProfile,
				};

				const todayDhaka = toDhakaDateString(now);
				const passExpiryDate = updatedEnrollment.passExpiresAt
					? toDhakaDateString(updatedEnrollment.passExpiresAt)
					: null;
				const currentWeekBounds = getDhakaWeekBoundsForDate(
					updatedEnrollment,
					todayDhaka,
				);

				let workingRecord: LearnerRecord = {
					...record,
					enrollment: updatedEnrollment,
				};
				let currentWeekUpdated = false;
				let nextWeekUpdated = false;
				let currentWeekMeta: SprintWeekResponse["generationMeta"] | undefined;

				const preferredStudyDays = resolvePreferredStudyDays(
					nextProfile,
					input.preferredStudyDays,
				);
				const preferredPace = resolvePreferredPace(nextProfile);

				if (input.applyToCurrentWeek !== false) {
					const hasCurrentWeek = workingRecord.sprintDays.some((day) =>
						currentWeekBounds.calendarDates.includes(day.calendarDate),
					);
					if (
						hasCurrentWeek &&
						(!passExpiryDate ||
							currentWeekBounds.weekStartDate <= passExpiryDate)
					) {
						const applied = applyWeeklyGenerationToRecord({
							record: workingRecord,
							enrollment: updatedEnrollment,
							weekBounds: currentWeekBounds,
							preferredStudyDays,
							preferredPace,
							regenerate: true,
							asOfDate: now,
						});
						workingRecord = {
							...workingRecord,
							sprintDays: applied.nextSprintDays,
						};
						currentWeekMeta = applied.generationMeta;
						currentWeekUpdated =
							applied.generationMeta.createdDaysCount +
								applied.generationMeta.updatedDaysCount >
							0;
					}
				}

				if (input.applyToNextWeek) {
					const nextWeekStart = addCalendarDays(
						currentWeekBounds.weekStartDate,
						7,
					);
					if (!passExpiryDate || nextWeekStart <= passExpiryDate) {
						const nextWeekBounds = getDhakaWeekBoundsForDate(
							updatedEnrollment,
							nextWeekStart,
						);
						const applied = applyWeeklyGenerationToRecord({
							record: workingRecord,
							enrollment: updatedEnrollment,
							weekBounds: nextWeekBounds,
							preferredStudyDays,
							preferredPace,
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
					}
				}

				learnerStore.write(user.id, workingRecord);

				return {
					enrollmentId: updatedEnrollment.id,
					intakeProfile: nextProfile,
					mandatoryAssessmentsPreserved: true,
					passExpiresAtUnchanged: true,
					currentWeekUpdated,
					nextWeekUpdated,
					currentWeekSprint: assembleSprintWeek({
						record: workingRecord,
						weekBounds: currentWeekBounds,
						asOfDate: now,
						generationMeta: currentWeekMeta,
					}),
				};
			},
			"Preparation schedule updated while preserving completed activity and approved pauses.",
			380,
		);
	},

	/**
	 * Reusable mock preparation activity service compatible with backend
	 * `POST /sprints/enrollments/:enrollmentId/activity` (`recordPreparationActivity`).
	 * Supports focused duration, task completion (when eligible), active-day qualification,
	 * Streak calculation, and duplicate prevention via idempotency keys.
	 * Never awards Mastery, XP, or Readiness points for arbitrary clicks.
	 */
	recordPreparationActivity(input: RecordPreparationActivityInput) {
		return mockApi(
			(): RecordPreparationActivityResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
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

				// Duplicate activity prevention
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
						? formatSprintDayView(existingDay)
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
					sprintDay: formatSprintDayView(updatedDay),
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
			320,
		);
	},

	getPauseSummary() {
		return mockApi(
			() => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				return buildPauseQuotaSummary({
					enrollment,
					sprintDaysList: record.sprintDays,
				});
			},
			"Pause summary fetched successfully.",
			220,
		);
	},

	declareSelfPause(input: DeclareSelfPauseInput) {
		return mockApi(
			(): DeclareSelfPauseResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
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

				// Enforce configured pause_limits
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

				const updatedMap = new Map<string, StoredSprintDay>(existingByDate);
				const affectedDays: StoredSprintDay[] = [];

				for (const dateStr of requestedDates) {
					const existing = updatedMap.get(dateStr);
					const nextDay: StoredSprintDay = existing
						? {
								...existing,
								dayType: input.dayType,
								pauseStatus: "self_declared",
								pauseReviewRequestId: null,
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
					dayType: input.dayType,
					pauseStatus: "self_declared",
					startDate,
					endDate,
					affectedDates: requestedDates,
					passExpiresAtUnchanged: true,
					passExpiresAt: enrollment.passExpiresAt,
					streak,
					pauseQuotas,
					days: affectedDays.map(formatSprintDayView),
				};
			},
			"Pause saved. Pass expiry remains unchanged.",
			320,
		);
	},

	cancelSelfPause(calendarDate: string) {
		return mockApi(
			(): CancelSelfPauseResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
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
					day: formatSprintDayView(updatedDay),
					streak,
					pauseQuotas,
				};
			},
			"Pause cancelled and day restored to your plan.",
			300,
		);
	},

	submitExtendedPauseRequest(input: RequestExtendedPauseInput) {
		return mockApi(
			(): SubmitExtendedPauseResult => {
				const user = requireLearnerSession();
				const record = learnerStore.read(user.id);
				const enrollment = requireEnrollment(record);
				const now = new Date();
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
					if (
						existing &&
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
				});

				return {
					reviewRequest,
					affectedDays: affectedDays.map(formatSprintDayView),
					passExpiresAtUnchanged: true,
					passExpiresAt: enrollment.passExpiresAt,
					policyNotice: EXTENDED_PAUSE_POLICY_NOTICE,
				};
			},
			"Extended pause request submitted for Platform Admin review.",
			380,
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
			200,
		);
	},
};

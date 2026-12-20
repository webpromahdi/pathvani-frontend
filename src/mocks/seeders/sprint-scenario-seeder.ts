import type { CareerTrack } from "@/api/contracts/career-track";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import type { LearnerScenario } from "@/api/contracts/learner/learner";
import type {
	ExtendedPauseRequestView,
	PendingScheduleChange,
	StoredPauseRecord,
	StoredSprintDay,
} from "@/api/contracts/learner/sprint";
import type { SanitizedPaymentRecord } from "@/api/contracts/learner/subscription";
import {
	addCalendarDays,
	addCalendarMonthsInDhaka,
	computeSprintWeekNumber,
	enumerateCalendarDates,
	getDhakaWeekBoundsForDate,
	getIsoDayOfWeek,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { subscriptionPlanConfig } from "@/mocks/config/policy-defaults";
import {
	buildSprintExampleDays,
	buildSprintExampleIntakeProfile,
	SPRINT_EXAMPLE_FIXTURE,
} from "@/mocks/data/sprint-example-fixture";
import {
	buildDeterministicWeeklyPlan,
	computeEnrollmentStreak,
	computeTotalWeeklyMinutes,
	deriveDaySummary,
	resolveDailyMinutes,
	resolvePreferredPace,
	resolvePreferredStudyDays,
} from "@/mocks/engines/sprint-engine";
import { hydratePhase4ScenarioState } from "@/mocks/seeders/phase4-scenario-seeder";
import { batchStore } from "@/mocks/stores/batch-store";
import type { LearnerRecord } from "@/mocks/stores/learner-store";

export type SprintScenarioKey =
	| "sprint_generating"
	| "sprint_generation_failed"
	| "sprint_active_demo"
	| "sprint_partial"
	| "sprint_rest_day"
	| "sprint_all_done_today"
	| "sprint_week_completed"
	| "sprint_next_week_updated"
	| "sprint_pause_pending"
	| "sprint_pause_active_exam"
	| "sprint_pause_resumed";

const SPRINT_SCENARIOS = new Set<string>([
	"sprint_generating",
	"sprint_generation_failed",
	"sprint_active_demo",
	"sprint_partial",
	"sprint_rest_day",
	"sprint_all_done_today",
	"sprint_week_completed",
	"sprint_next_week_updated",
	"sprint_pause_pending",
	"sprint_pause_active_exam",
	"sprint_pause_resumed",
]);

export function isSprintScenario(
	scenario: LearnerScenario,
): scenario is SprintScenarioKey {
	return SPRINT_SCENARIOS.has(scenario);
}

interface BuildSprintScenarioParams {
	scenario: SprintScenarioKey;
	record: LearnerRecord;
	enrollment: Enrollment;
	track: CareerTrack;
	report: SkillGapReport;
	learnerId: string;
	createPayment: (params: {
		id: string;
		activatedAt: string;
		expiresAt: string;
		batchPlacement: SanitizedPaymentRecord["batchPlacement"];
	}) => SanitizedPaymentRecord;
}

function seedActiveCurrentWeek(params: {
	enrollment: Enrollment;
	track: CareerTrack;
	report: SkillGapReport;
	todayDhaka: string;
	completePastDays?: boolean;
}): StoredSprintDay[] {
	const {
		enrollment,
		track,
		report,
		todayDhaka,
		completePastDays = true,
	} = params;
	const bounds = getDhakaWeekBoundsForDate(enrollment, todayDhaka);
	const preferredStudyDays = resolvePreferredStudyDays(
		enrollment.intakeProfile,
	);
	const preferredPace = resolvePreferredPace(enrollment.intakeProfile);
	const dailyMinutes = resolveDailyMinutes(enrollment.intakeProfile);

	const draft = buildDeterministicWeeklyPlan({
		enrollment,
		track,
		report,
		weekBounds: bounds,
		preferredStudyDays,
		preferredPace,
		dailyMinutes,
		lockedDates: new Set(),
		todayDate: todayDhaka,
	});

	return draft.days.map((day) => {
		const isPast = day.calendarDate < todayDhaka;
		const shouldComplete =
			completePastDays && isPast && day.dayType === "planned";
		const tasks = day.plannedTasks.map((task) =>
			shouldComplete
				? {
						...task,
						completed: true,
						status: "completed" as const,
						actionHint: "view_results" as const,
					}
				: task,
		);
		const focusedMinutes = shouldComplete
			? Math.max(
					25,
					tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0),
				)
			: 0;
		return {
			id: `sday_${enrollment.id}_${day.calendarDate}`,
			enrollmentId: enrollment.id,
			userId: enrollment.learnerId,
			calendarDate: day.calendarDate,
			sprintWeekNumber: day.sprintWeekNumber,
			dayType: day.dayType,
			pauseStatus: "none",
			pauseReviewRequestId: null,
			daySummary: day.daySummary,
			plannedBudgetMinutes: day.plannedBudgetMinutes,
			plannedTasks: tasks,
			focusedMinutes,
			isActiveDay: shouldComplete,
		};
	});
}

export function buildSprintScenarioRecord(
	params: BuildSprintScenarioParams,
): LearnerRecord {
	const {
		scenario,
		record,
		enrollment,
		track,
		report,
		learnerId,
		createPayment,
	} = params;

	// 1. Reference midweek demo (Sprint-Example.json)
	if (scenario === "sprint_active_demo") {
		const refNow = new Date(SPRINT_EXAMPLE_FIXTURE.nowIso);
		const activatedAt = SPRINT_EXAMPLE_FIXTURE.passStartedAtIso;
		const expiresAt = SPRINT_EXAMPLE_FIXTURE.passExpiresAtIso;
		const placement = batchStore.placeEnrollmentInOpenBatch({
			enrollmentId: enrollment.id,
			careerTrackSlug: track.slug,
			careerTrackName: track.title,
			joinedAt: activatedAt,
			now: refNow,
		});

		enrollment.accessTier = "paid_pass";
		enrollment.status = "active";
		enrollment.passStartedAt = activatedAt;
		enrollment.passExpiresAt = expiresAt;
		enrollment.batchId = placement.batch.id;
		enrollment.batchJoinedAt = activatedAt;
		enrollment.intakeProfile = buildSprintExampleIntakeProfile(
			enrollment.intakeProfile!,
		);

		record.mockReferenceNowIso = SPRINT_EXAMPLE_FIXTURE.nowIso;
		record.sprintSetupCompleted = true;
		record.sprintWhyFocusOverride = SPRINT_EXAMPLE_FIXTURE.focus;
		record.sprintDays = buildSprintExampleDays(enrollment.id, learnerId);
		record.payments = [
			createPayment({
				id: `pay_sprint_demo_${learnerId}`,
				activatedAt,
				expiresAt,
				batchPlacement: {
					batchId: placement.batch.id,
					batchCode: placement.batch.code,
					batchName: placement.batch.name,
					autoCreatedBatch: placement.autoCreatedBatch,
					alreadyPlaced: placement.alreadyPlaced,
				},
			}),
		];

		const hydrated = hydratePhase4ScenarioState(record, "paid", refNow);
		// Ensure an in-progress Career Quest draft exists for "Database transactions" (be-m-acid-transactions)
		const draftTime = SPRINT_EXAMPLE_FIXTURE.nowIso;
		const existingAcidDraft = hydrated.missionAttempts.some(
			(a) =>
				a.missionId === "be-m-acid-transactions" && a.status === "in_progress",
		);
		if (!existingAcidDraft) {
			hydrated.missionAttempts.push({
				id: `matt_demo_acid_${learnerId}`,
				enrollmentId: enrollment.id,
				userId: learnerId,
				missionId: "be-m-acid-transactions",
				packId: "rkp_backend_v1",
				packVersion: "1.0.0",
				attemptNumber: 1,
				status: "in_progress",
				currentStage: "challenge",
				savedState: {
					challengeIndex: 0,
					sprintTaskId: "demo-5",
				},
				responses: {},
				usedHint: false,
				usedWorkedExample: false,
				usedReview: false,
				usedSimplerPractice: false,
				isEquivalentRetry: false,
				assistanceEvents: [],
				isIndependent: true,
				isScoringEligible: true,
				score: null,
				passed: false,
				xpAwarded: 0,
				xpCapNote: null,
				aiEvaluation: null,
				startedAt: draftTime,
				lastSavedAt: draftTime,
				submittedAt: null,
			});
		}
		return hydrated;
	}

	const now = new Date();
	const todayDhaka = toDhakaDateString(now);
	const todayIsoDow = getIsoDayOfWeek(todayDhaka);
	const activatedAt = new Date(
		now.getTime() - 12 * 24 * 60 * 60 * 1000,
	).toISOString();
	const expiresAt = addCalendarMonthsInDhaka(
		activatedAt,
		subscriptionPlanConfig.durationMonths,
	);
	const placement = batchStore.placeEnrollmentInOpenBatch({
		enrollmentId: enrollment.id,
		careerTrackSlug: track.slug,
		careerTrackName: track.title,
		joinedAt: activatedAt,
		now,
	});

	enrollment.accessTier = "paid_pass";
	enrollment.status = "active";
	enrollment.passStartedAt = activatedAt;
	enrollment.passExpiresAt = expiresAt;
	enrollment.batchId = placement.batch.id;
	enrollment.batchJoinedAt = activatedAt;

	record.payments = [
		createPayment({
			id: `pay_${scenario}_${learnerId}`,
			activatedAt,
			expiresAt,
			batchPlacement: {
				batchId: placement.batch.id,
				batchCode: placement.batch.code,
				batchName: placement.batch.name,
				autoCreatedBatch: placement.autoCreatedBatch,
				alreadyPlaced: placement.alreadyPlaced,
			},
		}),
	];

	// 2. Generating / Generation Failure preview states (incomplete setup with saved preferences)
	if (
		scenario === "sprint_generating" ||
		scenario === "sprint_generation_failed"
	) {
		enrollment.intakeProfile = {
			...enrollment.intakeProfile!,
			weeklyStudyDays: 5,
			preferredStudyDays: [1, 2, 3, 4, 6],
			dailyMinutes: 45,
			dailyMinuteOverrides: {},
			preferredPace: "standard",
			preparationGoal: "balanced",
			upcomingInterviewDate: null,
		};
		record.sprintSetupCompleted = false;
		record.sprintDays = [];
		record.devFlags.sprintViewHint =
			scenario === "sprint_generating" ? "generating" : "generation_failed";
		record.devFlags.failNextSprintGeneration = false;
		return hydratePhase4ScenarioState(record, "paid_new", now);
	}

	// Ensure default study days include or exclude today according to the scenario
	const defaultDaysWithToday = Array.from(new Set([1, 2, 3, 4, 6, todayIsoDow]))
		.sort((a, b) => a - b)
		.slice(0, 5);
	if (!defaultDaysWithToday.includes(todayIsoDow)) {
		defaultDaysWithToday[defaultDaysWithToday.length - 1] = todayIsoDow;
		defaultDaysWithToday.sort((a, b) => a - b);
	}

	const restDaysExcludingToday = [1, 2, 3, 4, 5, 6, 7]
		.filter((d) => d !== todayIsoDow)
		.slice(0, 5);

	enrollment.intakeProfile = {
		...enrollment.intakeProfile!,
		weeklyStudyDays:
			scenario === "sprint_rest_day"
				? restDaysExcludingToday.length
				: defaultDaysWithToday.length,
		preferredStudyDays:
			scenario === "sprint_rest_day"
				? restDaysExcludingToday
				: defaultDaysWithToday,
		dailyMinutes: 45,
		dailyMinuteOverrides: {},
		preferredPace: "standard",
		preparationGoal: "balanced",
		upcomingInterviewDate: null,
	};

	const weekDays = seedActiveCurrentWeek({
		enrollment,
		track,
		report,
		todayDhaka,
		completePastDays: true,
	});
	record.sprintSetupCompleted = true;

	// 3. Partially completed Sprint
	if (scenario === "sprint_partial") {
		for (const day of weekDays) {
			if (day.calendarDate === todayDhaka && day.plannedTasks.length > 0) {
				day.plannedTasks = day.plannedTasks.map((t, idx) => {
					if (idx === 0) {
						return {
							...t,
							completed: true,
							status: "completed",
							actionHint: "view_results",
						};
					}
					if (idx === 1) {
						return {
							...t,
							status: "in_progress",
							actionHint: "resume",
						};
					}
					return t;
				});
				day.focusedMinutes = day.plannedTasks[0]?.estimatedMinutes ?? 10;
				day.isActiveDay = day.focusedMinutes >= 10;
			}
		}
		record.sprintDays = weekDays;
	} else if (scenario === "sprint_rest_day") {
		// 4. Today is a scheduled rest day
		record.sprintDays = weekDays.map((day) =>
			day.calendarDate === todayDhaka
				? {
						...day,
						dayType: "rest",
						pauseStatus: "none",
						daySummary: "Rest day",
						plannedBudgetMinutes: 0,
						plannedTasks: [],
					}
				: day,
		);
	} else if (scenario === "sprint_all_done_today") {
		// 5. All activities scheduled for today are completed; upcoming days remain planned
		record.sprintDays = weekDays.map((day) => {
			if (day.calendarDate !== todayDhaka) return day;
			const completedTasks = day.plannedTasks.map((t) => ({
				...t,
				completed: true,
				status: "completed" as const,
				actionHint: "view_results" as const,
			}));
			return {
				...day,
				plannedTasks: completedTasks,
				focusedMinutes: Math.max(
					30,
					completedTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0),
				),
				isActiveDay: true,
			};
		});
	} else if (scenario === "sprint_week_completed") {
		// 6. All planned activities across the entire Monday–Sunday week are completed (100%)
		record.sprintDays = weekDays.map((day) => {
			if (day.dayType !== "planned" || day.plannedTasks.length === 0)
				return day;
			const completedTasks = day.plannedTasks.map((t) => ({
				...t,
				completed: true,
				status: "completed" as const,
				actionHint: "view_results" as const,
			}));
			return {
				...day,
				plannedTasks: completedTasks,
				focusedMinutes: Math.max(
					30,
					completedTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0),
				),
				isActiveDay: true,
			};
		});
	} else if (scenario === "sprint_next_week_updated") {
		// 7. Current week active and untouched; next-week schedule update persisted
		const currentBounds = getDhakaWeekBoundsForDate(enrollment, todayDhaka);
		const nextWeekStart = addCalendarDays(currentBounds.weekStartDate, 7);
		const nextDays = [1, 2, 4, 6];
		const nextMinutes = 60;
		const pending: PendingScheduleChange = {
			effectiveWeekStartDate: nextWeekStart,
			preferredStudyDays: nextDays,
			dailyMinutes: nextMinutes,
			dailyMinuteOverrides: {},
			preferredPace: "intensive",
			preparationGoal: "interview_performance",
			upcomingInterviewDate: null,
			totalWeeklyMinutes: computeTotalWeeklyMinutes(nextDays, nextMinutes, {}),
			updatedAt: now.toISOString(),
		};

		const nextWeekBounds = getDhakaWeekBoundsForDate(enrollment, nextWeekStart);
		const nextDraft = buildDeterministicWeeklyPlan({
			enrollment,
			track,
			report,
			weekBounds: nextWeekBounds,
			preferredStudyDays: nextDays,
			preferredPace: "intensive",
			dailyMinutes: nextMinutes,
			preparationGoal: "interview_performance",
			lockedDates: new Set(),
			todayDate: todayDhaka,
		});
		const nextWeekStored: StoredSprintDay[] = nextDraft.days.map((day) => ({
			id: `sday_${enrollment.id}_${day.calendarDate}`,
			enrollmentId: enrollment.id,
			userId: enrollment.learnerId,
			calendarDate: day.calendarDate,
			sprintWeekNumber: day.sprintWeekNumber,
			dayType: day.dayType,
			pauseStatus: "none",
			pauseReviewRequestId: null,
			daySummary: day.daySummary,
			plannedBudgetMinutes: day.plannedBudgetMinutes,
			plannedTasks: day.plannedTasks,
			focusedMinutes: 0,
			isActiveDay: false,
		}));

		record.pendingNextWeekSchedule = pending;
		record.sprintDays = [...weekDays, ...nextWeekStored];
	} else if (scenario === "sprint_pause_pending") {
		// 8. Extended pause (>7 consecutive days) submitted as pending admin approval
		const startDate = addCalendarDays(todayDhaka, 3);
		const endDate = addCalendarDays(todayDhaka, 11);
		const dates = enumerateCalendarDates(startDate, endDate);
		const reqId = `rev_ep_pending_sprint_${learnerId}`;
		const req: ExtendedPauseRequestView = {
			id: reqId,
			requestType: "extended_pause",
			status: "open",
			enrollmentId: enrollment.id,
			submittedByUserId: learnerId,
			reason:
				"University semester final exams spanning 9 consecutive days across labs and written papers.",
			pauseCategory: "exam",
			startDate,
			endDate,
			requestedDays: dates.length,
			calendarDates: dates,
			doesNotExtendPassExpiry: true,
			resolutionNote: null,
			resolvedAt: null,
			createdAt: now.toISOString(),
			updatedAt: now.toISOString(),
		};
		const pauseRec: StoredPauseRecord = {
			id: `pr_${reqId}`,
			enrollmentId: enrollment.id,
			reasonType: "examination",
			startDate,
			endDate,
			requiresApproval: true,
			status: "pending_approval",
			reviewRequestId: reqId,
			note: req.reason,
			resolutionNote: null,
			resumedAt: null,
			createdAt: now.toISOString(),
		};

		const dayMap = new Map(weekDays.map((d) => [d.calendarDate, d]));
		for (const dateStr of dates) {
			const existing = dayMap.get(dateStr);
			// Pending approval MUST NOT clear planned tasks or suspend work!
			dayMap.set(dateStr, {
				id: existing?.id ?? `sday_${enrollment.id}_${dateStr}`,
				enrollmentId: enrollment.id,
				userId: learnerId,
				calendarDate: dateStr,
				sprintWeekNumber: computeSprintWeekNumber(enrollment, dateStr),
				dayType: "extended_pause",
				pauseStatus: "pending_approval",
				pauseReviewRequestId: reqId,
				daySummary: "Pause pending",
				plannedBudgetMinutes: existing?.plannedBudgetMinutes ?? 45,
				plannedTasks: existing?.plannedTasks ?? [],
				focusedMinutes: existing?.focusedMinutes ?? 0,
				isActiveDay: existing?.isActiveDay ?? false,
			});
		}
		record.sprintDays = Array.from(dayMap.values()).sort((a, b) =>
			a.calendarDate.localeCompare(b.calendarDate),
		);
		record.extendedPauseRequests = [req];
		record.pauseRecords = [pauseRec];
	} else if (scenario === "sprint_pause_active_exam") {
		// 9. Active examination pause covering today through +2 days
		const startDate = todayDhaka;
		const endDate = addCalendarDays(todayDhaka, 2);
		const dates = enumerateCalendarDates(startDate, endDate);
		const pauseRec: StoredPauseRecord = {
			id: `pr_active_exam_${learnerId}`,
			enrollmentId: enrollment.id,
			reasonType: "examination",
			startDate,
			endDate,
			requiresApproval: false,
			status: "confirmed",
			reviewRequestId: null,
			note: "Midterm examinations",
			resolutionNote: null,
			resumedAt: null,
			createdAt: now.toISOString(),
		};

		const dayMap = new Map(weekDays.map((d) => [d.calendarDate, d]));
		for (const dateStr of dates) {
			const existing = dayMap.get(dateStr);
			dayMap.set(dateStr, {
				id: existing?.id ?? `sday_${enrollment.id}_${dateStr}`,
				enrollmentId: enrollment.id,
				userId: learnerId,
				calendarDate: dateStr,
				sprintWeekNumber: computeSprintWeekNumber(enrollment, dateStr),
				dayType: "exam_pause",
				pauseStatus: "self_declared",
				pauseReviewRequestId: null,
				daySummary: deriveDaySummary({
					dayType: "exam_pause",
					pauseStatus: "self_declared",
					plannedTasks: [],
				}),
				plannedBudgetMinutes: 0,
				plannedTasks: [],
				focusedMinutes: 0,
				isActiveDay: false,
				note: "Midterm examinations",
			});
		}
		record.sprintDays = Array.from(dayMap.values()).sort((a, b) =>
			a.calendarDate.localeCompare(b.calendarDate),
		);
		record.pauseRecords = [pauseRec];
	} else if (scenario === "sprint_pause_resumed") {
		// 10. Early resumption today from an examination pause that began 2 days ago
		const pauseStart = addCalendarDays(todayDhaka, -2);
		const pauseEnd = addCalendarDays(todayDhaka, 1);
		const pastPausedDates = enumerateCalendarDates(
			pauseStart,
			addCalendarDays(todayDhaka, -1),
		);
		const pauseRec: StoredPauseRecord = {
			id: `pr_resumed_exam_${learnerId}`,
			enrollmentId: enrollment.id,
			reasonType: "examination",
			startDate: pauseStart,
			endDate: pauseEnd,
			requiresApproval: false,
			status: "resumed_early",
			reviewRequestId: null,
			note: "Finished exams ahead of schedule",
			resolutionNote: null,
			resumedAt: now.toISOString(),
			createdAt: new Date(
				now.getTime() - 3 * 24 * 60 * 60 * 1000,
			).toISOString(),
		};

		const dayMap = new Map(weekDays.map((d) => [d.calendarDate, d]));
		for (const dateStr of pastPausedDates) {
			const existing = dayMap.get(dateStr);
			dayMap.set(dateStr, {
				id: existing?.id ?? `sday_${enrollment.id}_${dateStr}`,
				enrollmentId: enrollment.id,
				userId: learnerId,
				calendarDate: dateStr,
				sprintWeekNumber: computeSprintWeekNumber(enrollment, dateStr),
				dayType: "exam_pause",
				pauseStatus: "self_declared",
				pauseReviewRequestId: null,
				daySummary: "Paused (Exam)",
				plannedBudgetMinutes: 0,
				plannedTasks: [],
				focusedMinutes: 0,
				isActiveDay: false,
				note: "Midterm examination pause",
			});
		}
		const todayDay = dayMap.get(todayDhaka);
		if (todayDay) {
			dayMap.set(todayDhaka, {
				...todayDay,
				resumedEarly: true,
			});
		}
		record.sprintDays = Array.from(dayMap.values()).sort((a, b) =>
			a.calendarDate.localeCompare(b.calendarDate),
		);
		record.pauseRecords = [pauseRec];
	}

	const streak = computeEnrollmentStreak({
		enrollment,
		sprintDaysList: record.sprintDays,
		asOfDate: now,
	});
	enrollment.currentStreak = streak.currentStreak;
	enrollment.longestStreak = Math.max(streak.longestStreak, 4);

	return hydratePhase4ScenarioState(record, "paid", now);
}

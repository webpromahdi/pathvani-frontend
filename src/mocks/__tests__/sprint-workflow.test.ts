import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { httpSessionStore } from "@/api/auth-session-store";
import type { LearnerScenario } from "@/api/contracts/learner/learner";
import {
	computePausePreview,
	computeWeeklyCommitment,
	formatDurationCompact,
	formatSprintWeekRange,
	type SprintScheduleDraft,
	validateScheduleDraft,
} from "@/features/learner/sprint/lib/sprint-schedule";
import { addCalendarDays, getIsoDayOfWeek } from "@/lib/dhaka-date";
import { SPRINT_EXAMPLE_FIXTURE } from "@/mocks/data/sprint-example-fixture";
import { computeFullScoringEvaluation } from "@/mocks/engines/scoring-engine";
import { devScenarioService } from "@/mocks/handlers/learner/dev-scenario.handler";
import { sprintService } from "@/mocks/handlers/learner/sprint.handler";
import { unwrap } from "@/mocks/runtime";
import { learnerStore } from "@/mocks/stores/learner-store";

function loginAsTestLearner(id = "usr_sprint_test") {
	httpSessionStore.setSession({
		user: {
			id,
			fullName: "Pathvani Tester Learner",
			email: `${id}@pathvani.test`,
			role: "learner",
			status: "active",
			provider: "password",
			authProvider: "credential",
			mustChangePassword: false,
			onboardingComplete: true,
		},
		issuedAt: new Date().toISOString(),
	});
	return id;
}

describe("Weekly Sprint — Reference Fixture, Weekly Totals & Per-Day Overrides", () => {
	it("reproduces Sprint-Example.json totals, date boundaries, and pause preview dynamically", async () => {
		loginAsTestLearner("usr_sprint_demo");
		await unwrap(
			devScenarioService.applyScenario(
				"sprint_active_demo",
				"backend-developer",
			),
		);

		const sprint = await unwrap(sprintService.getCurrentWeekSprint());

		assert.equal(sprint.careerTrackName, SPRINT_EXAMPLE_FIXTURE.roleTitle);
		assert.equal(sprint.timezone, "Asia/Dhaka");
		assert.equal(sprint.todayDate, "2026-12-23");
		assert.equal(sprint.week.weekStartDate, "2026-12-21");
		assert.equal(sprint.week.weekEndDate, "2026-12-27");
		assert.equal(
			formatSprintWeekRange(sprint.week.weekStartDate, sprint.week.weekEndDate),
			"21–27 Dec 2026",
		);
		assert.equal(
			sprint.metrics.totalPlannedMinutes,
			SPRINT_EXAMPLE_FIXTURE.expected.plannedMinutes,
		);
		assert.equal(
			formatDurationCompact(sprint.metrics.totalPlannedMinutes),
			"3h 45m",
		);
		assert.equal(
			sprint.metrics.plannedDaysCount,
			SPRINT_EXAMPLE_FIXTURE.expected.plannedDays,
		);
		assert.equal(
			sprint.metrics.totalTasksCount,
			SPRINT_EXAMPLE_FIXTURE.expected.activityCount,
		);
		assert.equal(
			sprint.metrics.completedTasksCount,
			SPRINT_EXAMPLE_FIXTURE.expected.completedCount,
		);
		assert.equal(
			sprint.metrics.taskCompletionRatePercent,
			SPRINT_EXAMPLE_FIXTURE.expected.percent,
		);
		assert.equal(sprint.whyThisSprint.summary, SPRINT_EXAMPLE_FIXTURE.focus);
		assert.equal(
			sprint.pauseQuotas.passWindow.passExpiryDate,
			SPRINT_EXAMPLE_FIXTURE.passExpiresOnDate,
		);

		// Verify Thursday & Saturday keep realistic activity splits rather than inflating checkpoint/interview
		const thu = sprint.days.find((d) => d.calendarDate === "2026-12-24");
		const sat = sprint.days.find((d) => d.calendarDate === "2026-12-26");
		assert.equal(thu?.daySummary, "Peer mock interview");
		assert.equal(thu?.plannedTasks.length, 2);
		assert.equal(
			thu?.plannedTasks.find((t) => t.taskType === "peer_interview")
				?.estimatedMinutes,
			20,
		);
		assert.equal(
			thu?.plannedTasks.find((t) => t.taskType === "peer_interview")?.status,
			"unmatched",
		);
		assert.equal(sat?.daySummary, "Chapter checkpoint");
		assert.equal(
			sat?.plannedTasks.find((t) => t.taskType === "chapter_checkpoint")
				?.estimatedMinutes,
			10,
		);

		// Verify pause preview for 24–27 Dec 2026 matches Sprint-Example.json exactly
		const preview = computePausePreview({
			reasonType: "examination",
			startDate: "2026-12-24",
			endDate: "2026-12-27",
			todayDate: sprint.todayDate,
			preferredStudyDays: sprint.schedulePreferences.preferredStudyDays,
			sprintDays: sprint.days,
			pauseQuotas: sprint.pauseQuotas,
			confirmedAppointments: sprint.confirmedAppointments,
		});
		assert.equal(preview.valid, true);
		assert.equal(preview.calendarDays, 4);
		assert.equal(preview.preparationDays, 2);
		assert.equal(preview.resumeDate, "2026-12-28");
		assert.equal(preview.requiresApproval, false);
	});

	it("calculates weekly totals accurately, supports per-day overrides, and never sums inactive day overrides", () => {
		const uniformDraft: SprintScheduleDraft = {
			preferredStudyDays: [1, 2, 3, 4, 6],
			dailyMinutes: 45,
			isCustomDailyMinutes: false,
			customDailyMinutesText: "",
			dayOverrideInputs: {},
			preferredPace: "standard",
			preparationGoal: "balanced",
			upcomingInterviewDate: "",
		};
		const uniformValidation = validateScheduleDraft(uniformDraft, "2026-12-23");
		assert.equal(uniformValidation.valid, true);
		const uniformSummary = computeWeeklyCommitment(
			uniformDraft,
			uniformValidation,
		);
		assert.equal(uniformSummary.totalMinutes, 225);
		assert.equal(uniformSummary.formattedTotal, "3h 45m");
		assert.equal(uniformSummary.breakdownLabel, "5 days × 45 min");
		assert.deepEqual(uniformSummary.restDayShorts, ["Fri", "Sun"]);

		// Customize Mon=60, Sat=90, AND leave a stale override on unselected Fri=120
		const customDraft: SprintScheduleDraft = {
			...uniformDraft,
			preferredStudyDays: [1, 2, 6],
			dayOverrideInputs: { 1: "60", 5: "120", 6: "90" },
		};
		const customValidation = validateScheduleDraft(customDraft, "2026-12-23");
		assert.equal(customValidation.valid, true);
		assert.equal(customValidation.resolvedOverrides[5], undefined);

		const customSummary = computeWeeklyCommitment(
			customDraft,
			customValidation,
		);
		// 60 (Mon) + 45 (Tue) + 90 (Sat) = 195 min (3h 15m); unselected Fri=120 MUST be excluded!
		assert.equal(customSummary.totalMinutes, 195);
		assert.equal(customSummary.formattedTotal, "3h 15m");
		assert.equal(customSummary.isCustomized, true);
		assert.equal(customSummary.breakdownLabel, "3 days · customized schedule");

		// Reject empty days, invalid custom minutes, and past interview date
		const invalidDraft: SprintScheduleDraft = {
			...uniformDraft,
			preferredStudyDays: [],
			isCustomDailyMinutes: true,
			customDailyMinutesText: "5",
			preparationGoal: "upcoming_interview",
			upcomingInterviewDate: "2026-12-20",
		};
		const invalidCheck = validateScheduleDraft(invalidDraft, "2026-12-23");
		assert.equal(invalidCheck.valid, false);
		assert.ok(invalidCheck.errors.days);
		assert.ok(invalidCheck.errors.dailyMinutes);
		assert.ok(invalidCheck.errors.interviewDate);
	});
});

describe("Weekly Sprint — Generation, Retry, Duplicate Prevention & Time Budget Enforcement", () => {
	it("respects daily time budgets under Intensive pace, prevents past-dated tasks, and blocks duplicate generation", async () => {
		const userId = loginAsTestLearner("usr_sprint_gen");
		await unwrap(
			devScenarioService.applyScenario("paid_new", "backend-developer"),
		);

		// Pin midweek Wednesday 2026-12-23 to test no past-dated tasks
		learnerStore.update(userId, (rec) => ({
			...rec,
			mockReferenceNowIso: "2026-12-23T10:00:00+06:00",
			enrollment: rec.enrollment
				? {
						...rec.enrollment,
						passStartedAt: "2026-12-20T06:00:00.000Z",
						passExpiresAt: "2027-03-20T06:00:00.000Z",
					}
				: null,
		}));

		const generated = await unwrap(
			sprintService.generateWeeklySprint({
				preferredStudyDays: [1, 2, 3, 4, 6],
				dailyMinutes: 30,
				dailyMinuteOverrides: { 4: 45, 6: 60 },
				preferredPace: "intensive",
				preparationGoal: "problem_solving",
				idempotencyKey: "gen_key_1",
			}),
		);

		assert.equal(generated.setupCompleted, true);
		assert.equal(generated.schedulePreferences.dailyMinutes, 30);
		assert.equal(generated.schedulePreferences.totalWeeklyMinutes, 195);

		// Past days (Mon 21, Tue 22) must NOT have generated tasks
		const mon = generated.days.find((d) => d.calendarDate === "2026-12-21");
		const tue = generated.days.find((d) => d.calendarDate === "2026-12-22");
		assert.equal(mon?.plannedTasks.length, 0);
		assert.equal(tue?.plannedTasks.length, 0);

		// Remaining planned days MUST strictly respect daily time budgets even under Intensive pace
		const wed = generated.days.find((d) => d.calendarDate === "2026-12-23");
		const thu = generated.days.find((d) => d.calendarDate === "2026-12-24");
		const sat = generated.days.find((d) => d.calendarDate === "2026-12-26");
		assert.ok(wed && wed.plannedMinutes <= 30);
		assert.ok(thu && thu.plannedMinutes <= 45);
		assert.ok(sat && sat.plannedMinutes <= 60);

		// Duplicate submission with identical idempotency key returns identical tasks without duplication
		const duplicate = await unwrap(
			sprintService.generateWeeklySprint({
				preferredStudyDays: [1, 2, 3, 4, 6],
				dailyMinutes: 30,
				dailyMinuteOverrides: { 4: 45, 6: 60 },
				preferredPace: "intensive",
				preparationGoal: "problem_solving",
				idempotencyKey: "gen_key_1",
			}),
		);
		assert.equal(
			duplicate.metrics.totalTasksCount,
			generated.metrics.totalTasksCount,
		);
	});

	it("preserves existing Sprint data on generation failure and recovers cleanly on retry", async () => {
		loginAsTestLearner("usr_sprint_retry");
		await unwrap(
			devScenarioService.applyScenario("paid_new", "frontend-developer"),
		);

		await unwrap(devScenarioService.setFailNextSprintGeneration(true));

		await assert.rejects(
			() =>
				unwrap(
					sprintService.generateWeeklySprint({
						preferredStudyDays: [1, 3, 5],
						dailyMinutes: 45,
						preferredPace: "standard",
						preparationGoal: "fundamentals",
					}),
				),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "SPRINT_GENERATION_FAILED",
		);

		// Setup must still be incomplete before retry
		const afterFail = await unwrap(sprintService.getCurrentWeekSprint());
		assert.equal(afterFail.setupCompleted, false);

		// Retry succeeds cleanly and persists across reload
		const retried = await unwrap(
			sprintService.generateWeeklySprint({
				preferredStudyDays: [1, 3, 5],
				dailyMinutes: 45,
				preferredPace: "standard",
				preparationGoal: "fundamentals",
			}),
		);
		assert.equal(retried.setupCompleted, true);
		const reloaded = await unwrap(sprintService.getCurrentWeekSprint());
		assert.equal(reloaded.setupCompleted, true);
		assert.equal(
			reloaded.metrics.totalTasksCount,
			retried.metrics.totalTasksCount,
		);
	});

	it("does not treat unanswered diagnostic skills as confirmed weaknesses", async () => {
		const userId = loginAsTestLearner("usr_sprint_unassessed");
		await unwrap(
			devScenarioService.applyScenario("paid_new", "backend-developer"),
		);

		// Mark 'security-scale' as not_assessed (unanswered) and 'data' as assessed weak (30%)
		learnerStore.update(userId, (rec) => ({
			...rec,
			report: rec.report
				? {
						...rec.report,
						skills: rec.report.skills.map((s) =>
							s.skillId === "security-scale"
								? { ...s, proficiency: "not_assessed", estimate: null }
								: s.skillId === "data"
									? { ...s, proficiency: "needs_improvement", estimate: 30 }
									: { ...s, proficiency: "proficient", estimate: 80 },
						),
					}
				: null,
		}));

		const generated = await unwrap(
			sprintService.generateWeeklySprint({
				preferredStudyDays: [1, 2, 3, 4, 5],
				dailyMinutes: 45,
				preferredPace: "standard",
			}),
		);

		const priorityIds = generated.personalization.priorityWeakSkills.map(
			(s) => s.skillId,
		);
		assert.equal(priorityIds[0], "data");
		assert.equal(priorityIds.includes("security-scale"), false);
	});
});

describe("Weekly Sprint — Schedule Edits, Next-Week Persistence & Confirmed Booking Conflicts", () => {
	it("persists next-week schedule changes without modifying any current-week day", async () => {
		loginAsTestLearner("usr_sprint_nextweek");
		await unwrap(
			devScenarioService.applyScenario(
				"sprint_active_demo",
				"backend-developer",
			),
		);

		const before = await unwrap(sprintService.getCurrentWeekSprint());
		const beforeSnapshot = JSON.stringify(before.days);

		const result = await unwrap(
			sprintService.updateSprintSchedule({
				preferredStudyDays: [1, 2, 4],
				dailyMinutes: 60,
				preferredPace: "intensive",
				preparationGoal: "interview_performance",
				applyToCurrentWeek: false,
				applyToNextWeek: true,
			}),
		);

		assert.equal(result.currentWeekUpdated, false);
		assert.equal(result.nextWeekUpdated, true);
		assert.ok(result.pendingNextWeekSchedule);
		assert.equal(
			result.pendingNextWeekSchedule.effectiveWeekStartDate,
			"2026-12-28",
		);
		assert.equal(result.pendingNextWeekSchedule.totalWeeklyMinutes, 180);

		// Current week must remain byte-for-byte identical even after reload
		const reloaded = await unwrap(sprintService.getCurrentWeekSprint());
		assert.equal(JSON.stringify(reloaded.days), beforeSnapshot);
		assert.equal(
			reloaded.pendingNextWeekSchedule?.effectiveWeekStartDate,
			"2026-12-28",
		);
	});

	it("preserves completed tasks, in-progress work, and confirmed interview bookings on rest-of-week edit", async () => {
		const userId = loginAsTestLearner("usr_sprint_rebalance");
		await unwrap(
			devScenarioService.applyScenario(
				"sprint_active_demo",
				"backend-developer",
			),
		);

		// Convert Thursday's peer interview into a confirmed appointment
		learnerStore.update(userId, (rec) => ({
			...rec,
			sprintDays: rec.sprintDays.map((day) =>
				day.calendarDate === "2026-12-24"
					? {
							...day,
							plannedTasks: day.plannedTasks.map((t) =>
								t.id === "demo-8"
									? {
											...t,
											status: "booked",
											actionHint: "join_interview",
											appointment: {
												bookingId: "bk_peer_101",
												scheduledTimeLabel: "Thu 7:00 PM",
												partnerOrMentorName: "Rafiq Hasan",
												confirmed: true,
											},
										}
									: t,
							),
						}
					: day,
			),
		}));

		// Remove Thursday (ISO day 4) from rest of this week!
		const updated = await unwrap(
			sprintService.updateSprintSchedule({
				preferredStudyDays: [1, 2, 3, 6],
				dailyMinutes: 45,
				preferredPace: "standard",
				preparationGoal: "balanced",
				applyToCurrentWeek: true,
				applyToNextWeek: false,
			}),
		);

		// Confirmed booking MUST be preserved and reported as a conflict, NEVER silently deleted!
		assert.equal(updated.conflicts.length, 1);
		assert.equal(updated.conflicts[0]?.calendarDate, "2026-12-24");

		const thu = updated.currentWeekSprint.days.find(
			(d) => d.calendarDate === "2026-12-24",
		);
		assert.ok(
			thu?.plannedTasks.some((t) => t.appointment?.bookingId === "bk_peer_101"),
		);

		// Completed & in-progress work on Wed 2026-12-23 must remain intact
		const wed = updated.currentWeekSprint.days.find(
			(d) => d.calendarDate === "2026-12-23",
		);
		assert.equal(
			wed?.plannedTasks.find((t) => t.id === "demo-4")?.completed,
			true,
		);
		assert.equal(
			wed?.plannedTasks.find((t) => t.id === "demo-5")?.status,
			"in_progress",
		);
	});
});

describe("Weekly Sprint — Pauses, Approval Rules, Early Resume, Rollover & Expiry", () => {
	it("enforces self-declared vs admin-approval pause rules, keeps pass expiry unchanged, and supports early resume", async () => {
		const userId = loginAsTestLearner("usr_sprint_pause");
		await unwrap(
			devScenarioService.applyScenario(
				"sprint_active_demo",
				"backend-developer",
			),
		);

		const before = await unwrap(sprintService.getCurrentWeekSprint());
		const originalExpiry = before.accessState.passExpiresAt;

		// 1. Confirm eligible 4-day Examination pause (24–27 Dec 2026 -> 4 calendar days, 2 prep days)
		const paused = await unwrap(
			sprintService.declareSelfPause({
				dayType: "exam_pause",
				startDate: "2026-12-24",
				endDate: "2026-12-27",
				note: "Final exams",
			}),
		);
		assert.equal(paused.calendarDays, 4);
		assert.equal(paused.preparationDays, 2);
		assert.equal(paused.resumeDate, "2026-12-28");
		assert.equal(paused.passExpiresAt, originalExpiry);
		assert.equal(paused.passExpiresAtUnchanged, true);

		// 2. Overlapping pause is rejected
		await assert.rejects(
			() =>
				unwrap(
					sprintService.declareSelfPause({
						dayType: "holiday_pause",
						startDate: "2026-12-26",
						endDate: "2026-12-28",
					}),
				),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "PAUSE_CONFLICT",
		);

		// 3. > 7 consecutive days requires extended pause approval (never auto-activates)
		await assert.rejects(
			() =>
				unwrap(
					sprintService.declareSelfPause({
						dayType: "exam_pause",
						startDate: "2027-01-05",
						endDate: "2027-01-14",
					}),
				),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "EXTENDED_PAUSE_APPROVAL_REQUIRED",
		);

		const pendingExtended = await unwrap(
			sprintService.submitExtendedPauseRequest({
				startDate: "2027-01-05",
				endDate: "2027-01-14",
				pauseCategory: "exam",
				reason:
					"University final examination period spanning ten calendar days.",
			}),
		);
		assert.equal(pendingExtended.reviewRequest.status, "open");
		assert.equal(
			pendingExtended.pauseRecord.lifecycleState,
			"approval_pending",
		);
		assert.equal(
			pendingExtended.affectedDays.every(
				(d) => !d.excludedFromConsistency && !d.suspendsFreshnessDecay,
			),
			true,
		);

		// 4. Advance clock into active exam pause (2026-12-24) and resume preparation early!
		learnerStore.update(userId, (rec) => ({
			...rec,
			mockReferenceNowIso: "2026-12-24T10:00:00+06:00",
		}));
		const duringPause = await unwrap(sprintService.getCurrentWeekSprint());
		assert.equal(
			duringPause.pauseOverview.activePause?.lifecycleState,
			"active",
		);

		const resumed = await unwrap(
			sprintService.resumePreparation(
				duringPause.pauseOverview.activePause?.id,
			),
		);
		assert.equal(resumed.resumedOnDate, "2026-12-24");
		assert.equal(resumed.pauseRecord?.lifecycleState, "resumed_early");
		const restoredThu = resumed.currentWeekSprint.days.find(
			(d) => d.calendarDate === "2026-12-24",
		);
		assert.equal(restoredThu?.dayType, "planned");
		assert.ok((restoredThu?.plannedTasks.length ?? 0) > 0);
	});

	it("automatically rolls over into next week applying pending schedule without repeating setup", async () => {
		const userId = loginAsTestLearner("usr_sprint_rollover");
		await unwrap(
			devScenarioService.applyScenario(
				"sprint_active_demo",
				"backend-developer",
			),
		);

		// Queue next-week schedule change: Mon, Wed, Fri @ 60 min Intensive
		await unwrap(
			sprintService.updateSprintSchedule({
				preferredStudyDays: [1, 3, 5],
				dailyMinutes: 60,
				preferredPace: "intensive",
				preparationGoal: "fundamentals",
				applyToCurrentWeek: false,
				applyToNextWeek: true,
			}),
		);

		// Advance clock to next Monday 2026-12-28
		learnerStore.update(userId, (rec) => ({
			...rec,
			mockReferenceNowIso: "2026-12-28T09:00:00+06:00",
		}));

		const nextWeek = await unwrap(sprintService.getCurrentWeekSprint());
		assert.equal(nextWeek.setupCompleted, true);
		assert.equal(nextWeek.week.weekStartDate, "2026-12-28");
		assert.equal(nextWeek.week.weekEndDate, "2027-01-03");
		assert.equal(nextWeek.pendingNextWeekSchedule, null);
		assert.deepEqual(
			nextWeek.schedulePreferences.preferredStudyDays,
			[1, 3, 5],
		);
		assert.equal(nextWeek.schedulePreferences.dailyMinutes, 60);
		assert.equal(nextWeek.schedulePreferences.preferredPace, "intensive");

		// Planned days must match Mon/Wed/Fri and never exceed 60 min/day
		for (const day of nextWeek.days) {
			if (day.dayType === "planned") {
				assert.ok([1, 3, 5].includes(getIsoDayOfWeek(day.calendarDate)));
				assert.ok(day.plannedMinutes <= 60);
			}
		}

		// Advancing one more week (2027-01-04) auto-generates Week 3 without repeating setup!
		learnerStore.update(userId, (rec) => ({
			...rec,
			mockReferenceNowIso: "2027-01-04T09:00:00+06:00",
		}));
		const week3 = await unwrap(sprintService.getCurrentWeekSprint());
		assert.equal(week3.week.weekStartDate, "2027-01-04");
		assert.equal(week3.hasPersistedDaysInWeek, true);
		assert.equal(week3.setupCompleted, true);
	});

	it("enforces subscription expiry and Professional Mock Interview eligibility gates", async () => {
		const userId = loginAsTestLearner("usr_sprint_gates");

		// 1. Free learner cannot generate a Sprint
		await unwrap(
			devScenarioService.applyScenario("diagnosed_free", "backend-developer"),
		);
		await assert.rejects(
			() => unwrap(sprintService.generateWeeklySprint()),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "PAID_PASS_REQUIRED",
		);

		// 2. Expired learner retains read-only Sprint history and cannot mutate schedule or resume
		await unwrap(
			devScenarioService.applyScenario("paid_expired", "backend-developer"),
		);
		const expiredSprint = await unwrap(sprintService.getCurrentWeekSprint());
		assert.equal(expiredSprint.accessState.isPassExpired, true);
		assert.equal(expiredSprint.hasGeneratedPlan, true);
		await assert.rejects(
			() =>
				unwrap(
					sprintService.updateSprintSchedule({
						preferredStudyDays: [1, 2, 3],
						dailyMinutes: 30,
						applyToCurrentWeek: true,
					}),
				),
			(err: unknown) =>
				typeof err === "object" &&
				err !== null &&
				"code" in err &&
				(err as { code: string }).code === "PASS_EXPIRED",
		);

		// 3. Professional Mock Interview appears ONLY when >= 51/60 + all required checkpoints passed
		await unwrap(
			devScenarioService.applyScenario("mock_eligible", "frontend-developer"),
		);
		const eligibleRec = learnerStore.read(userId);
		assert.ok(eligibleRec.enrollment);
		const scoring = computeFullScoringEvaluation({
			enrollment: eligibleRec.enrollment,
			sprintDays: eligibleRec.sprintDays,
			missionAttempts: eligibleRec.missionAttempts,
			scoreLedger: eligibleRec.scoreLedger,
			reviewQueue: eligibleRec.reviewQueue,
			xpEvents: eligibleRec.xpEvents,
			persistedAchievements: eligibleRec.persistedAchievements,
			dailyHistory: eligibleRec.dailyScoreHistory,
			scoringConfigMode: eligibleRec.scoringConfigMode,
		});
		assert.equal(scoring.readiness.gates.mockInterviewUnlocked, true);

		// Regenerate next week for eligible learner: includes at most 1 Professional Mock Interview
		const nextWeekMonday = addCalendarDays(
			(await unwrap(sprintService.getCurrentWeekSprint())).week.weekStartDate,
			7,
		);
		const proWeek = await unwrap(
			sprintService.generateWeeklySprint({
				weekStartDate: nextWeekMonday,
				preferredStudyDays: [1, 2, 3, 4, 5],
				dailyMinutes: 45,
				regenerate: true,
			}),
		);
		const proTasks = proWeek.days
			.flatMap((d) => d.plannedTasks)
			.filter((t) => t.taskType === "mentor_interview");
		assert.equal(proTasks.length, 1);
		assert.equal(proTasks[0]?.appointment, null);
		assert.equal(proTasks[0]?.actionHint, "book_slot");
	});

	it("loads all required Sprint dev scenarios independently and resets cleanly", async () => {
		loginAsTestLearner("usr_sprint_scenarios");
		const requiredScenarios: LearnerScenario[] = [
			"paid_new",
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
			"paid_expired",
		];

		for (const scenario of requiredScenarios) {
			await unwrap(
				devScenarioService.applyScenario(scenario, "backend-developer"),
			);
			const sprint = await unwrap(sprintService.getCurrentWeekSprint());
			assert.ok(sprint.enrollmentId);

			if (scenario === "paid_new") {
				assert.equal(sprint.setupCompleted, false);
			} else if (scenario === "sprint_generating") {
				assert.equal(sprint.devViewHint, "generating");
			} else if (scenario === "sprint_generation_failed") {
				assert.equal(sprint.devViewHint, "generation_failed");
			} else if (scenario === "sprint_rest_day") {
				const today = sprint.days.find(
					(d) => d.calendarDate === sprint.todayDate,
				);
				assert.equal(today?.dayVisualState, "rest");
			} else if (scenario === "sprint_all_done_today") {
				const today = sprint.days.find(
					(d) => d.calendarDate === sprint.todayDate,
				);
				assert.ok((today?.totalTasksCount ?? 0) > 0);
				assert.equal(today?.completedTasksCount, today?.totalTasksCount);
			} else if (scenario === "sprint_week_completed") {
				assert.equal(sprint.metrics.taskCompletionRatePercent, 100);
			} else if (scenario === "sprint_next_week_updated") {
				assert.ok(sprint.pendingNextWeekSchedule);
			} else if (scenario === "sprint_pause_pending") {
				assert.ok(sprint.pauseOverview.pendingApprovalPauses.length > 0);
			} else if (scenario === "sprint_pause_active_exam") {
				assert.equal(
					sprint.pauseOverview.activePause?.lifecycleState,
					"active",
				);
			} else if (scenario === "sprint_pause_resumed") {
				assert.ok(
					sprint.pauseOverview.recentPauses.some(
						(p) => p.lifecycleState === "resumed_early",
					),
				);
			} else if (scenario === "paid_expired") {
				assert.equal(sprint.accessState.isPassExpired, true);
			}
		}

		await unwrap(devScenarioService.resetScenario("backend-developer"));
		const afterReset = await unwrap(sprintService.getCurrentWeekSprint());
		assert.equal(afterReset.accessState.accessTier, "free");
	});
});

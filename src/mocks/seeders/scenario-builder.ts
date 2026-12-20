import type { ResponseMap } from "@/api/contracts/assessment";
import type { CareerTrack } from "@/api/contracts/career-track";
import type {
	DiagnosticAttempt,
	SkillGapReport,
} from "@/api/contracts/learner/diagnostic";
import type {
	CvUploadMetadata,
	Enrollment,
	IntakeProfile,
} from "@/api/contracts/learner/enrollment";
import type { LearnerScenario } from "@/api/contracts/learner/learner";
import type {
	ExtendedPauseRequestView,
	PreparationActivityRecord,
	StoredSprintDay,
} from "@/api/contracts/learner/sprint";
import type {
	PassPlanSnapshot,
	SanitizedPaymentRecord,
} from "@/api/contracts/learner/subscription";
import { cvUploadConfig } from "@/config/learner";
import {
	addCalendarDays,
	addCalendarMonthsInDhaka,
	computeSprintWeekNumber,
	enumerateCalendarDates,
	formatBdtFromPoisha,
	getDhakaWeekBoundsForWeekNumber,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import {
	scoringConfig,
	subscriptionPlanConfig,
} from "@/mocks/config/policy-defaults";
import { careerTracks } from "@/mocks/data/career-tracks";
import {
	draftScenarioAnsweredCount,
	sampleFlaggedQuestionIds,
	sampleResponses,
} from "@/mocks/data/diagnostics/sample-responses";
import { getAssessmentForTrack } from "@/mocks/data/diagnostics/track-assessment-builder";
import { generateSkillGapReport } from "@/mocks/engines/report-generator";
import {
	buildDeterministicWeeklyPlan,
	computeEnrollmentStreak,
	resolvePreferredPace,
	resolvePreferredStudyDays,
} from "@/mocks/engines/sprint-engine";
import { generateTransactionId } from "@/mocks/handlers/learner/payment.handler";
import { hydratePhase4ScenarioState } from "@/mocks/seeders/phase4-scenario-seeder";
import {
	buildSprintScenarioRecord,
	isSprintScenario,
} from "@/mocks/seeders/sprint-scenario-seeder";
import { batchStore } from "@/mocks/stores/batch-store";
import type { LearnerRecord } from "@/mocks/stores/learner-store";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) =>
	new Date(Date.now() - days * DAY).toISOString();

const sampleIntake: IntakeProfile = {
	educationLevel: "bachelors",
	institution: "Sample University",
	fieldOfStudy: "Computer Science and Engineering",
	currentStatus: "recent_graduate",
	technicalSkills: ["Git", "Problem solving"],
	previousTraining: "Completed an online web development course.",
	experience: "Built two personal projects as part of coursework.",
	weeklyHours: "10_15",
	preferredSchedule: "weekday_evenings",
	preparationPreferences: [
		"Hands-on coding practice",
		"Interview-style questions",
	],
	weeklyStudyDays: 5,
	preferredStudyDays: [1, 2, 3, 4, 6],
	dailyMinutes: 45,
	dailyMinuteOverrides: {},
	preferredPace: "standard",
	preparationGoal: "balanced",
	upcomingInterviewDate: null,
	goals:
		"Close core fundamentals gaps and build confidence for technical interviews.",
};

export function cvExpiry(uploadedAt: string) {
	return cvUploadConfig.retentionDays === null
		? null
		: new Date(
				new Date(uploadedAt).getTime() + cvUploadConfig.retentionDays * DAY,
			).toISOString();
}

function sampleCv(uploadedAt: string): CvUploadMetadata {
	return {
		fileName: "sample-cv.pdf",
		fileSize: 248_000,
		mimeType: "application/pdf",
		uploadedAt,
		expiresAt: cvExpiry(uploadedAt),
	};
}

export function createEnrollment(
	learnerId: string,
	careerTrackSlug: string,
	at: string,
): Enrollment {
	return {
		id: `enr_${learnerId}_${careerTrackSlug}`,
		learnerId,
		careerTrackSlug,
		accessTier: "free",
		status: "active",
		enrolledAt: at,
		onboarding: {
			careerTrackSelectedAt: at,
			profileCompletedAt: null,
			cvUploadedAt: null,
		},
		intakeProfile: null,
		intakeDraft: null,
		cv: null,
		passStartedAt: null,
		passExpiresAt: null,
		batchId: null,
		batchJoinedAt: null,
		mockInterviewUnlocked: false,
		verifiedJobsUnlocked: false,
		verifiedJobsEverUnlocked: false,
		currentStreak: 0,
		longestStreak: 0,
		xpTotal: 0,
		preMentorScore: 0,
		mentorScore: null,
		readinessScore: 0,
		completedProInterviewsInPass: 0,
		activeReadinessPassportsCount: 0,
		achievementsCount: 0,
	};
}

function sampleResponseMap(slug: string, limit?: number): ResponseMap {
	const entries = Object.entries(sampleResponses[slug] ?? {}).slice(0, limit);
	const at = daysAgo(1);
	return Object.fromEntries(
		entries.map(([questionId, value]) => [
			questionId,
			{
				questionId,
				type: "text" as const,
				text: value.text ?? "",
				updatedAt: at,
			},
		]),
	);
}

function makePlanSnapshot(): PassPlanSnapshot {
	return {
		configId: subscriptionPlanConfig.configId,
		configVersion: subscriptionPlanConfig.configVersion,
		durationMonths: subscriptionPlanConfig.durationMonths,
		durationDays: subscriptionPlanConfig.durationDays,
		pricePoisha: subscriptionPlanConfig.pricePoisha,
		currency: subscriptionPlanConfig.currency,
		maxProInterviewsTotal: subscriptionPlanConfig.maxProInterviewsTotal,
		maxProInterviewsPerWeek: subscriptionPlanConfig.maxProInterviewsPerWeek,
		interviewDurationMinutes: subscriptionPlanConfig.interviewDurationMinutes,
		refundCutoffCompletedProInterviews:
			subscriptionPlanConfig.refundCutoffCompletedProInterviews,
		autoRenewal: false,
		isIllustrative: subscriptionPlanConfig.isIllustrative,
	};
}

function createSeedPayment(params: {
	id: string;
	userId: string;
	enrollmentId: string;
	track: CareerTrack;
	paymentMethod: string | null;
	status: "pending" | "completed" | "failed";
	createdAt: string;
	settledAt?: string | null;
	activatedAt?: string | null;
	expiresAt?: string | null;
	cancelledByUser?: boolean;
	failureReason?: string | null;
	batchPlacement?: SanitizedPaymentRecord["batchPlacement"];
}): SanitizedPaymentRecord {
	const createdDate = new Date(params.createdAt);
	const refSuffix = params.id
		.replace(/[^a-z0-9]/gi, "")
		.slice(-6)
		.toUpperCase();
	const provider: SanitizedPaymentRecord["provider"] =
		params.status === "completed" && params.paymentMethod
			? params.paymentMethod.toLowerCase().includes("bkash")
				? "bkash"
				: params.paymentMethod.toLowerCase().includes("nagad")
					? "nagad"
					: params.paymentMethod.toLowerCase().includes("card") ||
							params.paymentMethod.toLowerCase().includes("visa") ||
							params.paymentMethod.toLowerCase().includes("master")
						? "card"
						: "sslcommerz"
			: "sslcommerz";
	return {
		id: params.id,
		userId: params.userId,
		enrollmentId: params.enrollmentId,
		paymentType: "pass_purchase",
		provider,
		paymentGateway: subscriptionPlanConfig.paymentGateway,
		paymentMethod: params.status === "completed" ? params.paymentMethod : null,
		providerRef: generateTransactionId(createdDate),
		amountPoisha: subscriptionPlanConfig.pricePoisha,
		amountBdt: formatBdtFromPoisha(subscriptionPlanConfig.pricePoisha),
		currency: "BDT",
		status: params.status,
		settledAt: params.settledAt ?? null,
		activatedAt:
			params.activatedAt ??
			(params.status === "completed" ? (params.settledAt ?? null) : null),
		expiresAt: params.expiresAt ?? null,
		createdAt: params.createdAt,
		updatedAt: params.settledAt ?? params.createdAt,
		gatewayDriver: "sslcommerz",
		gatewaySessionKey: `sslc_sess_seed_${refSuffix}`,
		acknowledgedTermsAt: params.createdAt,
		sandboxVerificationToken:
			params.status === "pending" ? `sslc_val_seed_${refSuffix}` : undefined,
		planSnapshot: makePlanSnapshot(),
		batchPlacement: params.batchPlacement ?? null,
		refundRequest: null,
		failureReason: params.failureReason ?? null,
		cancelledByUser: params.cancelledByUser ?? false,
		careerTrack: {
			slug: params.track.slug,
			name: params.track.title,
			category: params.track.category,
		},
	};
}

function seedSprintWeeks(params: {
	enrollment: Enrollment;
	track: CareerTrack;
	report: SkillGapReport;
	weekNumbers: number[];
	cutoffActiveDate: string;
	completePartialToday?: boolean;
}): {
	sprintDays: StoredSprintDay[];
	activityRecords: PreparationActivityRecord[];
} {
	const {
		enrollment,
		track,
		report,
		weekNumbers,
		cutoffActiveDate,
		completePartialToday = false,
	} = params;

	const preferredStudyDays = resolvePreferredStudyDays(
		enrollment.intakeProfile,
	);
	const preferredPace = resolvePreferredPace(enrollment.intakeProfile);
	const sprintDays: StoredSprintDay[] = [];
	const activityRecords: PreparationActivityRecord[] = [];

	for (const weekNum of weekNumbers) {
		const bounds = getDhakaWeekBoundsForWeekNumber(enrollment, weekNum);
		const draft = buildDeterministicWeeklyPlan({
			enrollment,
			track,
			report,
			weekBounds: bounds,
			preferredStudyDays,
			preferredPace,
			lockedDates: new Set(),
		});

		for (const day of draft.days) {
			const isPast = day.calendarDate < cutoffActiveDate;
			const isToday = day.calendarDate === cutoffActiveDate;

			let plannedTasks = day.plannedTasks;
			let focusedMinutes = 0;
			let isActiveDay = false;

			if (day.dayType === "planned" && isPast) {
				plannedTasks = day.plannedTasks.map((task) => ({
					...task,
					completed: true,
				}));
				focusedMinutes = Math.max(
					25,
					plannedTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0),
				);
				isActiveDay = true;
				activityRecords.push({
					id: `act_seed_${day.calendarDate}`,
					idempotencyKey: `seed_${enrollment.id}_${day.calendarDate}`,
					enrollmentId: enrollment.id,
					calendarDate: day.calendarDate,
					source: "sprint_task",
					focusedMinutesDelta: focusedMinutes,
					completedTaskId: plannedTasks[0]?.id ?? null,
					completedTaskType: plannedTasks[0]?.taskType ?? null,
					summary: `Completed scheduled preparation on ${day.calendarDate}.`,
					recordedAt: `${day.calendarDate}T14:30:00.000Z`,
				});
			} else if (day.dayType === "planned" && isToday && completePartialToday) {
				plannedTasks = day.plannedTasks.map((task, idx) =>
					idx === 0 ? { ...task, completed: true } : task,
				);
				focusedMinutes = plannedTasks[0]?.estimatedMinutes ?? 15;
				isActiveDay = focusedMinutes >= 10;
				activityRecords.push({
					id: `act_seed_${day.calendarDate}`,
					idempotencyKey: `seed_${enrollment.id}_${day.calendarDate}`,
					enrollmentId: enrollment.id,
					calendarDate: day.calendarDate,
					source: "sprint_task",
					focusedMinutesDelta: focusedMinutes,
					completedTaskId: plannedTasks[0]?.id ?? null,
					completedTaskType: plannedTasks[0]?.taskType ?? null,
					summary: `Completed ${plannedTasks[0]?.title ?? "initial preparation"}.`,
					recordedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
				});
			}

			sprintDays.push({
				id: `sday_${enrollment.id}_${day.calendarDate}`,
				enrollmentId: enrollment.id,
				userId: enrollment.learnerId,
				calendarDate: day.calendarDate,
				sprintWeekNumber: day.sprintWeekNumber,
				dayType: day.dayType,
				pauseStatus: "none",
				pauseReviewRequestId: null,
				plannedTasks,
				focusedMinutes,
				isActiveDay,
			});
		}
	}

	sprintDays.sort((a, b) => a.calendarDate.localeCompare(b.calendarDate));
	activityRecords.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

	return { sprintDays, activityRecords };
}

/** Builds an internally consistent learner record for a scenario. Never mixes contradictory states. */
export function buildScenarioRecord(
	scenario: LearnerScenario,
	learnerId: string,
	careerTrackSlug: string,
): LearnerRecord {
	const record: LearnerRecord = {
		personal: {},
		enrollment: null,
		attempt: null,
		report: null,
		progress: null,
		payments: [],
		sprintDays: [],
		activityRecords: [],
		extendedPauseRequests: [],
		missionAttempts: [],
		scoreLedger: [],
		reviewQueue: [],
		xpEvents: [],
		persistedAchievements: [],
		dailyScoreHistory: [],
		scoringConfigMode: scoringConfig.mode,
		devFlags: {
			failNextSubmission: false,
			failNextPaymentHistory: false,
			nextPaymentOutcome: "completed",
			mockPaymentChannel: "bKash",
			pendingResolutionOutcome: "pending",
			failNextStatusCheck: false,
			subscriptionViewHint: null,
		},
	};
	if (scenario === "new") return record;

	const effectiveSlug =
		scenario === "sprint_active_demo" ? "backend-developer" : careerTrackSlug;
	const enrolledAt =
		scenario === "paid_expired"
			? daysAgo(110)
			: scenario === "paid_pauses"
				? daysAgo(20)
				: daysAgo(12);
	const enrollment = createEnrollment(learnerId, effectiveSlug, enrolledAt);
	// Ensure clean Batch catalog state before applying scenario
	batchStore.removeEnrollmentFromBatches(enrollment.id);
	record.enrollment = enrollment;

	if (scenario === "onboarding") {
		enrollment.intakeDraft = {
			educationLevel: sampleIntake.educationLevel,
			fieldOfStudy: sampleIntake.fieldOfStudy,
			currentStatus: sampleIntake.currentStatus,
		};
		return record;
	}

	enrollment.intakeProfile = { ...sampleIntake };
	enrollment.onboarding.profileCompletedAt = enrolledAt;
	enrollment.cv = sampleCv(
		scenario === "paid_expired" ? daysAgo(109) : daysAgo(11),
	);
	enrollment.onboarding.cvUploadedAt = enrollment.cv.uploadedAt;

	const track = careerTracks.find((item) => item.slug === effectiveSlug);
	if (!track) return record;
	const assessment = getAssessmentForTrack(track);

	const attempt: DiagnosticAttempt = {
		id: `att_${learnerId}`,
		enrollmentId: enrollment.id,
		assessmentId: assessment.id,
		assessmentVersion: assessment.version,
		status: "draft",
		responses: sampleResponseMap(
			effectiveSlug,
			scenario === "assessing" ? draftScenarioAnsweredCount : undefined,
		),
		flaggedQuestionIds:
			scenario === "assessing"
				? []
				: [...(sampleFlaggedQuestionIds[effectiveSlug] ?? [])],
		currentIndex: scenario === "assessing" ? draftScenarioAnsweredCount : 0,
		startedAt: scenario === "paid_expired" ? daysAgo(108) : daysAgo(10),
		lastSavedAt: daysAgo(1),
		submittedAt: null,
	};
	record.attempt = attempt;
	if (scenario === "assessing") return record;

	const completedAt = scenario === "paid_expired" ? daysAgo(108) : daysAgo(10);
	attempt.status = "submitted";
	attempt.submittedAt = completedAt;
	attempt.currentIndex = assessment.questions.length - 1;
	record.report = generateSkillGapReport(
		track,
		assessment,
		attempt,
		completedAt,
	);

	if (scenario === "diagnosed_free" || scenario === "subscription_checkout") {
		return hydratePhase4ScenarioState(record, "diagnosed_free");
	}

	if (scenario === "payment_processing") {
		record.payments = [
			createSeedPayment({
				id: `pay_processing_${learnerId}`,
				userId: learnerId,
				enrollmentId: enrollment.id,
				track,
				paymentMethod: null,
				status: "pending",
				createdAt: new Date(Date.now() - 20 * 1000).toISOString(),
			}),
		];
		record.devFlags.subscriptionViewHint = "payment_processing";
		record.devFlags.pendingResolutionOutcome = "completed";
		return hydratePhase4ScenarioState(record, "payment_pending");
	}

	if (scenario === "payment_pending") {
		record.payments = [
			createSeedPayment({
				id: `pay_pending_${learnerId}`,
				userId: learnerId,
				enrollmentId: enrollment.id,
				track,
				paymentMethod: null,
				status: "pending",
				createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
			}),
		];
		record.devFlags.pendingResolutionOutcome = "pending";
		return hydratePhase4ScenarioState(record, "payment_pending");
	}

	if (scenario === "payment_pending_resolved") {
		record.payments = [
			createSeedPayment({
				id: `pay_pending_res_${learnerId}`,
				userId: learnerId,
				enrollmentId: enrollment.id,
				track,
				paymentMethod: null,
				status: "pending",
				createdAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
			}),
		];
		record.devFlags.pendingResolutionOutcome = "completed";
		record.devFlags.mockPaymentChannel = "bKash";
		return hydratePhase4ScenarioState(record, "payment_pending");
	}

	if (scenario === "payment_failed") {
		record.payments = [
			createSeedPayment({
				id: `pay_failed_${learnerId}`,
				userId: learnerId,
				enrollmentId: enrollment.id,
				track,
				paymentMethod: null,
				status: "failed",
				createdAt: daysAgo(1),
				failureReason:
					"SSLCommerz could not authorize this payment. No money was charged and no pass was activated.",
			}),
		];
		return hydratePhase4ScenarioState(record, "payment_failed");
	}

	if (scenario === "payment_cancelled") {
		record.payments = [
			createSeedPayment({
				id: `pay_cancelled_${learnerId}`,
				userId: learnerId,
				enrollmentId: enrollment.id,
				track,
				paymentMethod: null,
				status: "failed",
				createdAt: daysAgo(1),
				cancelledByUser: true,
				failureReason:
					"You cancelled the checkout session on SSLCommerz before completing payment.",
			}),
		];
		return hydratePhase4ScenarioState(record, "payment_cancelled");
	}

	if (isSprintScenario(scenario)) {
		return buildSprintScenarioRecord({
			scenario,
			record,
			enrollment,
			track,
			report: record.report,
			learnerId,
			createPayment: ({ id, activatedAt, expiresAt, batchPlacement }) =>
				createSeedPayment({
					id,
					userId: learnerId,
					enrollmentId: enrollment.id,
					track,
					paymentMethod: "bKash",
					status: "completed",
					createdAt: activatedAt,
					settledAt: activatedAt,
					activatedAt,
					expiresAt,
					batchPlacement,
				}),
		});
	}

	const now = new Date();
	const todayDhaka = toDhakaDateString(now);

	// Newly activated paid pass: verified SSLCommerz payment + automatic Batch placement, NO Sprint or fabricated progress
	if (scenario === "paid_new" || scenario === "payment_verified_success") {
		const activatedAt = new Date(now.getTime() - 2 * 60 * 1000).toISOString();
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
		enrollment.xpTotal = 0;
		enrollment.currentStreak = 0;
		enrollment.longestStreak = 0;
		enrollment.preMentorScore = 0;
		enrollment.achievementsCount = 0;

		record.payments = [
			createSeedPayment({
				id: `pay_new_${learnerId}`,
				userId: learnerId,
				enrollmentId: enrollment.id,
				track,
				paymentMethod: "bKash",
				status: "completed",
				createdAt: activatedAt,
				settledAt: activatedAt,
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
		if (scenario === "payment_verified_success") {
			record.devFlags.subscriptionViewHint = "verified_payment_success";
		}
		record.sprintSetupCompleted = false;
		return hydratePhase4ScenarioState(record, "paid_new", now);
	}

	// Active paid pass with Sprint history (also base for all Phase 04 active scenarios)
	const isActivePhase4Scenario =
		scenario === "paid" ||
		scenario === "quest_in_progress" ||
		scenario === "quest_draft" ||
		scenario === "quest_assisted" ||
		scenario === "quest_independent" ||
		scenario === "quest_retry" ||
		scenario === "checkpoint_failed" ||
		scenario === "checkpoint_passed" ||
		scenario === "daily_quest_done" ||
		scenario === "review_due" ||
		scenario === "mock_eligible" ||
		scenario === "readiness_finalized";

	if (isActivePhase4Scenario) {
		const activatedDays =
			scenario === "mock_eligible" ||
			scenario === "readiness_finalized" ||
			scenario === "paid"
				? 18
				: 9;
		const activatedAt = daysAgo(activatedDays);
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

		const currentWeekNum = computeSprintWeekNumber(enrollment, todayDhaka);
		const weeksToSeed = Array.from(
			{ length: Math.max(2, currentWeekNum) },
			(_, idx) => idx + 1,
		);

		const seeded = seedSprintWeeks({
			enrollment,
			track,
			report: record.report,
			weekNumbers: weeksToSeed,
			cutoffActiveDate: todayDhaka,
			completePartialToday: true,
		});

		record.sprintDays = seeded.sprintDays;
		record.sprintSetupCompleted = true;
		record.activityRecords = seeded.activityRecords;

		const streak = computeEnrollmentStreak({
			enrollment,
			sprintDaysList: record.sprintDays,
			asOfDate: now,
		});
		enrollment.currentStreak = streak.currentStreak;
		enrollment.longestStreak = Math.max(streak.longestStreak, 5);

		record.payments = [
			createSeedPayment({
				id: `pay_paid_${learnerId}`,
				userId: learnerId,
				enrollmentId: enrollment.id,
				track,
				paymentMethod: "bKash",
				status: "completed",
				createdAt: activatedAt,
				settledAt: activatedAt,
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
		return hydratePhase4ScenarioState(record, scenario, now);
	}

	// Active paid pass with self-declared pauses + approved, pending, and rejected extended pause requests
	if (scenario === "paid_pauses") {
		const activatedAt = daysAgo(16);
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
		enrollment.xpTotal = 540;
		enrollment.preMentorScore = 39;
		enrollment.achievementsCount = 4;

		const currentWeekNum = computeSprintWeekNumber(enrollment, todayDhaka);
		const weeksToSeed = Array.from(
			{ length: Math.max(3, currentWeekNum + 1) },
			(_, idx) => idx + 1,
		);

		const seeded = seedSprintWeeks({
			enrollment,
			track,
			report: record.report,
			weekNumbers: weeksToSeed,
			cutoffActiveDate: todayDhaka,
			completePartialToday: false,
		});

		const dayMap = new Map<string, StoredSprintDay>(
			seeded.sprintDays.map((d) => [d.calendarDate, d]),
		);

		// 1. Past Approved Extended Pause (3 days, 7-5 days ago)
		const approvedStart = addCalendarDays(todayDhaka, -7);
		const approvedEnd = addCalendarDays(todayDhaka, -5);
		const approvedDates = enumerateCalendarDates(approvedStart, approvedEnd);
		const approvedReq: ExtendedPauseRequestView = {
			id: `rev_ep_approved_${learnerId}`,
			requestType: "extended_pause",
			status: "approved",
			enrollmentId: enrollment.id,
			submittedByUserId: learnerId,
			reason:
				"University midterm examination schedule requiring temporary full-day exam focus.",
			pauseCategory: "exam",
			startDate: approvedStart,
			endDate: approvedEnd,
			requestedDays: approvedDates.length,
			calendarDates: approvedDates,
			doesNotExtendPassExpiry: true,
			resolutionNote:
				"Approved. Consistency exclusion and freshness-decay suspension applied; pass expiry date remains unchanged.",
			resolvedAt: daysAgo(8),
			createdAt: daysAgo(9),
			updatedAt: daysAgo(8),
		};
		for (const dateStr of approvedDates) {
			const existing = dayMap.get(dateStr);
			dayMap.set(dateStr, {
				id: existing?.id ?? `sday_${enrollment.id}_${dateStr}`,
				enrollmentId: enrollment.id,
				userId: learnerId,
				calendarDate: dateStr,
				sprintWeekNumber: computeSprintWeekNumber(enrollment, dateStr),
				dayType: "extended_pause",
				pauseStatus: "approved",
				pauseReviewRequestId: approvedReq.id,
				plannedTasks: [],
				focusedMinutes: 0,
				isActiveDay: false,
				note: "Approved exam pause",
			});
		}

		// 2. Past Rejected Extended Pause (2 days, 13-12 days ago)
		const rejectedStart = addCalendarDays(todayDhaka, -13);
		const rejectedEnd = addCalendarDays(todayDhaka, -12);
		const rejectedDates = enumerateCalendarDates(rejectedStart, rejectedEnd);
		const rejectedReq: ExtendedPauseRequestView = {
			id: `rev_ep_rejected_${learnerId}`,
			requestType: "extended_pause",
			status: "rejected",
			enrollmentId: enrollment.id,
			submittedByUserId: learnerId,
			reason: "Short weekend break request submitted under extended pause.",
			pauseCategory: "travel",
			startDate: rejectedStart,
			endDate: rejectedEnd,
			requestedDays: rejectedDates.length,
			calendarDates: rejectedDates,
			doesNotExtendPassExpiry: true,
			resolutionNote:
				"Please use your weekly self-declared rest day allowance for 1–2 day breaks.",
			resolvedAt: daysAgo(13),
			createdAt: daysAgo(14),
			updatedAt: daysAgo(13),
		};

		// 3. Upcoming Self-Declared Rest Day (+1 day) & Exam Pause (+4..+5 days)
		const restDate = addCalendarDays(todayDhaka, 1);
		const restExisting = dayMap.get(restDate);
		dayMap.set(restDate, {
			id: restExisting?.id ?? `sday_${enrollment.id}_${restDate}`,
			enrollmentId: enrollment.id,
			userId: learnerId,
			calendarDate: restDate,
			sprintWeekNumber: computeSprintWeekNumber(enrollment, restDate),
			dayType: "rest",
			pauseStatus: "self_declared",
			pauseReviewRequestId: null,
			plannedTasks: restExisting?.plannedTasks ?? [],
			focusedMinutes: 0,
			isActiveDay: false,
			note: "Scheduled recovery rest day",
		});

		const examDates = enumerateCalendarDates(
			addCalendarDays(todayDhaka, 4),
			addCalendarDays(todayDhaka, 5),
		);
		for (const dateStr of examDates) {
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
				plannedTasks: [],
				focusedMinutes: 0,
				isActiveDay: false,
				note: "Semester lab final exam",
			});
		}

		// 4. Upcoming Pending Extended Pause Request (+14..+18 days)
		const pendingStart = addCalendarDays(todayDhaka, 14);
		const pendingEnd = addCalendarDays(todayDhaka, 18);
		const pendingDates = enumerateCalendarDates(pendingStart, pendingEnd);
		const pendingReq: ExtendedPauseRequestView = {
			id: `rev_ep_pending_${learnerId}`,
			requestType: "extended_pause",
			status: "open",
			enrollmentId: enrollment.id,
			submittedByUserId: learnerId,
			reason:
				"Planned out-of-city family obligation with limited internet access for five consecutive days.",
			pauseCategory: "family_emergency",
			startDate: pendingStart,
			endDate: pendingEnd,
			requestedDays: pendingDates.length,
			calendarDates: pendingDates,
			doesNotExtendPassExpiry: true,
			resolutionNote: null,
			resolvedAt: null,
			createdAt: daysAgo(1),
			updatedAt: daysAgo(1),
		};
		for (const dateStr of pendingDates) {
			const existing = dayMap.get(dateStr);
			dayMap.set(dateStr, {
				id: existing?.id ?? `sday_${enrollment.id}_${dateStr}`,
				enrollmentId: enrollment.id,
				userId: learnerId,
				calendarDate: dateStr,
				sprintWeekNumber: computeSprintWeekNumber(enrollment, dateStr),
				dayType: "extended_pause",
				pauseStatus: "pending_approval",
				pauseReviewRequestId: pendingReq.id,
				plannedTasks: [],
				focusedMinutes: 0,
				isActiveDay: false,
			});
		}

		record.sprintDays = Array.from(dayMap.values()).sort((a, b) =>
			a.calendarDate.localeCompare(b.calendarDate),
		);
		record.sprintSetupCompleted = true;
		record.activityRecords = seeded.activityRecords;
		record.extendedPauseRequests = [pendingReq, approvedReq, rejectedReq];

		const streak = computeEnrollmentStreak({
			enrollment,
			sprintDaysList: record.sprintDays,
			asOfDate: now,
		});
		enrollment.currentStreak = streak.currentStreak;
		enrollment.longestStreak = Math.max(streak.longestStreak, 6);

		record.payments = [
			createSeedPayment({
				id: `pay_pauses_${learnerId}`,
				userId: learnerId,
				enrollmentId: enrollment.id,
				track,
				paymentMethod: "Nagad",
				status: "completed",
				createdAt: activatedAt,
				settledAt: activatedAt,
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
		return hydratePhase4ScenarioState(record, scenario, now);
	}

	// Expired 3-Month Pass with preserved Sprint history, report, scores, achievements, valid Readiness Passport & Verified Jobs
	const expiredStartAt = daysAgo(105);
	const expiredEndAt = addCalendarMonthsInDhaka(
		expiredStartAt,
		subscriptionPlanConfig.durationMonths,
	);
	const placement = batchStore.placeEnrollmentInOpenBatch({
		enrollmentId: enrollment.id,
		careerTrackSlug: track.slug,
		careerTrackName: track.title,
		joinedAt: expiredStartAt,
		now: new Date(expiredStartAt),
	});

	enrollment.accessTier = "paid_pass";
	enrollment.status = "expired";
	enrollment.passStartedAt = expiredStartAt;
	enrollment.passExpiresAt = expiredEndAt;
	enrollment.batchId = placement.batch.id;
	enrollment.batchJoinedAt = expiredStartAt;
	enrollment.xpTotal = 960;
	enrollment.preMentorScore = 46;
	enrollment.achievementsCount = 5;
	enrollment.completedProInterviewsInPass = 1;
	enrollment.activeReadinessPassportsCount = 1;
	enrollment.longestStreak = 9;

	const seeded = seedSprintWeeks({
		enrollment,
		track,
		report: record.report,
		weekNumbers: [1, 2],
		cutoffActiveDate: toDhakaDateString(expiredEndAt),
	});

	record.sprintDays = seeded.sprintDays;
	record.sprintSetupCompleted = true;
	record.activityRecords = seeded.activityRecords;
	const streak = computeEnrollmentStreak({
		enrollment,
		sprintDaysList: record.sprintDays,
		asOfDate: now,
	});
	enrollment.currentStreak = streak.currentStreak;
	enrollment.longestStreak = Math.max(streak.longestStreak, 9);

	record.payments = [
		createSeedPayment({
			id: `pay_expired_${learnerId}`,
			userId: learnerId,
			enrollmentId: enrollment.id,
			track,
			paymentMethod: "bKash",
			status: "completed",
			createdAt: expiredStartAt,
			settledAt: expiredStartAt,
			activatedAt: expiredStartAt,
			expiresAt: expiredEndAt,
			batchPlacement: {
				batchId: placement.batch.id,
				batchCode: placement.batch.code,
				batchName: placement.batch.name,
				autoCreatedBatch: placement.autoCreatedBatch,
				alreadyPlaced: placement.alreadyPlaced,
			},
		}),
	];

	return hydratePhase4ScenarioState(record, scenario, now);
}

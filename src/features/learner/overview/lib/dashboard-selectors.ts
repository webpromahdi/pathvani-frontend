import type {
	CareerQuestOverviewResponse,
	MissionAttempt,
	MissionCatalogItem,
	TargetedReviewItem,
} from "@/api/contracts/learner/career-quest";
import type {
	LearnerJourney,
	LearnerStage,
} from "@/api/contracts/learner/learner";
import type { ReadinessSummary } from "@/api/contracts/learner/scoring";
import type {
	PlannedTaskItem,
	PlannedTaskType,
	SprintConfirmedAppointmentSummary,
	SprintDayView,
	SprintWeekResponse,
} from "@/api/contracts/learner/sprint";
import { LEARNER_ROUTES } from "@/config/routes";
import { getTaskTypeLabel } from "@/features/learner/sprint/lib/sprint-labels";
import {
	formatCalendarDate,
	formatDhakaDateDayMonthYear,
	formatShortMonthDay,
	getShortDayNameFromIsoWeekday,
	isValidCalendarDate,
} from "@/lib/dhaka-date";
import { getOnboardingRoute, isOnboardingStage } from "@/lib/learner-stage";

/* -------------------------------------------------------------------------- */
/* Formatting helpers                                                         */
/* -------------------------------------------------------------------------- */

export function getLearnerFirstName(
	fullName: string | null | undefined,
): string {
	const trimmed = fullName?.trim();
	if (!trimmed) return "there";
	const first = trimmed.split(/\s+/)[0];
	return first || trimmed;
}

/** Formats YYYY-MM-DD in Asia/Dhaka calendar semantics as `Saturday, 26 Dec`. */
export function formatDashboardHeaderDate(dateStr: string): string {
	if (!isValidCalendarDate(dateStr)) return dateStr;
	const weekday = formatCalendarDate(dateStr, { weekday: "long" });
	const day = formatCalendarDate(dateStr, { day: "numeric" });
	const month = formatCalendarDate(dateStr, { month: "short" });
	return `${weekday}, ${day} ${month}`;
}

/**
 * Formats authoritative backend scores cleanly without falsely rounding across
 * integer thresholds (e.g., 50.99 stays "50.99", 46.00 becomes "46").
 */
export function formatScoreValue(value: number): string {
	if (!Number.isFinite(value)) return "0";
	const rounded = Math.round(value * 100) / 100;
	if (Number.isInteger(rounded)) {
		return String(rounded);
	}
	return rounded.toFixed(2).replace(/0$/, "");
}

/**
 * Formats a remaining point gap strictly from unrounded backend scores so a
 * score like 50.994 never shows "0 more points" when the gate is still locked.
 */
export function formatPointsGap(remainingUnrounded: number): string {
	if (!Number.isFinite(remainingUnrounded) || remainingUnrounded <= 0) {
		return "0.01";
	}
	const ceilTwoDecimals = Math.ceil(remainingUnrounded * 100) / 100;
	if (Number.isInteger(ceilTwoDecimals)) {
		return String(ceilTwoDecimals);
	}
	return ceilTwoDecimals.toFixed(2).replace(/0$/, "");
}

function formatAppointmentStartTime(scheduledTimeLabel: string): string {
	const startPart = scheduledTimeLabel.split(/[–-]/)[0]?.trim();
	if (!startPart) return scheduledTimeLabel;
	return startPart.replace(/\s*\(Asia\/Dhaka\)\s*/i, "").trim();
}

function isSafeInternalPath(path: string | null | undefined): path is string {
	if (!path) return false;
	return path.startsWith("/") && !path.startsWith("//");
}

export function resolveSprintTaskHref(task: PlannedTaskItem): string | null {
	if (!task.availableInCurrentPhase) return null;
	if (isSafeInternalPath(task.destinationRef)) {
		return task.destinationRef;
	}
	if (task.taskType === "diagnostic_review") {
		return LEARNER_ROUTES.reportTab("skill-map");
	}
	if (task.referenceId) {
		const params = new URLSearchParams({ sprintTaskId: task.id });
		if (task.completed) {
			params.set("mode", "review");
		}
		return `${LEARNER_ROUTES.careerQuestMission(task.referenceId)}?${params.toString()}`;
	}
	if (task.taskType === "targeted_review") {
		return LEARNER_ROUTES.careerQuestReview;
	}
	return LEARNER_ROUTES.careerQuest;
}

/* -------------------------------------------------------------------------- */
/* Welcome Header Model                                                       */
/* -------------------------------------------------------------------------- */

export interface DashboardWelcomeModel {
	firstName: string;
	subtitle: string;
	dateLabel: string;
	calendarDate: string;
}

export function resolveWelcomeModel(params: {
	journey: LearnerJourney;
	sprint: SprintWeekResponse | null;
	todayDhakaDate: string;
}): DashboardWelcomeModel {
	const { journey, sprint, todayDhakaDate } = params;
	const firstName = getLearnerFirstName(journey.learner.fullName);
	const trackTitle = journey.careerTrack?.title ?? "your Career Track";
	const effectiveDate = sprint?.todayDate ?? todayDhakaDate;
	const dateLabel = formatDashboardHeaderDate(effectiveDate);
	const baseDate = { dateLabel, calendarDate: effectiveDate };

	const { stage, diagnostic, onboarding, subscription } = journey;

	if (isOnboardingStage(stage)) {
		const doneSteps = [
			Boolean(journey.enrollment?.careerTrackId),
			Boolean(onboarding?.profileComplete),
			Boolean(onboarding?.cvUploaded),
		].filter(Boolean).length;
		return {
			firstName,
			subtitle: `${doneSteps} of 3 onboarding steps completed. Finish setup to unlock your free Skill Test.`,
			...baseDate,
		};
	}

	if (stage === "diagnostic_ready") {
		if (journey.entitlement?.reasonCode === "FREE_QUOTA_USED_ON_OTHER_TRACK") {
			return {
				firstName,
				subtitle: `Your free Skill Test was used on another track. Activate a 3-Month Pass to start ${trackTitle}.`,
				...baseDate,
			};
		}
		return {
			firstName,
			subtitle: `Onboarding complete. Your free ${trackTitle} Skill Test is ready.`,
			...baseDate,
		};
	}

	if (stage === "diagnostic_in_progress") {
		return {
			firstName,
			subtitle: `${diagnostic.answeredCount} of ${diagnostic.totalQuestions} Skill Test questions answered.`,
			...baseDate,
		};
	}

	if (stage === "diagnostic_processing") {
		return {
			firstName,
			subtitle: `Analyzing your ${diagnostic.answeredCount} submitted Skill Test responses.`,
			...baseDate,
		};
	}

	if (stage === "diagnostic_failed") {
		return {
			firstName,
			subtitle:
				"Your Skill Test answers are safely saved. Retry analysis to generate your Skill-Gap Report.",
			...baseDate,
		};
	}

	if (stage === "diagnosed") {
		if (subscription?.pendingPayment?.riskReviewRequired) {
			return {
				firstName,
				subtitle:
					"Your 3-Month Pass payment is under manual review. Access activates once approved.",
				...baseDate,
			};
		}
		if (subscription?.pendingPayment) {
			return {
				firstName,
				subtitle: `Payment verification pending (${subscription.pendingPayment.providerRef}) for your 3-Month Pass.`,
				...baseDate,
			};
		}
		return {
			firstName,
			subtitle: `Skill Test complete for ${trackTitle}. Review your report or activate a 3-Month Pass.`,
			...baseDate,
		};
	}

	if (stage === "paid_expired") {
		const expiredOn = subscription?.passExpiresAt
			? formatDhakaDateDayMonthYear(subscription.passExpiresAt)
			: null;
		return {
			firstName,
			subtitle: expiredOn
				? `Your 3-Month Pass expired on ${expiredOn}. Historical scores and progress are preserved.`
				: "Your 3-Month Pass has expired. Historical scores and progress are preserved.",
			...baseDate,
		};
	}

	if (stage === "paid_new" || (sprint && !sprint.hasGeneratedPlan)) {
		const daysText = subscription
			? `${subscription.daysRemaining} days remaining on your 3-Month Pass.`
			: "Your 3-Month Pass is active.";
		return {
			firstName,
			subtitle: `${daysText} Set up your weekly Sprint to start preparing.`,
			...baseDate,
		};
	}

	if (sprint && sprint.metrics.totalTasksCount > 0) {
		const activePause = sprint.pauseOverview.activePause;
		if (activePause) {
			return {
				firstName,
				subtitle: `${sprint.metrics.completedTasksCount} of ${sprint.metrics.totalTasksCount} activities completed this week · Paused until ${formatShortMonthDay(activePause.resumeDate)}.`,
				...baseDate,
			};
		}
		return {
			firstName,
			subtitle: `${sprint.metrics.completedTasksCount} of ${sprint.metrics.totalTasksCount} activities completed this week.`,
			...baseDate,
		};
	}

	if (sprint?.pauseOverview.activePause) {
		return {
			firstName,
			subtitle: `${sprint.pauseOverview.activePause.reasonLabel} active · Resumes ${formatShortMonthDay(sprint.pauseOverview.activePause.resumeDate)}.`,
			...baseDate,
		};
	}

	return {
		firstName,
		subtitle: `Week ${sprint?.week.sprintWeekNumber ?? journey.sprintSummary?.currentWeekNumber ?? 1} of your ${trackTitle} preparation.`,
		...baseDate,
	};
}

/* -------------------------------------------------------------------------- */
/* Dynamic Next-Action Hero Banner Model                                      */
/* -------------------------------------------------------------------------- */

export type HeroBannerVariant =
	| "learning"
	| "checkpoint"
	| "review"
	| "interview"
	| "completed"
	| "rest"
	| "paused"
	| "setup"
	| "diagnostic"
	| "upgrade"
	| "expired";

export interface DashboardHeroModel {
	variant: HeroBannerVariant;
	eyebrow: string;
	title: string;
	metadataLine: string | null;
	timeNote: string | null;
	ctaLabel: string;
	ctaHref: string;
	secondaryCta?: {
		label: string;
		href: string;
	} | null;
	/** 0..1 visual accent width along the top edge of the hero card. */
	accentRatio: number;
}

function buildContinueMissionHero(params: {
	mission: MissionCatalogItem;
	attempt: MissionAttempt | null;
	sprintTaskId?: string | null;
}): DashboardHeroModel {
	const { mission, attempt, sprintTaskId } = params;
	const contextName = mission.chapterName ?? mission.skillName;
	const totalChallenges = mission.challengeCount;

	let progressSegment: string | null = null;
	let accentRatio = 0.22;

	if (attempt && totalChallenges > 0) {
		if (attempt.currentStage === "brief") {
			progressSegment = `${totalChallenges} challenge${totalChallenges === 1 ? "" : "s"}`;
			accentRatio = 0.16;
		} else if (attempt.currentStage === "discover") {
			progressSegment = `Concept guide · ${totalChallenges} challenge${totalChallenges === 1 ? "" : "s"}`;
			accentRatio = 0.25;
		} else {
			const currentNumber = Math.min(
				totalChallenges,
				Math.max(
					1,
					attempt.evaluatedChallengeIds.length > 0 &&
						attempt.currentQuestionIndex < attempt.evaluatedChallengeIds.length
						? attempt.evaluatedChallengeIds.length
						: attempt.currentQuestionIndex + 1,
				),
			);
			progressSegment = `Challenge ${currentNumber} of ${totalChallenges}`;
			accentRatio = Math.min(
				0.95,
				Math.max(0.18, currentNumber / totalChallenges),
			);
		}
	} else if (totalChallenges > 0) {
		progressSegment = `${totalChallenges} challenge${totalChallenges === 1 ? "" : "s"}`;
	}

	const metadataLine = [contextName, progressSegment]
		.filter(Boolean)
		.join(" · ");

	const evaluatedCount = attempt?.evaluatedChallengeIds.length ?? 0;
	const remainingChallenges = Math.max(0, totalChallenges - evaluatedCount);
	const timeNote =
		evaluatedCount > 0 && remainingChallenges > 0 && totalChallenges > 0
			? `${remainingChallenges} challenge${remainingChallenges === 1 ? "" : "s"} left · ~${mission.estimatedMinutes} min mission`
			: `~${mission.estimatedMinutes} min`;

	const baseHref = LEARNER_ROUTES.careerQuestMission(mission.id);
	const ctaHref = sprintTaskId
		? `${baseHref}?sprintTaskId=${encodeURIComponent(sprintTaskId)}`
		: baseHref;

	const isCheckpoint = mission.missionType === "chapter_checkpoint";
	return {
		variant: isCheckpoint ? "checkpoint" : "learning",
		eyebrow: isCheckpoint ? "CHAPTER CHECKPOINT" : "CONTINUE LEARNING",
		title: mission.title,
		metadataLine: metadataLine || null,
		timeNote,
		ctaLabel: isCheckpoint ? "Continue checkpoint" : "Continue mission",
		ctaHref,
		accentRatio,
	};
}

function buildSprintTaskHero(task: PlannedTaskItem): DashboardHeroModel {
	const href = resolveSprintTaskHref(task) ?? LEARNER_ROUTES.sprint;
	const isCheckpoint = task.taskType === "chapter_checkpoint";
	const isReview = task.taskType === "targeted_review";
	const isDaily = task.taskType === "daily_quest";
	const isInterview =
		task.taskType === "peer_interview" ||
		task.taskType === "peer_interviewer" ||
		task.taskType === "mentor_interview";

	const eyebrow = isCheckpoint
		? "CHAPTER CHECKPOINT"
		: isReview
			? "DUE REVIEW"
			: isDaily
				? "DAILY QUEST"
				: isInterview
					? "UPCOMING INTERVIEW"
					: task.status === "in_progress"
						? "CONTINUE LEARNING"
						: "NEXT ACTIVITY";

	const ctaLabel = isCheckpoint
		? "Take checkpoint"
		: isReview
			? "Start review"
			: isDaily
				? "Start Daily Quest"
				: isInterview
					? "View Sprint details"
					: task.status === "in_progress"
						? "Continue mission"
						: "Start mission";

	const metadataLine = task.appointment?.confirmed
		? `${getTaskTypeLabel(task.taskType)} · ${formatAppointmentStartTime(task.appointment.scheduledTimeLabel)}`
		: [task.skillName, getTaskTypeLabel(task.taskType)]
				.filter(Boolean)
				.join(" · ");

	return {
		variant: isCheckpoint
			? "checkpoint"
			: isReview
				? "review"
				: isInterview
					? "interview"
					: "learning",
		eyebrow,
		title: task.title,
		metadataLine: metadataLine || null,
		timeNote:
			task.estimatedMinutes > 0 ? `~${task.estimatedMinutes} min` : null,
		ctaLabel,
		ctaHref: href,
		accentRatio: task.status === "in_progress" ? 0.45 : 0.2,
	};
}

export function resolveHeroBannerModel(params: {
	journey: LearnerJourney;
	sprint: SprintWeekResponse | null;
	careerQuest: CareerQuestOverviewResponse | null;
	activeAttempt: MissionAttempt | null;
}): DashboardHeroModel {
	const { journey, sprint, careerQuest, activeAttempt } = params;
	const { stage, diagnostic, onboarding, subscription } = journey;
	const trackTitle = journey.careerTrack?.title ?? "your Career Track";

	// 1. Onboarding stages
	if (isOnboardingStage(stage)) {
		const route = getOnboardingRoute(stage);
		if (stage === "select_track") {
			return {
				variant: "setup",
				eyebrow: "GET STARTED",
				title: "Choose your Career Track",
				metadataLine: "Step 1 of 3 · Personalizes your Skill Test and roadmap",
				timeNote: null,
				ctaLabel: "Select Career Track",
				ctaHref: route,
				accentRatio: 0.15,
			};
		}
		if (stage === "profile") {
			return {
				variant: "setup",
				eyebrow: "CONTINUE SETUP",
				title: "Complete your candidate profile",
				metadataLine: `${trackTitle} · Step 2 of 3`,
				timeNote: null,
				ctaLabel: "Complete profile",
				ctaHref: route,
				accentRatio: 0.45,
			};
		}
		return {
			variant: "setup",
			eyebrow: "FINAL SETUP STEP",
			title: onboarding?.cvExpired
				? "Re-upload your expired CV"
				: "Upload your CV or resume",
			metadataLine: `${trackTitle} · Step 3 of 3`,
			timeNote: null,
			ctaLabel: onboarding?.cvExpired ? "Re-upload CV" : "Upload CV",
			ctaHref: route,
			accentRatio: 0.78,
		};
	}

	// 2. Diagnostic stages
	if (stage === "diagnostic_ready") {
		if (journey.entitlement?.reasonCode === "FREE_QUOTA_USED_ON_OTHER_TRACK") {
			return {
				variant: "upgrade",
				eyebrow: "FREE DIAGNOSTIC USED",
				title: `Unlock full preparation for ${trackTitle}`,
				metadataLine:
					"Your one free Skill Test was already used on another Career Track",
				timeNote: null,
				ctaLabel: "View 3-Month Pass",
				ctaHref: LEARNER_ROUTES.subscription,
				accentRatio: 0.25,
			};
		}
		return {
			variant: "diagnostic",
			eyebrow: "FREE SKILL TEST",
			title: `Assess your ${trackTitle} baseline`,
			metadataLine:
				diagnostic.totalQuestions > 0
					? `${diagnostic.totalQuestions} questions · Untimed · Autosaved progress`
					: "Untimed baseline assessment · Generates your Skill-Gap Report",
			timeNote: "~25 min estimated",
			ctaLabel: "Start Skill Test",
			ctaHref: LEARNER_ROUTES.diagnose,
			accentRatio: 0.2,
		};
	}

	if (stage === "diagnostic_in_progress") {
		const ratio =
			diagnostic.totalQuestions > 0
				? Math.max(0.15, diagnostic.answeredCount / diagnostic.totalQuestions)
				: 0.35;
		return {
			variant: "diagnostic",
			eyebrow: "RESUME SKILL TEST",
			title: `Continue your ${trackTitle} Skill Test`,
			metadataLine: `${diagnostic.answeredCount} of ${diagnostic.totalQuestions} questions answered`,
			timeNote: "Progress saved automatically",
			ctaLabel: "Resume Skill Test",
			ctaHref: LEARNER_ROUTES.assessment,
			accentRatio: ratio,
		};
	}

	if (stage === "diagnostic_processing") {
		return {
			variant: "diagnostic",
			eyebrow: "ANALYZING ANSWERS",
			title: "Generating your Skill-Gap Report",
			metadataLine: `${diagnostic.answeredCount} of ${diagnostic.totalQuestions} answers submitted`,
			timeNote: "Checking analysis status live",
			ctaLabel: "View analysis status",
			ctaHref: LEARNER_ROUTES.report,
			accentRatio: 0.85,
		};
	}

	if (stage === "diagnostic_failed") {
		return {
			variant: "diagnostic",
			eyebrow: "ACTION REQUIRED",
			title: "Retry your Skill Test analysis",
			metadataLine:
				"Your submitted answers are saved — retrying does not use another attempt",
			timeNote: null,
			ctaLabel: "Retry analysis",
			ctaHref: LEARNER_ROUTES.report,
			accentRatio: 0.75,
		};
	}

	// 3. Diagnosed Free tier
	if (stage === "diagnosed") {
		const pending = subscription?.pendingPayment ?? null;
		if (pending?.riskReviewRequired) {
			return {
				variant: "upgrade",
				eyebrow: "PAYMENT UNDER REVIEW",
				title: "3-Month Pass payment under review",
				metadataLine: `Ref ${pending.providerRef} · Access unlocks once review completes`,
				timeNote: null,
				ctaLabel: "Check payment status",
				ctaHref: LEARNER_ROUTES.subscription,
				secondaryCta: {
					label: "Skill-Gap Report",
					href: LEARNER_ROUTES.report,
				},
				accentRatio: 0.6,
			};
		}
		if (pending) {
			return {
				variant: "upgrade",
				eyebrow: "PENDING PAYMENT",
				title: "Complete your 3-Month Pass verification",
				metadataLine: `Ref ${pending.providerRef} · Waiting for gateway confirmation`,
				timeNote: null,
				ctaLabel: "Verify payment",
				ctaHref: LEARNER_ROUTES.subscription,
				secondaryCta: {
					label: "Skill-Gap Report",
					href: LEARNER_ROUTES.report,
				},
				accentRatio: 0.55,
			};
		}
		const topPriority = journey.diagnosticSummary?.topPriorities[0]?.title;
		return {
			variant: "upgrade",
			eyebrow: "UNLOCK FULL PREPARATION",
			title: `Activate your 3-Month Pass for ${trackTitle}`,
			metadataLine: topPriority
				? `Top focus area: ${topPriority} · Weekly Sprints, Career Quest & Readiness tracking`
				: "Unlock Weekly Sprints, Career Quest missions, Chapter Checkpoints & Mock Interview eligibility",
			timeNote: "One-time pass · No auto-renewal",
			ctaLabel: "Activate 3-Month Pass",
			ctaHref: LEARNER_ROUTES.subscription,
			secondaryCta: {
				label: "View Skill-Gap Report",
				href: LEARNER_ROUTES.report,
			},
			accentRatio: 0.3,
		};
	}

	// 4. Expired Pass
	if (stage === "paid_expired") {
		const expiredOn = subscription?.passExpiresAt
			? formatDhakaDateDayMonthYear(subscription.passExpiresAt)
			: null;
		return {
			variant: "expired",
			eyebrow: "3-MONTH PASS EXPIRED",
			title: "Renew access to resume active preparation",
			metadataLine: expiredOn
				? `Expired ${expiredOn} · Score history preserved · Freshness decay suspended`
				: "Score history preserved · Freshness decay suspended",
			timeNote: "One-time pass · No auto-renewal",
			ctaLabel: "Renew 3-Month Pass",
			ctaHref: LEARNER_ROUTES.subscription,
			secondaryCta: {
				label: "View Readiness",
				href: LEARNER_ROUTES.readiness,
			},
			accentRatio: 0.25,
		};
	}

	// 5. First Sprint Setup (`paid_new` or active pass without generated Sprint yet)
	const sprintGenerating =
		sprint?.latestGeneration?.status === "queued" ||
		sprint?.latestGeneration?.status === "processing";
	if (stage === "paid_new" || (sprint && !sprint.hasGeneratedPlan)) {
		if (sprintGenerating) {
			return {
				variant: "setup",
				eyebrow: "BUILDING YOUR SPRINT",
				title: `Personalizing your Week ${sprint?.week.sprintWeekNumber ?? 1} Sprint`,
				metadataLine: `${trackTitle} · Matching missions and reviews to your schedule`,
				timeNote: "In progress",
				ctaLabel: "View Sprint progress",
				ctaHref: LEARNER_ROUTES.sprint,
				accentRatio: 0.7,
			};
		}
		return {
			variant: "setup",
			eyebrow: "FIRST SPRINT SETUP",
			title: "Set up your personalized Weekly Sprint",
			metadataLine: `${trackTitle} · Built from your Skill-Gap Report and study days`,
			timeNote: subscription
				? `${subscription.daysRemaining} days left on 3-Month Pass`
				: null,
			ctaLabel: "Set up Weekly Sprint",
			ctaHref: LEARNER_ROUTES.sprint,
			secondaryCta: {
				label: "Explore Career Quest",
				href: LEARNER_ROUTES.careerQuest,
			},
			accentRatio: 0.22,
		};
	}

	// 6. Active Paid Learner (`paid_active` with generated Sprint)
	const todayDay =
		sprint?.days.find((d) => d.calendarDate === sprint.todayDate) ?? null;
	const activePause = sprint?.pauseOverview.activePause ?? null;

	// 6a. Approved Pause covering today
	if (
		todayDay?.dayVisualState === "paused" ||
		(activePause &&
			sprint &&
			activePause.startDate <= sprint.todayDate &&
			activePause.endDate >= sprint.todayDate)
	) {
		const pauseLabel =
			activePause?.reasonLabel ?? todayDay?.daySummary ?? "Approved pause";
		const resumeNote = activePause?.resumeDate
			? `Resumes ${formatShortMonthDay(activePause.resumeDate)}`
			: sprint?.nextAvailablePreparationDate
				? `Next planned day ${formatShortMonthDay(sprint.nextAvailablePreparationDate)}`
				: "Consistency and skill freshness are protected";
		return {
			variant: "paused",
			eyebrow: pauseLabel.toUpperCase(),
			title: "Your preparation is paused today",
			metadataLine: `${resumeNote} · Pass expiry remains unchanged`,
			timeNote: "Streak & freshness protected",
			ctaLabel: "Manage pause",
			ctaHref: LEARNER_ROUTES.sprintPauses,
			secondaryCta: {
				label: "View weekly Sprint",
				href: LEARNER_ROUTES.sprint,
			},
			accentRatio: 0.5,
		};
	}

	// 6b. Joinable live interview right now
	const joinableInterview = todayDay?.plannedTasks.find(
		(t) => !t.completed && t.appointment?.confirmed && t.appointment.canJoinNow,
	);
	if (joinableInterview) {
		return buildSprintTaskHero(joinableInterview);
	}

	// 6c. Resumable in-progress mission from Career Quest
	const continueMission = careerQuest?.continueMission ?? null;
	if (continueMission && todayDay?.dayVisualState !== "rest") {
		const matchingTodayTask = todayDay?.plannedTasks.find(
			(t) => !t.completed && t.referenceId === continueMission.id,
		);
		return buildContinueMissionHero({
			mission: continueMission,
			attempt:
				activeAttempt && activeAttempt.missionId === continueMission.id
					? activeAttempt
					: null,
			sprintTaskId: matchingTodayTask?.id ?? null,
		});
	}

	// 6d. Scheduled Rest Day today
	if (todayDay?.dayVisualState === "rest") {
		const nextDateNote = sprint?.nextAvailablePreparationDate
			? `Next planned session: ${formatShortMonthDay(sprint.nextAvailablePreparationDate)}`
			: "Check your weekly schedule for upcoming sessions";
		const dueReviews = careerQuest?.reviewQueueSummary.dueCount ?? 0;
		return {
			variant: "rest",
			eyebrow: "REST DAY",
			title: "Today is a scheduled rest day",
			metadataLine: `Rest days are excluded from Consistency · ${nextDateNote}`,
			timeNote:
				dueReviews > 0
					? `${dueReviews} optional review${dueReviews === 1 ? "" : "s"} available if you wish`
					: "No study activity required today",
			ctaLabel: "View weekly Sprint",
			ctaHref: LEARNER_ROUTES.sprint,
			secondaryCta: continueMission
				? {
						label: "Resume mission",
						href: LEARNER_ROUTES.careerQuestMission(continueMission.id),
					}
				: null,
			accentRatio: 0.35,
		};
	}

	// 6e. Incomplete tasks scheduled for today (prioritizing in-progress -> checkpoint -> regular/review/daily -> interview)
	const incompleteTodayTasks = (todayDay?.plannedTasks ?? []).filter(
		(t) => !t.completed,
	);
	if (incompleteTodayTasks.length > 0) {
		const prioritized =
			incompleteTodayTasks.find((t) => t.status === "in_progress") ??
			incompleteTodayTasks.find(
				(t) => t.taskType === "chapter_checkpoint" && t.availableInCurrentPhase,
			) ??
			incompleteTodayTasks.find((t) => t.availableInCurrentPhase) ??
			incompleteTodayTasks[0];
		if (prioritized) {
			return buildSprintTaskHero(prioritized);
		}
	}

	// 6f. Confirmed interview today (if not already in plannedTasks)
	const todayAppointment = sprint?.confirmedAppointments.find(
		(appt) => appt.calendarDate === sprint.todayDate,
	);
	if (todayAppointment) {
		return {
			variant: "interview",
			eyebrow: "UPCOMING INTERVIEW",
			title: todayAppointment.title,
			metadataLine: todayAppointment.partnerOrMentorName
				? `With ${todayAppointment.partnerOrMentorName}`
				: "Confirmed interview appointment",
			timeNote: formatAppointmentStartTime(todayAppointment.scheduledTimeLabel),
			ctaLabel: "View Sprint schedule",
			ctaHref: LEARNER_ROUTES.sprint,
			accentRatio: 0.6,
		};
	}

	// 6g. All scheduled tasks for today are completed!
	if (
		todayDay &&
		todayDay.totalTasksCount > 0 &&
		todayDay.completedTasksCount >= todayDay.totalTasksCount
	) {
		const dueCount = careerQuest?.reviewQueueSummary.dueCount ?? 0;
		const dailyQuestMission =
			careerQuest?.dailyQuest && !careerQuest.dailyQuest.completedToday
				? careerQuest.dailyQuest.mission
				: null;

		if (dueCount > 0) {
			return {
				variant: "completed",
				eyebrow: "DAILY TARGET COMPLETE",
				title: `All ${todayDay.totalTasksCount} activities done today`,
				metadataLine: `${dueCount} targeted review${dueCount === 1 ? "" : "s"} due if you want extra practice`,
				timeNote:
					todayDay.focusedMinutes > 0
						? `${todayDay.focusedMinutes} min focused today`
						: null,
				ctaLabel: "Open review queue",
				ctaHref: LEARNER_ROUTES.careerQuestReview,
				secondaryCta: {
					label: "View weekly Sprint",
					href: LEARNER_ROUTES.sprint,
				},
				accentRatio: 1,
			};
		}

		if (dailyQuestMission) {
			return {
				variant: "completed",
				eyebrow: "DAILY TARGET COMPLETE",
				title: `All ${todayDay.totalTasksCount} activities done today`,
				metadataLine: `Optional bonus: today's Daily Quest — ${dailyQuestMission.title}`,
				timeNote:
					todayDay.focusedMinutes > 0
						? `${todayDay.focusedMinutes} min focused today`
						: null,
				ctaLabel: "Try Daily Quest",
				ctaHref: LEARNER_ROUTES.careerQuestMission(dailyQuestMission.id),
				secondaryCta: {
					label: "View weekly Sprint",
					href: LEARNER_ROUTES.sprint,
				},
				accentRatio: 1,
			};
		}

		return {
			variant: "completed",
			eyebrow: "DAILY TARGET COMPLETE",
			title: `All ${todayDay.totalTasksCount} activities done today`,
			metadataLine: sprint?.nextAvailablePreparationDate
				? `Great consistency · Next planned day: ${formatShortMonthDay(sprint.nextAvailablePreparationDate)}`
				: "Great consistency · Your weekly Sprint progress is up to date",
			timeNote:
				todayDay.focusedMinutes > 0
					? `${todayDay.focusedMinutes} min focused today`
					: null,
			ctaLabel: "Explore Career Quest",
			ctaHref: LEARNER_ROUTES.careerQuest,
			secondaryCta: {
				label: "View weekly Sprint",
				href: LEARNER_ROUTES.sprint,
			},
			accentRatio: 1,
		};
	}

	// 6h. Due Targeted Reviews when today has no Sprint tasks
	const topDueReview: TargetedReviewItem | undefined =
		careerQuest?.reviewQueueSummary.topDueItems[0];
	if (topDueReview) {
		return {
			variant: "review",
			eyebrow: "DUE REVIEW",
			title: topDueReview.conceptName,
			metadataLine: `${topDueReview.skillName} · ${careerQuest?.reviewQueueSummary.dueCount ?? 1} review${(careerQuest?.reviewQueueSummary.dueCount ?? 1) === 1 ? "" : "s"} due`,
			timeNote: "Strengthens skill freshness",
			ctaLabel: "Start review",
			ctaHref: topDueReview.missionId
				? LEARNER_ROUTES.careerQuestMission(topDueReview.missionId)
				: LEARNER_ROUTES.careerQuestReview,
			accentRatio: 0.35,
		};
	}

	// 6i. Recommended Career Quest mission or Checkpoint
	const recommended = careerQuest?.recommendedMission ?? null;
	if (recommended) {
		const isCheckpoint = recommended.missionType === "chapter_checkpoint";
		return {
			variant: isCheckpoint ? "checkpoint" : "learning",
			eyebrow: isCheckpoint ? "CHAPTER CHECKPOINT" : "RECOMMENDED NEXT",
			title: recommended.title,
			metadataLine: [
				recommended.chapterName ?? recommended.skillName,
				`${recommended.challengeCount} challenge${recommended.challengeCount === 1 ? "" : "s"}`,
			]
				.filter(Boolean)
				.join(" · "),
			timeNote: `~${recommended.estimatedMinutes} min`,
			ctaLabel: isCheckpoint ? "Take checkpoint" : "Start mission",
			ctaHref: LEARNER_ROUTES.careerQuestMission(recommended.id),
			accentRatio: 0.2,
		};
	}

	// 6j. Recommended Sprint activity from upcoming days
	if (sprint?.recommendedNextActivity) {
		return buildSprintTaskHero(sprint.recommendedNextActivity);
	}

	return {
		variant: "learning",
		eyebrow: "CONTINUE PREPARATION",
		title: `Continue your ${trackTitle} pathway`,
		metadataLine: "Open Career Quest or inspect your weekly Sprint plan",
		timeNote: null,
		ctaLabel: "Open Career Quest",
		ctaHref: LEARNER_ROUTES.careerQuest,
		accentRatio: 0.2,
	};
}

/* -------------------------------------------------------------------------- */
/* Today's Activities Card Model                                              */
/* -------------------------------------------------------------------------- */

export type DashboardActivityCategory =
	| "mission"
	| "review"
	| "checkpoint"
	| "daily_quest"
	| "interview"
	| "setup"
	| "diagnostic"
	| "record";

export type DashboardActivityStatus =
	| "completed"
	| "in_progress"
	| "scheduled"
	| "due"
	| "ready"
	| "locked"
	| "readonly";

export interface DashboardActivityItem {
	id: string;
	title: string;
	subtitle: string;
	category: DashboardActivityCategory;
	status: DashboardActivityStatus;
	statusLabel: string;
	href: string | null;
	availabilityNote?: string | null;
	prerequisiteNote?: string | null;
	estimatedMinutes?: number;
}

export interface DashboardTodayActivitiesModel {
	heading: string;
	summaryLabel: string | null;
	dayNotice: {
		tone: "rest" | "paused" | "pending_pause" | "info";
		title: string;
		detail: string;
	} | null;
	items: DashboardActivityItem[];
	emptyMessage: string | null;
	footerLink: {
		label: string;
		href: string;
	};
}

function mapTaskTypeToCategory(
	taskType: PlannedTaskType,
): DashboardActivityCategory {
	switch (taskType) {
		case "targeted_review":
			return "review";
		case "chapter_checkpoint":
			return "checkpoint";
		case "daily_quest":
			return "daily_quest";
		case "peer_interview":
		case "peer_interviewer":
		case "mentor_interview":
			return "interview";
		case "diagnostic_review":
			return "diagnostic";
		case "quest_mission":
		case "independent_challenge":
			return "mission";
	}
}

function getCompactActivityTypeLabel(task: PlannedTaskItem): string {
	switch (task.taskType) {
		case "quest_mission":
		case "independent_challenge":
			return "Mission";
		case "targeted_review":
			return "Review";
		case "chapter_checkpoint":
			return "Checkpoint";
		case "daily_quest":
			return "Daily Quest";
		case "peer_interview":
		case "peer_interviewer":
			return task.appointment?.partnerOrMentorName
				? task.appointment.partnerOrMentorName
				: "Peer interview";
		case "mentor_interview":
			return task.appointment?.partnerOrMentorName
				? task.appointment.partnerOrMentorName
				: "Professional interview";
		case "diagnostic_review":
			return "Skill Map";
	}
}

function mapSprintTaskToActivityItem(
	task: PlannedTaskItem,
	activeMissionId: string | null,
): DashboardActivityItem {
	const category = mapTaskTypeToCategory(task.taskType);
	const isInProgress =
		!task.completed &&
		(task.status === "in_progress" ||
			(Boolean(activeMissionId) && task.referenceId === activeMissionId));

	let status: DashboardActivityStatus = "ready";
	let statusLabel = `${task.estimatedMinutes} min`;

	if (task.completed) {
		status = "completed";
		statusLabel = "Completed";
	} else if (isInProgress) {
		status = "in_progress";
		statusLabel = "In progress";
	} else if (task.appointment?.confirmed) {
		status = "scheduled";
		statusLabel = formatAppointmentStartTime(
			task.appointment.scheduledTimeLabel,
		);
	} else if (task.status === "conditional") {
		status = "locked";
		statusLabel = "Locked";
	} else if (task.taskType === "targeted_review") {
		status = "due";
		statusLabel = "Due";
	} else if (!task.availableInCurrentPhase) {
		status = "scheduled";
		statusLabel = "Upcoming";
	}

	return {
		id: task.id,
		title: task.title,
		subtitle: getCompactActivityTypeLabel(task),
		category,
		status,
		statusLabel,
		href: resolveSprintTaskHref(task),
		availabilityNote: task.availabilityNote ?? null,
		prerequisiteNote: task.prerequisiteNote ?? null,
		estimatedMinutes: task.estimatedMinutes,
	};
}

function mapAppointmentToActivityItem(
	appt: SprintConfirmedAppointmentSummary,
): DashboardActivityItem {
	return {
		id: `appt-${appt.id}`,
		title: appt.title,
		subtitle: appt.partnerOrMentorName ?? "Confirmed session",
		category: "interview",
		status: "scheduled",
		statusLabel: formatAppointmentStartTime(appt.scheduledTimeLabel),
		href: LEARNER_ROUTES.sprint,
	};
}

export function resolveTodayActivitiesModel(params: {
	journey: LearnerJourney;
	sprint: SprintWeekResponse | null;
	careerQuest: CareerQuestOverviewResponse | null;
}): DashboardTodayActivitiesModel {
	const { journey, sprint, careerQuest } = params;
	const { stage, onboarding, diagnostic, subscription, batch } = journey;

	// Onboarding & Pre-diagnostic stages: crisp real setup checklist
	if (
		isOnboardingStage(stage) ||
		stage === "diagnostic_ready" ||
		stage === "diagnostic_in_progress" ||
		stage === "diagnostic_processing" ||
		stage === "diagnostic_failed"
	) {
		const hasTrack = Boolean(journey.enrollment?.careerTrackId);
		const profileDone = Boolean(onboarding?.profileComplete);
		const cvDone = Boolean(onboarding?.cvUploaded);
		const diagnosticDone = diagnostic.lifecycleStatus === "completed";

		const items: DashboardActivityItem[] = [
			{
				id: "step-track",
				title: journey.careerTrack
					? journey.careerTrack.title
					: "Select your Career Track",
				subtitle: "Career Track",
				category: "setup",
				status: hasTrack ? "completed" : "in_progress",
				statusLabel: hasTrack ? "Completed" : "Up next",
				href: hasTrack
					? LEARNER_ROUTES.careerTrack
					: LEARNER_ROUTES.onboardingTrack,
			},
			{
				id: "step-profile",
				title: "Candidate profile",
				subtitle: "Onboarding",
				category: "setup",
				status: profileDone ? "completed" : hasTrack ? "in_progress" : "locked",
				statusLabel: profileDone
					? "Completed"
					: hasTrack
						? "Up next"
						: "Locked",
				href: hasTrack ? LEARNER_ROUTES.onboardingProfile : null,
			},
			{
				id: "step-cv",
				title: onboarding?.cvExpired
					? "Re-upload expired CV"
					: "Upload temporary CV",
				subtitle: "Onboarding",
				category: "setup",
				status: cvDone ? "completed" : profileDone ? "in_progress" : "locked",
				statusLabel: cvDone ? "Completed" : profileDone ? "Up next" : "Locked",
				href: profileDone ? LEARNER_ROUTES.onboardingCv : null,
			},
			{
				id: "step-diagnostic",
				title: "Free Skill Test",
				subtitle: "Baseline assessment",
				category: "diagnostic",
				status: diagnosticDone
					? "completed"
					: stage === "diagnostic_in_progress" ||
							stage === "diagnostic_processing"
						? "in_progress"
						: stage === "diagnostic_failed"
							? "due"
							: cvDone
								? "ready"
								: "locked",
				statusLabel: diagnosticDone
					? "Completed"
					: stage === "diagnostic_in_progress"
						? `${diagnostic.answeredCount}/${diagnostic.totalQuestions}`
						: stage === "diagnostic_processing"
							? "Analyzing"
							: stage === "diagnostic_failed"
								? "Retry"
								: cvDone
									? "Ready"
									: "Locked",
				href:
					stage === "diagnostic_processing" || stage === "diagnostic_failed"
						? LEARNER_ROUTES.report
						: stage === "diagnostic_in_progress"
							? LEARNER_ROUTES.assessment
							: cvDone
								? LEARNER_ROUTES.diagnose
								: null,
			},
		];

		const doneCount = items.filter((i) => i.status === "completed").length;
		return {
			heading: "Getting started",
			summaryLabel: `${doneCount} of ${items.length} done`,
			dayNotice: null,
			items,
			emptyMessage: null,
			footerLink: {
				label: "View My Career Track",
				href: LEARNER_ROUTES.careerTrack,
			},
		};
	}

	// Diagnosed Free tier: real top preparation priorities from diagnostic summary
	if (stage === "diagnosed") {
		const priorities = journey.diagnosticSummary?.topPriorities ?? [];
		const items: DashboardActivityItem[] = priorities
			.slice(0, 4)
			.map((priority) => ({
				id: `priority-${priority.areaId}-${priority.rank}`,
				title: priority.title,
				subtitle: `Priority #${priority.rank} · Skill-Gap Report`,
				category: "diagnostic",
				status: "due",
				statusLabel: "Focus area",
				href: LEARNER_ROUTES.reportTab("priorities"),
			}));

		return {
			heading: "Recommended focus areas",
			summaryLabel:
				items.length > 0
					? `${items.length} priorit${items.length === 1 ? "y" : "ies"}`
					: null,
			dayNotice: null,
			items,
			emptyMessage:
				items.length === 0
					? "Open your Skill-Gap Report to inspect your baseline results and recommended next steps."
					: null,
			footerLink: {
				label: "View full Skill-Gap Report",
				href: LEARNER_ROUTES.report,
			},
		};
	}

	// Expired Pass: preserved read-only records
	if (stage === "paid_expired") {
		const items: DashboardActivityItem[] = [
			{
				id: "record-report",
				title: "Skill-Gap Report",
				subtitle: "Diagnostic baseline",
				category: "diagnostic",
				status: "readonly",
				statusLabel: "Preserved",
				href: LEARNER_ROUTES.report,
			},
			{
				id: "record-skill-map",
				title: "Dynamic Skill Map",
				subtitle: "Proficiency & checkpoints",
				category: "record",
				status: "readonly",
				statusLabel: "Read-only",
				href: LEARNER_ROUTES.skillMap,
			},
			{
				id: "record-sprint",
				title: "Weekly Sprint history",
				subtitle: "Completed preparation log",
				category: "record",
				status: "readonly",
				statusLabel: "Read-only",
				href: LEARNER_ROUTES.sprint,
			},
			{
				id: "record-ledger",
				title: "Score Ledger & Achievements",
				subtitle: "Verified evidence history",
				category: "record",
				status: "readonly",
				statusLabel: "Preserved",
				href: LEARNER_ROUTES.readinessLedger,
			},
		];
		return {
			heading: "Preserved records",
			summaryLabel: "Read-only",
			dayNotice: null,
			items,
			emptyMessage: null,
			footerLink: {
				label: "Manage subscription",
				href: LEARNER_ROUTES.subscription,
			},
		};
	}

	// Newly Activated Paid Pass (before first Sprint is generated)
	if (stage === "paid_new" || (sprint && !sprint.hasGeneratedPlan)) {
		const items: DashboardActivityItem[] = [
			{
				id: "paid-pass",
				title: "3-Month Pass activated",
				subtitle: subscription
					? `${subscription.daysRemaining} days remaining`
					: "Active access",
				category: "setup",
				status: "completed",
				statusLabel: "Completed",
				href: LEARNER_ROUTES.subscription,
			},
			{
				id: "paid-batch",
				title: batch ? `Assigned to ${batch.name}` : "Batch placement",
				subtitle: batch ? batch.code : "Automatic placement",
				category: "setup",
				status: batch ? "completed" : "scheduled",
				statusLabel: batch ? "Completed" : "Pending",
				href: LEARNER_ROUTES.accountBatch,
			},
			{
				id: "paid-sprint",
				title: "Set up your first Weekly Sprint",
				subtitle: "Schedule & study pace",
				category: "mission",
				status: "in_progress",
				statusLabel: "Up next",
				href: LEARNER_ROUTES.sprint,
			},
			{
				id: "paid-quest",
				title: "Explore Career Quest missions",
				subtitle: "Guided concept practice",
				category: "mission",
				status: "ready",
				statusLabel: "Available",
				href: LEARNER_ROUTES.careerQuest,
			},
		];
		const doneCount = items.filter((i) => i.status === "completed").length;
		return {
			heading: "Preparation setup",
			summaryLabel: `${doneCount} of ${items.length} done`,
			dayNotice: null,
			items,
			emptyMessage: null,
			footerLink: {
				label: "Set up weekly Sprint",
				href: LEARNER_ROUTES.sprint,
			},
		};
	}

	// Active Paid Learner (`paid_active` with generated Sprint)
	const todayDay: SprintDayView | null =
		sprint?.days.find((d) => d.calendarDate === sprint.todayDate) ?? null;
	const activeMissionId = careerQuest?.continueMission?.id ?? null;

	const dayNotice: DashboardTodayActivitiesModel["dayNotice"] = (() => {
		if (!todayDay) return null;
		if (todayDay.dayVisualState === "paused") {
			const activePause = sprint?.pauseOverview.activePause;
			return {
				tone: "paused",
				title: activePause?.reasonLabel ?? todayDay.daySummary,
				detail: activePause?.resumeDate
					? `Preparation resumes ${formatShortMonthDay(activePause.resumeDate)}. Consistency and skill freshness are protected.`
					: "No study activity is required today. Consistency and skill freshness are protected.",
			};
		}
		if (todayDay.dayVisualState === "pending_pause") {
			return {
				tone: "pending_pause",
				title: "Extended pause awaiting admin approval",
				detail:
					"Your regular schedule remains active until the pause request is approved.",
			};
		}
		if (todayDay.dayVisualState === "rest") {
			return {
				tone: "rest",
				title: "Scheduled rest day",
				detail: sprint?.nextAvailablePreparationDate
					? `No tasks required today. Next planned session: ${formatShortMonthDay(sprint.nextAvailablePreparationDate)}.`
					: "No tasks required today. Rest days are excluded from Consistency.",
			};
		}
		return null;
	})();

	const items: DashboardActivityItem[] = [];
	const seenBookingIds = new Set<string>();

	for (const task of todayDay?.plannedTasks ?? []) {
		if (task.appointment?.bookingId) {
			seenBookingIds.add(task.appointment.bookingId);
		}
		items.push(mapSprintTaskToActivityItem(task, activeMissionId));
	}

	// Merge confirmed appointments scheduled for today that aren't already in plannedTasks
	for (const appt of sprint?.confirmedAppointments ?? []) {
		if (
			sprint &&
			appt.calendarDate === sprint.todayDate &&
			!seenBookingIds.has(appt.interviewId ?? appt.id)
		) {
			items.push(mapAppointmentToActivityItem(appt));
		}
	}

	// If today is a planned day with 0 scheduled Sprint tasks (or rest day with optional Career Quest items)
	const isRestOrPaused =
		todayDay?.dayVisualState === "rest" ||
		todayDay?.dayVisualState === "paused";

	if (items.length === 0 && !isRestOrPaused && careerQuest) {
		if (careerQuest.continueMission) {
			items.push({
				id: `cq-continue-${careerQuest.continueMission.id}`,
				title: careerQuest.continueMission.title,
				subtitle: "Mission",
				category:
					careerQuest.continueMission.missionType === "chapter_checkpoint"
						? "checkpoint"
						: "mission",
				status: "in_progress",
				statusLabel: "In progress",
				href: LEARNER_ROUTES.careerQuestMission(careerQuest.continueMission.id),
				estimatedMinutes: careerQuest.continueMission.estimatedMinutes,
			});
		}
		if (careerQuest.dailyQuest.mission) {
			items.push({
				id: `cq-daily-${careerQuest.dailyQuest.mission.id}`,
				title: careerQuest.dailyQuest.mission.title,
				subtitle: "Daily Quest",
				category: "daily_quest",
				status: careerQuest.dailyQuest.completedToday ? "completed" : "ready",
				statusLabel: careerQuest.dailyQuest.completedToday
					? "Completed"
					: `${careerQuest.dailyQuest.mission.estimatedMinutes} min`,
				href: LEARNER_ROUTES.careerQuestMission(
					careerQuest.dailyQuest.mission.id,
				),
				estimatedMinutes: careerQuest.dailyQuest.mission.estimatedMinutes,
			});
		}
		for (const due of careerQuest.reviewQueueSummary.topDueItems.slice(0, 2)) {
			items.push({
				id: `cq-review-${due.id}`,
				title: due.conceptName,
				subtitle: "Review",
				category: "review",
				status: "due",
				statusLabel: "Due",
				href: due.missionId
					? LEARNER_ROUTES.careerQuestMission(due.missionId)
					: LEARNER_ROUTES.careerQuestReview,
			});
		}
	}

	const doneCount = items.filter((item) => item.status === "completed").length;
	const summaryLabel =
		items.length > 0 ? `${doneCount} of ${items.length} done` : null;

	return {
		heading: "Today's activities",
		summaryLabel,
		dayNotice,
		items,
		emptyMessage:
			items.length === 0 && !dayNotice
				? "No activities scheduled for today. Open your weekly Sprint or continue in Career Quest."
				: null,
		footerLink: {
			label:
				todayDay?.dayVisualState === "paused"
					? "Manage pauses"
					: "View weekly Sprint",
			href:
				todayDay?.dayVisualState === "paused"
					? LEARNER_ROUTES.sprintPauses
					: LEARNER_ROUTES.sprint,
		},
	};
}

/* -------------------------------------------------------------------------- */
/* Readiness Overview Model (Authoritative Backend Scoring Only)              */
/* -------------------------------------------------------------------------- */

export interface ReadinessChartSegment {
	key: "practice" | "peer" | "mentor" | "remaining";
	label: string;
	value: number;
	maxPoints: number;
	rawDetail: string;
	color: string;
	isRemaining: boolean;
}

export interface ReadinessComponentRow {
	key: "practice" | "peer" | "mentor";
	label: string;
	displayValue: string;
	dotColor: string;
	isPending: boolean;
	isUnavailable: boolean;
	detail: string;
}

export interface ReadinessUnlockModel {
	targetTitle: string;
	remainingSummary: string;
	allUnlocked: boolean;
	ctaLabel: string;
	ctaHref: string;
}

export interface DashboardReadinessModel {
	isCompleteReadiness: boolean;
	centerScoreDisplay: string;
	centerSubLabel: string;
	configLabel: string;
	configVersion: number;
	weightDistributionLabel: string;
	segments: ReadinessChartSegment[];
	components: ReadinessComponentRow[];
	nearestUnlock: ReadinessUnlockModel;
	decaySuspended: boolean;
	xpSeparationNote: string;
}

function resolveNearestUnlock(
	readiness: ReadinessSummary,
): ReadinessUnlockModel {
	const { gates, scores, mentor } = readiness;
	const mockGate = gates.mockInterviewGate;
	const passportGate = gates.readinessPassportGate;
	const jobsGate = gates.verifiedJobsGate;

	// 1. Professional Mock Interviews Gate (strictly evaluated by backend booleans + unrounded score)
	if (!mockGate.unlocked) {
		const parts: string[] = [];
		if (!mockGate.scoreThresholdMet) {
			const ptsNeeded = Math.max(
				0.01,
				mockGate.requiredPreMentorScore - mockGate.preMentorScoreUnrounded,
			);
			const formattedPts = formatPointsGap(ptsNeeded);
			parts.push(
				`${formattedPts} more point${formattedPts === "1" ? "" : "s"}`,
			);
		}
		if (!mockGate.checkpointsMet && mockGate.requireAllCheckpoints) {
			const remainingCheckpoints = Math.max(
				1,
				mockGate.requiredCheckpointsTotal - mockGate.requiredCheckpointsPassed,
			);
			parts.push(
				`${remainingCheckpoints} checkpoint${remainingCheckpoints === 1 ? "" : "s"}`,
			);
		}
		if (!mockGate.hasActivePaidPass) {
			parts.push("an active 3-Month Pass");
		}

		const remainingSummary =
			parts.length > 0
				? `${parts.join(" and ")} to go.`
				: (mockGate.missingRequirements[0] ??
					`Reach ${mockGate.requiredPreMentorScore}/${scores.preMentorMaxPoints} and pass required checkpoints.`);

		return {
			targetTitle: "Professional interviews",
			remainingSummary,
			allUnlocked: false,
			ctaLabel: "View requirements",
			ctaHref: LEARNER_ROUTES.readiness,
		};
	}

	// 2. Readiness Passport Gate
	if (!passportGate.eligibleForApproval) {
		const remainingInterviews = Math.max(
			0,
			passportGate.requiredInterviewsCount -
				passportGate.qualifyingInterviewsCount,
		);
		const remainingSummary =
			remainingInterviews > 0
				? `${remainingInterviews} qualifying professional interview${remainingInterviews === 1 ? "" : "s"} to go.`
				: (passportGate.missingRequirements[0] ??
					`Complete ${mentor.requiredInterviewsCount} qualifying professional interviews.`);

		return {
			targetTitle: "Readiness Passport",
			remainingSummary,
			allUnlocked: false,
			ctaLabel: "View requirements",
			ctaHref: LEARNER_ROUTES.readiness,
		};
	}

	// 3. Verified Jobs Gate (95 initial / 90 continued, evaluated unrounded by backend)
	if (!jobsGate.unlocked) {
		const parts: string[] = [];
		if (!jobsGate.scoreThresholdMet) {
			const ptsNeeded = Math.max(
				0.01,
				jobsGate.applicableThreshold - jobsGate.readinessScoreUnrounded,
			);
			const formattedPts = formatPointsGap(ptsNeeded);
			parts.push(
				`${formattedPts} more point${formattedPts === "1" ? "" : "s"} to reach ${jobsGate.applicableThreshold}/${scores.readinessMaxPoints}`,
			);
		}
		if (jobsGate.qualifyingInterviewsCount < jobsGate.requiredInterviewsCount) {
			const remainingInterviews =
				jobsGate.requiredInterviewsCount - jobsGate.qualifyingInterviewsCount;
			parts.push(
				`${remainingInterviews} qualifying interview${remainingInterviews === 1 ? "" : "s"}`,
			);
		}
		const remainingSummary =
			parts.length > 0
				? `${parts.join(" and ")}.`
				: (jobsGate.missingRequirements[0] ??
					`Reach ${jobsGate.applicableThreshold}/${scores.readinessMaxPoints} Readiness Score.`);

		return {
			targetTitle: "Verified Jobs",
			remainingSummary,
			allUnlocked: false,
			ctaLabel: "View requirements",
			ctaHref: LEARNER_ROUTES.readiness,
		};
	}

	return {
		targetTitle: "Verified Jobs unlocked",
		remainingSummary: "All Readiness eligibility requirements are satisfied.",
		allUnlocked: true,
		ctaLabel: "View Readiness",
		ctaHref: LEARNER_ROUTES.readiness,
	};
}

export function resolveReadinessOverviewModel(
	readiness: ReadinessSummary,
): DashboardReadinessModel {
	const { config, scores, mastery, consistency, peer, mentor, passState } =
		readiness;
	const isComplete =
		scores.isCompleteReadinessScore && scores.readinessScore !== null;
	const totalMax = isComplete
		? scores.readinessMaxPoints
		: scores.preMentorMaxPoints;
	const earnedTotal = isComplete
		? (scores.readinessScore ?? scores.preMentorScore)
		: scores.preMentorScore;

	const segments: ReadinessChartSegment[] = [];

	if (scores.practicePoints > 0) {
		segments.push({
			key: "practice",
			label: "Practice",
			value: scores.practicePoints,
			maxPoints: scores.practiceMaxPoints,
			rawDetail: `Mastery ${mastery.overallMastery.toFixed(1)}/100 · Consistency ${consistency.consistencyScore.toFixed(1)}/100`,
			color: "var(--chart-1)",
			isRemaining: false,
		});
	}

	if (config.peerWeight > 0 && scores.peerPoints > 0) {
		segments.push({
			key: "peer",
			label: "Peer",
			value: scores.peerPoints,
			maxPoints: scores.peerMaxPoints,
			rawDetail: `Composite ${peer.compositeScore.toFixed(1)}/100 · ${peer.totalCompletedPeerInterviewsCount} peer interview${peer.totalCompletedPeerInterviewsCount === 1 ? "" : "s"}`,
			color: "var(--chart-3)",
			isRemaining: false,
		});
	}

	if (isComplete && scores.mentorPoints !== null && scores.mentorPoints > 0) {
		segments.push({
			key: "mentor",
			label: "Mentor",
			value: scores.mentorPoints,
			maxPoints: scores.mentorMaxPoints,
			rawDetail:
				mentor.mentorScore !== null
					? `Mentor Score ${mentor.mentorScore.toFixed(1)}/100 · ${mentor.qualifyingInterviewsCount} qualifying interviews`
					: `${mentor.qualifyingInterviewsCount} qualifying interviews`,
			color: "var(--chart-5)",
			isRemaining: false,
		});
	}

	const remaining = Math.max(0, Number((totalMax - earnedTotal).toFixed(4)));
	if (remaining > 0 || segments.length === 0) {
		segments.push({
			key: "remaining",
			label: "Remaining",
			value: segments.length === 0 ? totalMax : remaining,
			maxPoints: totalMax,
			rawDetail: isComplete
				? `${formatScoreValue(remaining)} points remaining out of ${totalMax}`
				: `${formatScoreValue(remaining)} points remaining out of ${totalMax} Pre-Mentor max`,
			color: "var(--muted)",
			isRemaining: true,
		});
	}

	const peerDisabled = config.peerWeight === 0;
	const mentorPending =
		mentor.status !== "final" || scores.mentorPoints === null;

	const components: ReadinessComponentRow[] = [
		{
			key: "practice",
			label: "Practice",
			displayValue: `${formatScoreValue(scores.practicePoints)}/${scores.practiceMaxPoints}`,
			dotColor: "var(--chart-1)",
			isPending: false,
			isUnavailable: false,
			detail: `Mastery ${mastery.overallMastery.toFixed(1)} · Consistency ${consistency.consistencyScore.toFixed(1)}`,
		},
		{
			key: "peer",
			label: "Peer",
			displayValue: peerDisabled
				? "0/0"
				: `${formatScoreValue(scores.peerPoints)}/${scores.peerMaxPoints}`,
			dotColor: peerDisabled ? "var(--muted-foreground)" : "var(--chart-3)",
			isPending: false,
			isUnavailable: peerDisabled,
			detail: peerDisabled
				? "Pre-Peer scoring config (60–0–40)"
				: `${peer.totalCompletedPeerInterviewsCount} verified peer interview${peer.totalCompletedPeerInterviewsCount === 1 ? "" : "s"}`,
		},
		{
			key: "mentor",
			label: "Mentor",
			displayValue: mentorPending
				? "Pending"
				: `${formatScoreValue(scores.mentorPoints ?? 0)}/${scores.mentorMaxPoints}`,
			dotColor: mentorPending
				? "color-mix(in oklab, var(--muted-foreground) 45%, transparent)"
				: "var(--chart-5)",
			isPending: mentorPending,
			isUnavailable: false,
			detail: mentorPending
				? `${mentor.qualifyingInterviewsCount}/${mentor.requiredInterviewsCount} qualifying interviews completed`
				: `Finalized across ${mentor.qualifyingInterviewsCount} qualifying interviews`,
		},
	];

	return {
		isCompleteReadiness: isComplete,
		centerScoreDisplay: `${formatScoreValue(earnedTotal)}/${totalMax}`,
		centerSubLabel: isComplete ? "Readiness" : "Pre-mentor",
		configLabel: config.label,
		configVersion: config.version,
		weightDistributionLabel: `${config.practiceWeight}–${config.peerWeight}–${config.mentorWeight}`,
		segments,
		components,
		nearestUnlock: resolveNearestUnlock(readiness),
		decaySuspended: passState.decaySuspended,
		xpSeparationNote:
			"XP, Career Road levels, streaks, and Practice Credits track engagement and are separate from your Readiness Score.",
	};
}

/* -------------------------------------------------------------------------- */
/* Weekly Activity Bar Chart Model (Asia/Dhaka Mon–Sun)                       */
/* -------------------------------------------------------------------------- */

export type WeeklyActivityDayKind =
	| "today"
	| "completed"
	| "rest"
	| "paused"
	| "pending_pause"
	| "future"
	| "missed"
	| "before_setup";

export interface WeeklyActivityDayDatum {
	calendarDate: string;
	shortDay: string;
	fullDateLabel: string;
	completedCount: number;
	totalTasksCount: number;
	focusedMinutes: number;
	isToday: boolean;
	isFuture: boolean;
	isActiveDay: boolean;
	kind: WeeklyActivityDayKind;
	statusLabel: string;
	daySummary: string;
}

export interface DashboardWeeklyActivityModel {
	days: WeeklyActivityDayDatum[];
	currentStreak: number;
	longestStreak: number;
	activeToday: boolean;
	totalCompletedThisWeek: number;
	hasRestDays: boolean;
	hasPausedDays: boolean;
	weekNumber: number;
	isReadOnly: boolean;
}

function classifyWeeklyActivityDay(
	day: SprintDayView,
	todayDate: string,
): { kind: WeeklyActivityDayKind; statusLabel: string } {
	const isToday = day.calendarDate === todayDate;
	const isFuture = day.calendarDate > todayDate;

	if (day.dayVisualState === "paused") {
		const pauseLabel =
			day.dayType === "exam_pause"
				? "Exam pause"
				: day.dayType === "holiday_pause"
					? "Holiday pause"
					: "Approved pause";
		return { kind: "paused", statusLabel: pauseLabel };
	}

	if (day.dayVisualState === "pending_pause") {
		return { kind: "pending_pause", statusLabel: "Pause pending approval" };
	}

	if (day.dayVisualState === "rest" || day.dayType === "rest") {
		return { kind: "rest", statusLabel: "Rest day" };
	}

	if (day.dayVisualState === "past_unenrolled") {
		return { kind: "before_setup", statusLabel: "Before Sprint setup" };
	}

	if (isFuture) {
		return { kind: "future", statusLabel: "Upcoming" };
	}

	if (isToday) {
		return {
			kind: "today",
			statusLabel:
				day.completedTasksCount > 0 ? "Today · In progress" : "Today",
		};
	}

	if (day.completedTasksCount > 0 || day.isActiveDay) {
		return { kind: "completed", statusLabel: "Completed activity" };
	}

	return { kind: "missed", statusLabel: "No completed activities" };
}

export function resolveWeeklyActivityModel(
	sprint: SprintWeekResponse,
): DashboardWeeklyActivityModel {
	const days: WeeklyActivityDayDatum[] = sprint.days.map((day) => {
		const { kind, statusLabel } = classifyWeeklyActivityDay(
			day,
			sprint.todayDate,
		);
		return {
			calendarDate: day.calendarDate,
			shortDay: getShortDayNameFromIsoWeekday(day.dayOfWeek),
			fullDateLabel: formatDashboardHeaderDate(day.calendarDate),
			completedCount: day.completedTasksCount,
			totalTasksCount: day.totalTasksCount,
			focusedMinutes: day.focusedMinutes,
			isToday: day.calendarDate === sprint.todayDate,
			isFuture: day.calendarDate > sprint.todayDate,
			isActiveDay: day.isActiveDay,
			kind,
			statusLabel,
			daySummary: day.daySummary,
		};
	});

	return {
		days,
		currentStreak: sprint.streak.currentStreak,
		longestStreak: sprint.streak.longestStreak,
		activeToday: sprint.streak.activeToday,
		totalCompletedThisWeek: sprint.metrics.completedTasksCount,
		hasRestDays: days.some((d) => d.kind === "rest"),
		hasPausedDays: days.some(
			(d) => d.kind === "paused" || d.kind === "pending_pause",
		),
		weekNumber: sprint.week.sprintWeekNumber,
		isReadOnly: Boolean(sprint.isReadOnly),
	};
}

export function shouldFetchReadinessForStage(stage: LearnerStage): boolean {
	return (
		stage === "diagnosed" ||
		stage === "paid_new" ||
		stage === "paid_active" ||
		stage === "paid_expired"
	);
}

export function shouldFetchSprintForStage(stage: LearnerStage): boolean {
	return (
		stage === "paid_new" || stage === "paid_active" || stage === "paid_expired"
	);
}

export function shouldFetchCareerQuestForJourney(
	journey: LearnerJourney | undefined,
): boolean {
	if (!journey?.enrollmentId) return false;
	return journey.enrollment?.accessTier === "paid_pass";
}

import { httpSessionStore } from "@/api/auth-session-store";
import type { DiagnosticStatusSummary } from "@/api/contracts/learner/diagnostic";
import type { IntakeProfile } from "@/api/contracts/learner/enrollment";
import type {
	LearnerJourney,
	LearnerPersonalInfo,
	LearnerProgress,
	UpcomingActivityPreview,
} from "@/api/contracts/learner/learner";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	formatShortMonthDay,
	getDhakaWeekBoundsForDate,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import {
	deriveLearnerStage,
	hasActivePaidPass,
	isPassExpired,
} from "@/lib/learner-stage";
import { refreshReviewQueueStatuses } from "@/mocks/engines/review-queue-engine";
import { computeFullScoringEvaluation } from "@/mocks/engines/scoring-engine";
import { findAssessment, findTrack } from "@/mocks/engines/shared";
import {
	buildPreparationScoringSummary,
	buildUnpersistedDayPlaceholder,
	computeEnrollmentStreak,
	computeSprintWeekMetrics,
	formatSprintDayView,
} from "@/mocks/engines/sprint-engine";
import { buildEnrollmentSubscriptionStatus } from "@/mocks/handlers/learner/payment.handler";
import { getEffectiveSprintNow } from "@/mocks/handlers/learner/sprint.handler";
import { apiFail, mockApi } from "@/mocks/runtime";
import { batchStore } from "@/mocks/stores/batch-store";
import {
	type LearnerRecord,
	learnerStore,
	requireLearnerSession,
} from "@/mocks/stores/learner-store";

export interface ProfileUpdateInput extends LearnerPersonalInfo {
	fullName: string;
}

export type PreferencesInput = Pick<
	IntakeProfile,
	"weeklyHours" | "preferredSchedule" | "preparationPreferences"
>;

function deriveProgress(record: LearnerRecord): LearnerProgress | null {
	const { enrollment, sprintDays } = record;
	if (!enrollment || enrollment.accessTier !== "paid_pass") return null;

	const now = getEffectiveSprintNow(record);
	const todayDhaka = toDhakaDateString(now);
	const expired = isPassExpired(enrollment, now);
	const hasSprint =
		sprintDays.length > 0 || Boolean(record.sprintSetupCompleted);

	if (!hasSprint && !expired) {
		return null;
	}

	const dayByDate = new Map(sprintDays.map((d) => [d.calendarDate, d]));
	const currentWeekBounds = getDhakaWeekBoundsForDate(enrollment, todayDhaka);
	const weekDays = currentWeekBounds.calendarDates.map((dateStr) => {
		const persisted = dayByDate.get(dateStr);
		return persisted
			? formatSprintDayView(persisted, todayDhaka)
			: buildUnpersistedDayPlaceholder(
					dateStr,
					currentWeekBounds.sprintWeekNumber,
				);
	});

	const weeklyMetrics = computeSprintWeekMetrics(weekDays);
	const streak = computeEnrollmentStreak({
		enrollment,
		sprintDaysList: sprintDays,
		asOfDate: now,
	});
	const scoringSummary = buildPreparationScoringSummary({
		enrollment,
		sprintDaysList: sprintDays,
		weekMetrics: weeklyMetrics,
		streak,
		asOfDate: now,
	});
	const refreshedReviews = refreshReviewQueueStatuses(
		record.reviewQueue,
		todayDhaka,
	);
	const fullScoring = computeFullScoringEvaluation({
		enrollment,
		sprintDays,
		missionAttempts: record.missionAttempts,
		scoreLedger: record.scoreLedger,
		reviewQueue: refreshedReviews,
		xpEvents: record.xpEvents,
		persistedAchievements: record.persistedAchievements,
		dailyHistory: record.dailyScoreHistory,
		scoringConfigMode: record.scoringConfigMode,
		asOfDate: now,
	});
	const { readiness, achievementsAndRoad } = fullScoring;
	const hasAnyScoringEvidence =
		readiness.mastery.assessedSkillsCount > 0 ||
		readiness.consistency.totalLifetimeActiveDays > 0;
	const syncedScoringSummary = {
		...scoringSummary,
		consistencyPercent:
			readiness.consistency.plannedDaysCount > 0 ||
			readiness.consistency.activeDaysInWindowCount > 0
				? readiness.consistency.consistencyScore
				: scoringSummary.consistencyPercent,
		masteryPercent:
			readiness.mastery.assessedSkillsCount > 0
				? readiness.mastery.overallMastery
				: null,
		xpTotal: readiness.xpAndEngagement.xpTotal,
		preMentorScore: hasAnyScoringEvidence
			? {
					value: readiness.scores.preMentorScore,
					max: 60 as const,
					evidence: `${readiness.config.label} · Mastery ${readiness.mastery.overallMastery.toFixed(0)}% & Consistency ${readiness.consistency.consistencyScore.toFixed(0)}%. Mock Interview unlock threshold: ${readiness.gates.mockInterviewGate.requiredPreMentorScore}/60 + required checkpoints.`,
				}
			: null,
		readinessScore: readiness.scores.isCompleteReadinessScore
			? readiness.scores.readinessScore
			: null,
	};

	const todayView = weekDays.find((d) => d.calendarDate === todayDhaka) ?? null;

	let todayStatusLabel: string | null = null;
	if (todayView?.persisted) {
		if (todayView.dayType === "rest") todayStatusLabel = "Rest day";
		else if (todayView.dayType === "exam_pause")
			todayStatusLabel = "Examination pause";
		else if (todayView.dayType === "holiday_pause")
			todayStatusLabel = "Holiday pause";
		else if (todayView.dayType === "extended_pause") {
			todayStatusLabel =
				todayView.pauseStatus === "approved"
					? "Approved extended pause"
					: todayView.pauseStatus === "pending_approval"
						? "Extended pause pending review"
						: null;
		}
	}

	const todaysSprint = (todayView?.plannedTasks ?? []).map((task) => ({
		id: task.id,
		title: task.title,
		kind: task.taskType,
		skill: task.skillName,
		estimatedMinutes: task.estimatedMinutes,
		referenceId: task.referenceId,
		completed: task.completed,
		availableInCurrentPhase: task.availableInCurrentPhase,
	}));

	const dueReviewsCount = refreshedReviews.filter(
		(r) => r.status === "due",
	).length;
	const nextMilestone = readiness.gates.mockInterviewUnlocked
		? {
				label: "Professional Mock Interview eligibility met",
				detail:
					"Your Pre-Mentor Score and required checkpoints qualify. Booking launches in an upcoming phase.",
				href: LEARNER_ROUTES.readiness,
			}
		: readiness.mastery.requiredCheckpointsPassed <
				readiness.mastery.requiredCheckpointsTotal
			? {
					label: `${readiness.mastery.requiredCheckpointsPassed}/${readiness.mastery.requiredCheckpointsTotal} required Chapter Checkpoints passed`,
					detail: `Next Career Road milestone: ${achievementsAndRoad.nextMilestone?.title ?? achievementsAndRoad.currentTitle} (${achievementsAndRoad.nextMilestone ? `${achievementsAndRoad.nextMilestone.xpRequired - achievementsAndRoad.xpTotal} XP to go` : "reached"}).`,
					href: LEARNER_ROUTES.careerQuest,
				}
			: {
					label: `Reach ${readiness.gates.mockInterviewGate.requiredPreMentorScore}/60 Pre-Mentor Score`,
					detail: `Currently ${readiness.scores.preMentorScore.toFixed(1)}/60 under ${readiness.config.label}.`,
					href: LEARNER_ROUTES.readiness,
				};

	const upcoming: UpcomingActivityPreview[] = [];
	if (hasActivePaidPass(enrollment, now)) {
		for (const day of sprintDays) {
			if (day.calendarDate <= todayDhaka) continue;
			if (day.dayType !== "planned" && day.pauseStatus !== "none") {
				upcoming.push({
					id: `up_pause_${day.calendarDate}`,
					title:
						day.dayType === "rest"
							? "Scheduled rest day"
							: day.dayType === "exam_pause"
								? "Examination pause"
								: day.dayType === "holiday_pause"
									? "Holiday pause"
									: day.pauseStatus === "approved"
										? "Approved extended pause"
										: "Extended pause (pending review)",
					detail:
						day.pauseStatus === "pending_approval"
							? "Awaiting Platform Admin decision"
							: "Protected in your weekly Sprint",
					when: formatShortMonthDay(day.calendarDate),
				});
			} else {
				const milestone = day.plannedTasks.find(
					(t) =>
						t.taskType === "chapter_checkpoint" ||
						t.taskType === "peer_interview" ||
						t.taskType === "mentor_interview",
				);
				if (milestone) {
					upcoming.push({
						id: `up_task_${milestone.id}`,
						title: milestone.title,
						detail: milestone.skillName,
						when: formatShortMonthDay(day.calendarDate),
					});
				}
			}
			if (upcoming.length >= 3) break;
		}
	}

	return {
		sprintWeek: currentWeekBounds.sprintWeekNumber,
		xp: syncedScoringSummary.xpTotal,
		currentStreakDays: streak.currentStreak,
		longestStreakDays: streak.longestStreak,
		activeDaysCount: syncedScoringSummary.activePreparationDaysCount,
		preMentorScore: syncedScoringSummary.preMentorScore,
		readinessScore: syncedScoringSummary.readinessScore,
		weeklyMetrics,
		streak,
		scoringSummary: syncedScoringSummary,
		todayStatusLabel,
		todaysSprint,
		upcoming,
		nextMilestone,
		dueReviewsCount,
		requiredCheckpointsPassed: readiness.mastery.requiredCheckpointsPassed,
		requiredCheckpointsTotal: readiness.mastery.requiredCheckpointsTotal,
		mockInterviewUnlocked: readiness.gates.mockInterviewUnlocked,
	};
}

function buildJourney(): LearnerJourney {
	const user = requireLearnerSession();
	const record = learnerStore.read(user.id);
	const { enrollment } = record;
	const attempt =
		enrollment && record.attempt?.enrollmentId === enrollment.id
			? record.attempt
			: null;
	const report =
		enrollment && record.report?.enrollmentId === enrollment.id
			? record.report
			: null;
	const track = enrollment ? findTrack(enrollment.careerTrackSlug) : null;
	const assessment = enrollment
		? findAssessment(enrollment.careerTrackSlug)
		: null;
	const totalQuestions = assessment ? assessment.questions.length : 0;
	const answeredCount =
		attempt && assessment
			? assessment.questions.filter((q) => {
					const resp = attempt.responses[q.id];
					if (!resp) return false;
					return resp.type === "single_choice"
						? Boolean(resp.optionId)
						: resp.text.trim().length > 0;
				}).length
			: 0;
	const flaggedCount = attempt ? attempt.flaggedQuestionIds.length : 0;

	const diagnostic: DiagnosticStatusSummary = {
		status: attempt ? attempt.status : "not_started",
		analysisStatus:
			attempt?.status === "submitted"
				? report
					? "completed"
					: "processing"
				: "not_started",
		attemptId: attempt?.id ?? null,
		answeredCount,
		flaggedCount,
		totalQuestions,
		submittedAt: attempt?.submittedAt ?? null,
	};

	const effectiveNow = getEffectiveSprintNow(record);
	const subscription = buildEnrollmentSubscriptionStatus(record, effectiveNow);
	const batch = enrollment
		? batchStore.getLearnerBatchView(
				enrollment.batchId,
				enrollment.batchJoinedAt ?? enrollment.passStartedAt,
			)
		: null;
	const hasGeneratedSprint = Boolean(
		record.sprintSetupCompleted || record.sprintDays.length > 0,
	);
	const stage = deriveLearnerStage(
		enrollment,
		attempt,
		hasGeneratedSprint,
		effectiveNow,
	);

	return {
		learner: {
			id: user.id,
			fullName: user.fullName,
			email: user.email,
			emailVerified: user.status === "active",
			provider: user.provider,
			personal: record.personal,
		},
		stage,
		enrollment,
		careerTrack: track
			? {
					slug: track.slug,
					title: track.title,
					category: track.category,
					shortDescription: track.shortDescription,
					icon: track.icon,
					skills: track.skills,
					level: track.level,
				}
			: null,
		diagnostic,
		subscription,
		batch,
		hasGeneratedSprint,
		progress: attempt?.status === "submitted" ? deriveProgress(record) : null,
	};
}

export const learnerService = {
	getJourney: () => mockApi(buildJourney, "Learner journey retrieved.", 240),

	updateProfile: (input: ProfileUpdateInput) =>
		mockApi(() => {
			const user = requireLearnerSession();
			const current = httpSessionStore.getSession();
			if (current) {
				httpSessionStore.setSession({
					...current,
					user: { ...current.user, fullName: input.fullName.trim() },
				});
			}
			learnerStore.update(user.id, (record) => ({
				...record,
				personal: {
					phone: input.phone?.trim() || undefined,
					city: input.city?.trim() || undefined,
				},
			}));
			return buildJourney();
		}, "Profile updated."),

	updatePreferences: (input: PreferencesInput) =>
		mockApi(() => {
			const user = requireLearnerSession();
			const record = learnerStore.read(user.id);
			if (!record.enrollment?.intakeProfile) {
				apiFail(
					"PROFILE_INCOMPLETE",
					"Complete your candidate profile before updating preferences.",
				);
			}
			const enrollment = {
				...record.enrollment,
				intakeProfile: { ...record.enrollment.intakeProfile, ...input },
			};
			learnerStore.write(user.id, { ...record, enrollment });
			return enrollment;
		}, "Preparation preferences saved."),
};

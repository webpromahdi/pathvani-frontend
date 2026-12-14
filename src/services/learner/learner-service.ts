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
import { apiFail, mockApi } from "@/services/api-client";
import { authService } from "@/services/auth-service";
import { batchStore } from "@/services/learner/batch-store";
import {
	type LearnerRecord,
	learnerStore,
	requireLearnerSession,
} from "@/services/learner/learner-store";
import { buildEnrollmentSubscriptionStatus } from "@/services/learner/payment-service";
import { findAssessment, findTrack } from "@/services/learner/shared";
import {
	buildPreparationScoringSummary,
	buildUnpersistedDayPlaceholder,
	computeEnrollmentStreak,
	computeSprintWeekMetrics,
	formatSprintDayView,
} from "@/services/learner/sprint-engine";
import type { DiagnosticStatusSummary } from "@/types/diagnostic";
import type { IntakeProfile } from "@/types/enrollment";
import type {
	LearnerJourney,
	LearnerPersonalInfo,
	LearnerProgress,
	UpcomingActivityPreview,
} from "@/types/learner";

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

	const now = new Date();
	const todayDhaka = toDhakaDateString(now);
	const expired = isPassExpired(enrollment, now);
	const hasSprint = sprintDays.length > 0;

	if (!hasSprint && !expired) {
		return null;
	}

	const dayByDate = new Map(sprintDays.map((d) => [d.calendarDate, d]));
	const currentWeekBounds = getDhakaWeekBoundsForDate(enrollment, todayDhaka);
	const weekDays = currentWeekBounds.calendarDates.map((dateStr) => {
		const persisted = dayByDate.get(dateStr);
		return persisted
			? formatSprintDayView(persisted)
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
		completed: task.completed,
		availableInCurrentPhase: task.availableInCurrentPhase,
	}));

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
		xp: scoringSummary.xpTotal,
		currentStreakDays: streak.currentStreak,
		longestStreakDays: streak.longestStreak,
		activeDaysCount: scoringSummary.activePreparationDaysCount,
		preMentorScore: scoringSummary.preMentorScore,
		readinessScore: scoringSummary.readinessScore,
		weeklyMetrics,
		streak,
		scoringSummary,
		todayStatusLabel,
		todaysSprint,
		upcoming,
	};
}

function buildJourney(): LearnerJourney {
	const user = requireLearnerSession();
	const record = learnerStore.read(user.id);
	const { enrollment, attempt } = record;
	const track = enrollment ? findTrack(enrollment.careerTrackSlug) : null;
	const totalQuestions = enrollment
		? findAssessment(enrollment.careerTrackSlug).questions.length
		: 0;

	const diagnostic: DiagnosticStatusSummary = {
		status: attempt ? attempt.status : "not_started",
		attemptId: attempt?.id ?? null,
		answeredCount: attempt ? Object.keys(attempt.responses).length : 0,
		totalQuestions,
		submittedAt: attempt?.submittedAt ?? null,
	};

	const subscription = buildEnrollmentSubscriptionStatus(record);
	const batch = enrollment
		? batchStore.getLearnerBatchView(
				enrollment.batchId,
				enrollment.batchJoinedAt ?? enrollment.passStartedAt,
			)
		: null;
	const hasGeneratedSprint = record.sprintDays.length > 0;
	const stage = deriveLearnerStage(enrollment, attempt, hasGeneratedSprint);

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
			authService.applyAccountUpdate({ fullName: input.fullName });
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

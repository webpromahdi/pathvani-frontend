"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mentorClient } from "@/api/clients/mentor.client";
import type {
	CalibrationAssessmentStatus,
	InterviewReleaseStage,
	MentorInterviewScope,
	MentorInterviewStatus,
	MentorIssueCategory,
	MentorNotificationPreferences,
	MentorPaymentStatus,
	MentorPayoutProvider,
	MentorScorecardCriterionInput,
	MentorScorecardDraftPayload,
	MentorScorecardMustHaveFlag,
	ReviewRequestStatus,
	SlotGenerationSpecInput,
} from "@/api/contracts/mentor";
import { useSession } from "@/features/auth/hooks/use-session";

export function useMentorId(): string {
	return useSession().user?.id ?? "anonymous";
}

export const mentorKeys = {
	all: (mentorId: string) => ["mentor", mentorId] as const,
	// Screen 1: My Interviews & Notifications
	dashboardSummary: (mentorId: string) =>
		["mentor", mentorId, "dashboard", "summary"] as const,
	nextInterview: (mentorId: string) =>
		["mentor", mentorId, "interviews", "next"] as const,
	actionRequired: (mentorId: string) =>
		["mentor", mentorId, "interviews", "action-required"] as const,
	interviews: (mentorId: string, params?: object) =>
		["mentor", mentorId, "interviews", "list", params ?? {}] as const,
	interviewDetail: (mentorId: string, interviewId: string | null) =>
		[
			"mentor",
			mentorId,
			"interviews",
			"detail",
			interviewId ?? "none",
		] as const,
	assignedCandidate: (mentorId: string, interviewId: string | null) =>
		[
			"mentor",
			mentorId,
			"interviews",
			"candidate",
			interviewId ?? "none",
		] as const,
	interviewScoringGuide: (mentorId: string, interviewId: string | null) =>
		[
			"mentor",
			mentorId,
			"interviews",
			"scoring-guide",
			interviewId ?? "none",
		] as const,
	disputes: (mentorId: string, params?: object) =>
		["mentor", mentorId, "disputes", params ?? {}] as const,
	notifications: (mentorId: string, params?: object) =>
		["mentor", mentorId, "notifications", params ?? {}] as const,

	// Screen 2: My Availability
	weeklyCalendar: (mentorId: string, params?: object) =>
		["mentor", mentorId, "availability", "calendar", params ?? {}] as const,
	capacity: (mentorId: string, weekStartDate?: string) =>
		[
			"mentor",
			mentorId,
			"availability",
			"capacity",
			weekStartDate ?? "current",
		] as const,

	// Screen 3: My Earnings
	earningsSummary: (mentorId: string) =>
		["mentor", mentorId, "earnings", "summary"] as const,
	monthlyEarnings: (mentorId: string, months: number) =>
		["mentor", mentorId, "earnings", "monthly", months] as const,
	interviewEarnings: (mentorId: string, params?: object) =>
		["mentor", mentorId, "earnings", "interviews", params ?? {}] as const,
	compensationAdjustments: (mentorId: string) =>
		["mentor", mentorId, "earnings", "adjustments"] as const,
	payments: (mentorId: string, params?: object) =>
		["mentor", mentorId, "earnings", "payments", params ?? {}] as const,
	paymentDetail: (mentorId: string, paymentId: string | null) =>
		[
			"mentor",
			mentorId,
			"earnings",
			"payment-detail",
			paymentId ?? "none",
		] as const,

	// Workflow 4: Interview Room
	roomState: (mentorId: string, interviewId: string) =>
		["mentor", mentorId, "room", interviewId, "state"] as const,
	roomGuide: (mentorId: string, interviewId: string) =>
		["mentor", mentorId, "room", interviewId, "guide"] as const,

	// Workflow 5: Scorecard
	scorecardInit: (mentorId: string, interviewId: string) =>
		["mentor", mentorId, "scorecard", interviewId, "init"] as const,
	submittedScorecard: (mentorId: string, scorecardId: string | null) =>
		["mentor", mentorId, "scorecard", "detail", scorecardId ?? "none"] as const,

	// Workflow 6: Profile & Calibration
	profile: (mentorId: string) => ["mentor", mentorId, "profile"] as const,
	calibrationStatus: (mentorId: string) =>
		["mentor", mentorId, "calibration", "status"] as const,
	calibrationAssessments: (mentorId: string, params?: object) =>
		["mentor", mentorId, "calibration", "assessments", params ?? {}] as const,
	calibrationAssessmentDetail: (
		mentorId: string,
		assessmentId: string | null,
	) =>
		[
			"mentor",
			mentorId,
			"calibration",
			"assessment-detail",
			assessmentId ?? "none",
		] as const,
};

const MENTOR_STALE_MS = 30_000;

export function useInvalidateMentor() {
	const queryClient = useQueryClient();
	const mentorId = useMentorId();

	return {
		all: () =>
			queryClient.invalidateQueries({ queryKey: mentorKeys.all(mentorId) }),
		interviews: () => {
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "dashboard"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "interviews"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "disputes"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "notifications"],
			});
		},
		availability: () => {
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "availability"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "dashboard"],
			});
		},
		earnings: () => {
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "earnings"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "dashboard"],
			});
		},
		scorecards: (interviewId?: string, scorecardId?: string | null) => {
			if (interviewId) {
				void queryClient.invalidateQueries({
					queryKey: mentorKeys.scorecardInit(mentorId, interviewId),
				});
				void queryClient.invalidateQueries({
					queryKey: mentorKeys.interviewDetail(mentorId, interviewId),
				});
			}
			if (scorecardId) {
				void queryClient.invalidateQueries({
					queryKey: mentorKeys.submittedScorecard(mentorId, scorecardId),
				});
			}
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "interviews"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "dashboard"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "earnings"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "disputes"],
			});
		},
		profileAndCalibration: () => {
			void queryClient.invalidateQueries({
				queryKey: mentorKeys.profile(mentorId),
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "calibration"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "dashboard"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "interviews", "action-required"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "availability", "capacity"],
			});
		},
		notifications: () =>
			queryClient.invalidateQueries({
				queryKey: ["mentor", mentorId, "notifications"],
			}),
	};
}

// ============================================================================
// Screen 1 Queries & Mutations
// ============================================================================

export function useMentorDashboardSummary() {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.dashboardSummary(mentorId),
		queryFn: () => mentorClient.getDashboardSummary(),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorNextInterview() {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.nextInterview(mentorId),
		queryFn: () => mentorClient.getNextInterview(),
		staleTime: 15_000,
		refetchInterval: 30_000,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorActionRequired() {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.actionRequired(mentorId),
		queryFn: () => mentorClient.getActionRequired(),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorInterviewsList(params: {
	scope?: MentorInterviewScope;
	status?: MentorInterviewStatus;
	careerTrackId?: string;
	search?: string;
	sortBy?: "scheduledStartAt" | "createdAt" | "status";
	sortOrder?: "asc" | "desc";
	page?: number;
	limit?: number;
}) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.interviews(mentorId, params),
		queryFn: () => mentorClient.listInterviews(params),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorInterviewDetail(interviewId: string | null) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.interviewDetail(mentorId, interviewId),
		queryFn: () => mentorClient.getInterviewDetail(interviewId as string),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous" && Boolean(interviewId),
	});
}

export function useMentorAssignedCandidate(interviewId: string | null) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.assignedCandidate(mentorId, interviewId),
		queryFn: () => mentorClient.getAssignedCandidate(interviewId as string),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous" && Boolean(interviewId),
	});
}

export function useMentorInterviewScoringGuide(interviewId: string | null) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.interviewScoringGuide(mentorId, interviewId),
		queryFn: () => mentorClient.getInterviewScoringGuide(interviewId as string),
		staleTime: 5 * 60_000,
		enabled: mentorId !== "anonymous" && Boolean(interviewId),
	});
}

export function useMentorDisputesList(
	params: {
		status?: ReviewRequestStatus;
		requestType?: "score_dispute" | "scorecard_correction";
		page?: number;
		limit?: number;
	} = {},
) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.disputes(mentorId, params),
		queryFn: () => mentorClient.listDisputes(params),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorNotifications(
	params: { isRead?: boolean; page?: number; limit?: number } = { limit: 20 },
) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.notifications(mentorId, params),
		queryFn: () => mentorClient.listNotifications(params),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useSyncMentorNotifications() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: () => mentorClient.syncNotifications(),
		onSuccess: () => {
			void invalidate.notifications();
		},
	});
}

export function useMarkMentorNotificationRead() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (notificationId: string) =>
			mentorClient.markNotificationRead(notificationId),
		onSuccess: () => {
			void invalidate.notifications();
		},
	});
}

export function useMarkAllMentorNotificationsRead() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: () => mentorClient.markAllNotificationsRead(),
		onSuccess: () => {
			void invalidate.notifications();
		},
	});
}

export function useCancelMentorInterview() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (params: {
			interviewId: string;
			reason: string;
			releaseSlot?: boolean;
		}) =>
			mentorClient.cancelInterview(params.interviewId, {
				reason: params.reason,
				releaseSlot: params.releaseSlot,
			}),
		onSuccess: () => {
			invalidate.interviews();
			invalidate.availability();
		},
	});
}

export function useRecordCandidateNoShow() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (params: { interviewId: string; note?: string }) =>
			mentorClient.recordCandidateNoShow(params.interviewId, {
				note: params.note,
			}),
		onSuccess: () => {
			invalidate.interviews();
			invalidate.availability();
		},
	});
}

export function useRespondToMentorDispute() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (params: {
			reviewRequestId: string;
			responseText: string;
			supportsCorrection?: boolean;
			scorecardId?: string | null;
		}) =>
			mentorClient.respondToDispute(params.reviewRequestId, {
				responseText: params.responseText,
				supportsCorrection: params.supportsCorrection,
			}),
		onSuccess: (_data, vars) => {
			invalidate.scorecards(undefined, vars.scorecardId);
		},
	});
}

// ============================================================================
// Screen 2: My Availability Queries & Mutations
// ============================================================================

export function useMentorWeeklyCalendar(params: {
	weekStartDate?: string;
	careerTrackId?: string;
}) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.weeklyCalendar(mentorId, params),
		queryFn: () => mentorClient.getWeeklyCalendar(params),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorCapacityAndTracks(weekStartDate?: string) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.capacity(mentorId, weekStartDate),
		queryFn: () => mentorClient.getCapacityAndTracks({ weekStartDate }),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function usePreviewBulkSlots() {
	return useMutation({
		mutationFn: (body: SlotGenerationSpecInput) =>
			mentorClient.previewBulkSlots(body),
	});
}

export function useBulkCreateSlots() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (body: SlotGenerationSpecInput & { skipConflicts?: boolean }) =>
			mentorClient.bulkCreateSlots(body),
		onSuccess: () => {
			invalidate.availability();
		},
	});
}

export function useCreateSingleSlot() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (body: { careerTrackId: string; slotStartAt: string }) =>
			mentorClient.createSingleSlot(body),
		onSuccess: () => {
			invalidate.availability();
		},
	});
}

export function useDeleteAvailabilitySlot() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (slotId: string) => mentorClient.deleteSlot(slotId),
		onSuccess: () => {
			invalidate.availability();
		},
	});
}

// ============================================================================
// Screen 3: My Earnings Queries
// ============================================================================

export function useMentorEarningsSummary() {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.earningsSummary(mentorId),
		queryFn: () => mentorClient.getEarningsSummary(),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorMonthlyEarnings(months = 12) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.monthlyEarnings(mentorId, months),
		queryFn: () => mentorClient.getMonthlyEarnings({ months }),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorInterviewEarnings(params: {
	releaseStage?: InterviewReleaseStage;
	month?: string;
	page?: number;
	limit?: number;
}) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.interviewEarnings(mentorId, params),
		queryFn: () => mentorClient.listInterviewEarnings(params),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorCompensationAdjustments() {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.compensationAdjustments(mentorId),
		queryFn: () => mentorClient.listCompensationAdjustments(),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorPaymentsList(params: {
	status?: MentorPaymentStatus;
	page?: number;
	limit?: number;
}) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.payments(mentorId, params),
		queryFn: () => mentorClient.listPayments(params),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useMentorPaymentDetail(paymentId: string | null) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.paymentDetail(mentorId, paymentId),
		queryFn: () => mentorClient.getPaymentDetail(paymentId as string),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous" && Boolean(paymentId),
	});
}

// ============================================================================
// Workflow 4: Professional Interview Room Queries & Mutations
// ============================================================================

export function useMentorRoomState(interviewId: string) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.roomState(mentorId, interviewId),
		queryFn: () => mentorClient.getRoomState(interviewId),
		staleTime: 0,
		enabled: mentorId !== "anonymous" && Boolean(interviewId),
	});
}

export function useMentorRoomGuide(interviewId: string, enabled = true) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.roomGuide(mentorId, interviewId),
		queryFn: () => mentorClient.getRoomGuide(interviewId),
		staleTime: 60_000,
		enabled: mentorId !== "anonymous" && Boolean(interviewId) && enabled,
	});
}

export function useJoinMentorRoom() {
	return useMutation({
		mutationFn: (interviewId: string) => mentorClient.joinRoom(interviewId),
	});
}

export function useGenerateMentorRoomQuestions() {
	const queryClient = useQueryClient();
	const mentorId = useMentorId();
	return useMutation({
		mutationFn: (params: {
			interviewId: string;
			difficulty?: "beginner" | "intermediate" | "advanced";
			regenerate?: boolean;
		}) =>
			mentorClient.generateRoomQuestions(params.interviewId, {
				difficulty: params.difficulty,
				regenerate: params.regenerate ?? true,
			}),
		onSuccess: (data, vars) => {
			queryClient.setQueryData(
				mentorKeys.roomGuide(mentorId, vars.interviewId),
				data,
			);
		},
	});
}

export function useNextMentorRoomQuestion() {
	const queryClient = useQueryClient();
	const mentorId = useMentorId();
	return useMutation({
		mutationFn: (interviewId: string) =>
			mentorClient.nextRoomQuestion(interviewId),
		onSuccess: (_data, interviewId) => {
			void queryClient.invalidateQueries({
				queryKey: mentorKeys.roomGuide(mentorId, interviewId),
			});
			void queryClient.invalidateQueries({
				queryKey: mentorKeys.roomState(mentorId, interviewId),
			});
		},
	});
}

export function useCompleteMentorRoom() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (params: { interviewId: string; completionNote?: string }) =>
			mentorClient.completeRoom(params.interviewId, {
				completionNote: params.completionNote,
			}),
		onSuccess: () => {
			invalidate.interviews();
			invalidate.availability();
		},
	});
}

export function useReportMentorRoomIssue() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (params: {
			interviewId: string;
			category: MentorIssueCategory;
			description: string;
			requestRedo?: boolean;
		}) =>
			mentorClient.reportRoomIssue(params.interviewId, {
				category: params.category,
				description: params.description,
				requestRedo: params.requestRedo,
			}),
		onSuccess: () => {
			invalidate.interviews();
		},
	});
}

// ============================================================================
// Workflow 5: Mentor Scorecard Queries & Mutations
// ============================================================================

export function useMentorScorecardInit(interviewId: string) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.scorecardInit(mentorId, interviewId),
		queryFn: () => mentorClient.initScorecard(interviewId),
		staleTime: 0,
		enabled: mentorId !== "anonymous" && Boolean(interviewId),
	});
}

export function useSubmittedScorecardDetail(scorecardId: string | null) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.submittedScorecard(mentorId, scorecardId),
		queryFn: () => mentorClient.getSubmittedScorecard(scorecardId as string),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous" && Boolean(scorecardId),
	});
}

export function useSaveMentorScorecardDraft() {
	return useMutation({
		mutationFn: (params: {
			interviewId: string;
			body: Omit<
				MentorScorecardDraftPayload,
				"aiDraftNote" | "aiDraftGeneratedAt"
			>;
		}) => mentorClient.saveScorecardDraft(params.interviewId, params.body),
	});
}

export function useGenerateAiScorecardNote() {
	return useMutation({
		mutationFn: (params: {
			interviewId: string;
			criteriaScores: MentorScorecardCriterionInput[];
			strength?: string;
			improvementPoint?: string;
			mustHaveFlags?: MentorScorecardMustHaveFlag[];
			mentorKeyObservations?: string;
		}) =>
			mentorClient.generateAiNoteDraft(params.interviewId, {
				criteriaScores: params.criteriaScores,
				strength: params.strength,
				improvementPoint: params.improvementPoint,
				mustHaveFlags: params.mustHaveFlags,
				mentorKeyObservations: params.mentorKeyObservations,
			}),
	});
}

export function useValidateMentorScorecard() {
	return useMutation({
		mutationFn: (params: {
			interviewId: string;
			body: {
				criteriaScores: MentorScorecardCriterionInput[];
				strength: string;
				improvementPoint: string;
				assessmentNote: string;
				mustHaveFlags: MentorScorecardMustHaveFlag[];
				recommendedTopicIds: string[];
				privateDeliveryFeedback?: string;
			};
		}) => mentorClient.validateScorecard(params.interviewId, params.body),
	});
}

export function useSubmitMentorScorecard() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (params: {
			interviewId: string;
			body: {
				criteriaScores: MentorScorecardCriterionInput[];
				strength: string;
				improvementPoint: string;
				assessmentNote: string;
				mustHaveFlags: MentorScorecardMustHaveFlag[];
				recommendedTopicIds: string[];
				privateDeliveryFeedback?: string;
			};
		}) => mentorClient.submitScorecard(params.interviewId, params.body),
		onSuccess: (saved, vars) => {
			invalidate.scorecards(vars.interviewId, saved.id);
		},
	});
}

export function useRequestScorecardCorrection() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (params: {
			scorecardId: string;
			reason: string;
			proposedCriteriaScores?: MentorScorecardCriterionInput[];
			proposedStrength?: string;
			proposedImprovementPoint?: string;
			proposedAssessmentNote?: string;
		}) =>
			mentorClient.requestScorecardCorrection(params.scorecardId, {
				reason: params.reason,
				proposedCriteriaScores: params.proposedCriteriaScores,
				proposedStrength: params.proposedStrength,
				proposedImprovementPoint: params.proposedImprovementPoint,
				proposedAssessmentNote: params.proposedAssessmentNote,
			}),
		onSuccess: (_data, vars) => {
			invalidate.scorecards(undefined, vars.scorecardId);
		},
	});
}

// ============================================================================
// Workflow 6: Profile, Verification & Calibration Queries & Mutations
// ============================================================================

export function useMentorProfile() {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.profile(mentorId),
		queryFn: () => mentorClient.getProfile(),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous",
	});
}

export function useUpdateMentorProfile() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (body: {
			fullName?: string;
			phone?: string;
			headline?: string;
			bio?: string;
			title?: string;
			company?: string;
			avatarUrl?: string;
			focusCriteria?: string[];
			payoutMethod?: {
				provider: MentorPayoutProvider;
				accountMasked: string;
			};
		}) => mentorClient.updateProfile(body),
		onSuccess: () => {
			invalidate.profileAndCalibration();
		},
	});
}

export function useUpdateMentorPreferences() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (prefs: Partial<MentorNotificationPreferences>) =>
			mentorClient.updatePreferences(prefs),
		onSuccess: () => {
			invalidate.profileAndCalibration();
		},
	});
}

export function useMentorCalibrationStatus(enabled = true) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.calibrationStatus(mentorId),
		queryFn: () => mentorClient.getCalibrationStatus(),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous" && enabled,
	});
}

export function useMentorCalibrationAssessments(
	params: {
		status?: CalibrationAssessmentStatus;
		page?: number;
		limit?: number;
	} = { limit: 20 },
	enabled = true,
) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.calibrationAssessments(mentorId, params),
		queryFn: () => mentorClient.listCalibrationAssessments(params),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous" && enabled,
	});
}

export function useMentorCalibrationAssessmentDetail(
	assessmentId: string | null,
) {
	const mentorId = useMentorId();
	return useQuery({
		queryKey: mentorKeys.calibrationAssessmentDetail(mentorId, assessmentId),
		queryFn: () =>
			mentorClient.getCalibrationAssessmentDetail(assessmentId as string),
		staleTime: MENTOR_STALE_MS,
		enabled: mentorId !== "anonymous" && Boolean(assessmentId),
	});
}

export function useSubmitCalibrationAssessment() {
	const invalidate = useInvalidateMentor();
	return useMutation({
		mutationFn: (params: {
			assessmentId: string;
			criteriaScores: MentorScorecardCriterionInput[];
			strength: string;
			improvementPoint: string;
			assessmentNote: string;
		}) =>
			mentorClient.submitCalibrationAssessment(params.assessmentId, {
				criteriaScores: params.criteriaScores,
				strength: params.strength,
				improvementPoint: params.improvementPoint,
				assessmentNote: params.assessmentNote,
			}),
		onSuccess: () => {
			invalidate.profileAndCalibration();
		},
	});
}

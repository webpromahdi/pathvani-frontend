import type { PaginatedResult } from "@/api/contracts/api";
import type {
	BackendMentorScorecardRecord,
	CalibrationAssessmentStatus,
	InterviewReleaseStage,
	MentorActionRequiredResponse,
	MentorAiDraftNoteResponse,
	MentorAssignedCandidateSummary,
	MentorBulkCreateSlotsResponse,
	MentorCalibrationAssessmentDetail,
	MentorCalibrationAssessmentSummary,
	MentorCalibrationStatusResponse,
	MentorCapacityResponse,
	MentorCompensationAdjustmentsResponse,
	MentorCompleteRoomResponse,
	MentorDashboardSummary,
	MentorEarningsSummary,
	MentorInterviewDetail,
	MentorInterviewEarningItem,
	MentorInterviewListItem,
	MentorInterviewScope,
	MentorInterviewScoringGuideResponse,
	MentorInterviewStatus,
	MentorIssueCategory,
	MentorMonthlyEarningsResponse,
	MentorNextInterview,
	MentorNotificationPreferences,
	MentorNotificationRecord,
	MentorNotificationsResponse,
	MentorPaymentDetail,
	MentorPaymentListItem,
	MentorPaymentStatus,
	MentorPayoutProvider,
	MentorProfileResponse,
	MentorReviewRequestRecord,
	MentorRoomGuideResponse,
	MentorRoomJoinResponse,
	MentorRoomStateResponse,
	MentorScorecardCriterionInput,
	MentorScorecardDraftPayload,
	MentorScorecardInitResponse,
	MentorScorecardMustHaveFlag,
	MentorScorecardValidationResponse,
	MentorSlotPreviewResponse,
	MentorSlotStatus,
	MentorSubmittedScorecardDetail,
	MentorWeeklyCalendarResponse,
	ReviewRequestStatus,
	SlotGenerationSpecInput,
	SubmitCalibrationAssessmentResponse,
} from "@/api/contracts/mentor";
import { httpRequest, httpRequestPaginated } from "@/api/http-client";

export interface MentorRequestOptions {
	baseUrl?: string;
}

export const mentorClient = {
	// =========================================================================
	// Screen 1: My Interviews, Disputes & Notifications
	// =========================================================================
	getDashboardSummary: (
		options?: MentorRequestOptions,
	): Promise<MentorDashboardSummary> =>
		httpRequest<MentorDashboardSummary>("/api/v1/mentor/dashboard/summary", {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	getNextInterview: (
		options?: MentorRequestOptions,
	): Promise<MentorNextInterview | null> =>
		httpRequest<MentorNextInterview | null>("/api/v1/mentor/interviews/next", {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	getActionRequired: (
		options?: MentorRequestOptions,
	): Promise<MentorActionRequiredResponse> =>
		httpRequest<MentorActionRequiredResponse>(
			"/api/v1/mentor/interviews/action-required",
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	listInterviews: (
		query: {
			scope?: MentorInterviewScope;
			status?: MentorInterviewStatus;
			careerTrackId?: string;
			dateFrom?: string;
			dateTo?: string;
			search?: string;
			sortBy?: "scheduledStartAt" | "createdAt" | "status";
			sortOrder?: "asc" | "desc";
			page?: number;
			limit?: number;
		} = {},
		options?: MentorRequestOptions,
	): Promise<PaginatedResult<MentorInterviewListItem>> =>
		httpRequestPaginated<MentorInterviewListItem>("/api/v1/mentor/interviews", {
			method: "GET",
			query,
			baseUrl: options?.baseUrl,
		}),

	getInterviewDetail: (
		interviewId: string,
		options?: MentorRequestOptions,
	): Promise<MentorInterviewDetail> =>
		httpRequest<MentorInterviewDetail>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	getAssignedCandidate: (
		interviewId: string,
		options?: MentorRequestOptions,
	): Promise<MentorAssignedCandidateSummary> =>
		httpRequest<MentorAssignedCandidateSummary>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/candidate`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	getInterviewScoringGuide: (
		interviewId: string,
		options?: MentorRequestOptions,
	): Promise<MentorInterviewScoringGuideResponse> =>
		httpRequest<MentorInterviewScoringGuideResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/scoring-guide`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	cancelInterview: (
		interviewId: string,
		body: { reason: string; releaseSlot?: boolean },
		options?: MentorRequestOptions,
	): Promise<unknown> =>
		httpRequest<unknown>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/cancel`,
			{
				method: "POST",
				body: {
					reason: body.reason.trim(),
					releaseSlot: body.releaseSlot ?? false,
				},
				baseUrl: options?.baseUrl,
			},
		),

	recordCandidateNoShow: (
		interviewId: string,
		body: { note?: string } = {},
		options?: MentorRequestOptions,
	): Promise<unknown> =>
		httpRequest<unknown>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/no-show`,
			{
				method: "POST",
				body: body.note?.trim() ? { note: body.note.trim() } : {},
				baseUrl: options?.baseUrl,
			},
		),

	listDisputes: (
		query: {
			status?: ReviewRequestStatus;
			requestType?: "score_dispute" | "scorecard_correction";
			page?: number;
			limit?: number;
		} = {},
		options?: MentorRequestOptions,
	): Promise<PaginatedResult<MentorReviewRequestRecord>> =>
		httpRequestPaginated<MentorReviewRequestRecord>("/api/v1/mentor/disputes", {
			method: "GET",
			query,
			baseUrl: options?.baseUrl,
		}),

	respondToDispute: (
		reviewRequestId: string,
		body: { responseText: string; supportsCorrection?: boolean },
		options?: MentorRequestOptions,
	): Promise<MentorReviewRequestRecord> =>
		httpRequest<MentorReviewRequestRecord>(
			`/api/v1/mentor/disputes/${encodeURIComponent(reviewRequestId)}/respond`,
			{
				method: "POST",
				body: {
					responseText: body.responseText.trim(),
					supportsCorrection: body.supportsCorrection ?? false,
				},
				baseUrl: options?.baseUrl,
			},
		),

	listNotifications: (
		query: {
			isRead?: boolean;
			severity?: "critical" | "warning" | "info";
			category?: string;
			page?: number;
			limit?: number;
		} = {},
		options?: MentorRequestOptions,
	): Promise<MentorNotificationsResponse> =>
		httpRequest<MentorNotificationsResponse>("/api/v1/mentor/notifications", {
			method: "GET",
			query: {
				...query,
				isRead: query.isRead !== undefined ? String(query.isRead) : undefined,
			},
			baseUrl: options?.baseUrl,
		}),

	syncNotifications: (
		options?: MentorRequestOptions,
	): Promise<{
		syncedAt: string;
		newNotificationsCreated: number;
		activeActionItemsCount: number;
	}> =>
		httpRequest("/api/v1/mentor/notifications/sync", {
			method: "POST",
			baseUrl: options?.baseUrl,
		}),

	markNotificationRead: (
		notificationId: string,
		options?: MentorRequestOptions,
	): Promise<MentorNotificationRecord> =>
		httpRequest<MentorNotificationRecord>(
			`/api/v1/mentor/notifications/${encodeURIComponent(notificationId)}/read`,
			{
				method: "PATCH",
				baseUrl: options?.baseUrl,
			},
		),

	markAllNotificationsRead: (
		options?: MentorRequestOptions,
	): Promise<{ markedReadCount: number }> =>
		httpRequest<{ markedReadCount: number }>(
			"/api/v1/mentor/notifications/read-all",
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		),

	// =========================================================================
	// Screen 2: My Availability
	// =========================================================================
	getWeeklyCalendar: (
		query: { weekStartDate?: string; careerTrackId?: string } = {},
		options?: MentorRequestOptions,
	): Promise<MentorWeeklyCalendarResponse> =>
		httpRequest<MentorWeeklyCalendarResponse>(
			"/api/v1/mentor/availability/calendar",
			{
				method: "GET",
				query,
				baseUrl: options?.baseUrl,
			},
		),

	getCapacityAndTracks: (
		query: { weekStartDate?: string } = {},
		options?: MentorRequestOptions,
	): Promise<MentorCapacityResponse> =>
		httpRequest<MentorCapacityResponse>(
			"/api/v1/mentor/availability/capacity",
			{
				method: "GET",
				query,
				baseUrl: options?.baseUrl,
			},
		),

	previewBulkSlots: (
		body: SlotGenerationSpecInput,
		options?: MentorRequestOptions,
	): Promise<MentorSlotPreviewResponse> =>
		httpRequest<MentorSlotPreviewResponse>(
			"/api/v1/mentor/availability/slots/preview",
			{
				method: "POST",
				body: {
					...body,
					slotDurationMinutes: 10,
				},
				baseUrl: options?.baseUrl,
			},
		),

	bulkCreateSlots: (
		body: SlotGenerationSpecInput & { skipConflicts?: boolean },
		options?: MentorRequestOptions,
	): Promise<MentorBulkCreateSlotsResponse> =>
		httpRequest<MentorBulkCreateSlotsResponse>(
			"/api/v1/mentor/availability/slots/bulk",
			{
				method: "POST",
				body: {
					...body,
					slotDurationMinutes: 10,
					skipConflicts: body.skipConflicts ?? false,
				},
				baseUrl: options?.baseUrl,
			},
		),

	createSingleSlot: (
		body: { careerTrackId: string; slotStartAt: string },
		options?: MentorRequestOptions,
	): Promise<{ id: string; status: MentorSlotStatus }> =>
		httpRequest<{ id: string; status: MentorSlotStatus }>(
			"/api/v1/mentor/availability/slots",
			{
				method: "POST",
				body: {
					careerTrackId: body.careerTrackId,
					slotStartAt: body.slotStartAt,
					durationMinutes: 10,
				},
				baseUrl: options?.baseUrl,
			},
		),

	deleteSlot: (
		slotId: string,
		options?: MentorRequestOptions,
	): Promise<{ id: string; status: MentorSlotStatus }> =>
		httpRequest<{ id: string; status: MentorSlotStatus }>(
			`/api/v1/mentor/availability/slots/${encodeURIComponent(slotId)}`,
			{
				method: "DELETE",
				baseUrl: options?.baseUrl,
			},
		),

	// =========================================================================
	// Screen 3: My Earnings
	// =========================================================================
	getEarningsSummary: (
		options?: MentorRequestOptions,
	): Promise<MentorEarningsSummary> =>
		httpRequest<MentorEarningsSummary>("/api/v1/mentor/earnings/summary", {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	getMonthlyEarnings: (
		query: { months?: number } = {},
		options?: MentorRequestOptions,
	): Promise<MentorMonthlyEarningsResponse> =>
		httpRequest<MentorMonthlyEarningsResponse>(
			"/api/v1/mentor/earnings/monthly",
			{
				method: "GET",
				query,
				baseUrl: options?.baseUrl,
			},
		),

	listInterviewEarnings: (
		query: {
			releaseStage?: InterviewReleaseStage;
			month?: string;
			page?: number;
			limit?: number;
		} = {},
		options?: MentorRequestOptions,
	): Promise<PaginatedResult<MentorInterviewEarningItem>> =>
		httpRequestPaginated<MentorInterviewEarningItem>(
			"/api/v1/mentor/earnings/interviews",
			{
				method: "GET",
				query,
				baseUrl: options?.baseUrl,
			},
		),

	listCompensationAdjustments: (
		options?: MentorRequestOptions,
	): Promise<MentorCompensationAdjustmentsResponse> =>
		httpRequest<MentorCompensationAdjustmentsResponse>(
			"/api/v1/mentor/earnings/adjustments",
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	listPayments: (
		query: {
			status?: MentorPaymentStatus;
			page?: number;
			limit?: number;
		} = {},
		options?: MentorRequestOptions,
	): Promise<PaginatedResult<MentorPaymentListItem>> =>
		httpRequestPaginated<MentorPaymentListItem>(
			"/api/v1/mentor/earnings/payments",
			{
				method: "GET",
				query,
				baseUrl: options?.baseUrl,
			},
		),

	getPaymentDetail: (
		paymentId: string,
		options?: MentorRequestOptions,
	): Promise<MentorPaymentDetail> =>
		httpRequest<MentorPaymentDetail>(
			`/api/v1/mentor/earnings/payments/${encodeURIComponent(paymentId)}`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	// =========================================================================
	// Workflow 4: Professional Interview Room
	// =========================================================================
	getRoomState: (
		interviewId: string,
		options?: MentorRequestOptions,
	): Promise<MentorRoomStateResponse> =>
		httpRequest<MentorRoomStateResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/room/state`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	joinRoom: (
		interviewId: string,
		options?: MentorRequestOptions,
	): Promise<MentorRoomJoinResponse> =>
		httpRequest<MentorRoomJoinResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/room/join`,
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		),

	getRoomGuide: (
		interviewId: string,
		options?: MentorRequestOptions,
	): Promise<MentorRoomGuideResponse> =>
		httpRequest<MentorRoomGuideResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/room/guide`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	generateRoomQuestions: (
		interviewId: string,
		body: {
			focusTopicIds?: string[];
			difficulty?: "beginner" | "intermediate" | "advanced";
			regenerate?: boolean;
		} = {},
		options?: MentorRequestOptions,
	): Promise<MentorRoomGuideResponse> =>
		httpRequest<MentorRoomGuideResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/room/questions/generate`,
			{
				method: "POST",
				body: {
					...(body.focusTopicIds ? { focusTopicIds: body.focusTopicIds } : {}),
					difficulty: body.difficulty ?? "intermediate",
					regenerate: body.regenerate ?? true,
				},
				baseUrl: options?.baseUrl,
			},
		),

	nextRoomQuestion: (interviewId: string, options?: MentorRequestOptions) =>
		httpRequest<{
			interviewId: string;
			currentQuestionIndex: number;
			totalQuestions: number;
			safePrompt: {
				questionIndex: number;
				totalQuestions: number;
				question: string;
			} | null;
			mentorQuestion: {
				question: string;
				referenceAnswer: string;
				requiredElements: string[];
				commonMisconceptions: string[];
				followUps: string[];
			} | null;
		}>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/room/questions/next`,
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		),

	completeRoom: (
		interviewId: string,
		body: { completionNote?: string } = {},
		options?: MentorRequestOptions,
	): Promise<MentorCompleteRoomResponse> =>
		httpRequest<MentorCompleteRoomResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/room/complete`,
			{
				method: "POST",
				body: body.completionNote?.trim()
					? { completionNote: body.completionNote.trim() }
					: {},
				baseUrl: options?.baseUrl,
			},
		),

	reportRoomIssue: (
		interviewId: string,
		body: {
			category: MentorIssueCategory;
			description: string;
			requestRedo?: boolean;
		},
		options?: MentorRequestOptions,
	): Promise<unknown> =>
		httpRequest<unknown>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/room/report-issue`,
			{
				method: "POST",
				body: {
					category: body.category,
					description: body.description.trim(),
					requestRedo: body.requestRedo ?? true,
				},
				baseUrl: options?.baseUrl,
			},
		),

	// =========================================================================
	// Workflow 5: Mentor Scorecard
	// =========================================================================
	initScorecard: (
		interviewId: string,
		options?: MentorRequestOptions,
	): Promise<MentorScorecardInitResponse> =>
		httpRequest<MentorScorecardInitResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/scorecard/init`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	saveScorecardDraft: (
		interviewId: string,
		body: Omit<
			MentorScorecardDraftPayload,
			"aiDraftNote" | "aiDraftGeneratedAt"
		>,
		options?: MentorRequestOptions,
	): Promise<{ id: string; updatedAt: string }> =>
		httpRequest<{ id: string; updatedAt: string }>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/scorecard/draft`,
			{
				method: "PUT",
				body,
				baseUrl: options?.baseUrl,
			},
		),

	generateAiNoteDraft: (
		interviewId: string,
		body: {
			criteriaScores: MentorScorecardCriterionInput[];
			strength?: string;
			improvementPoint?: string;
			mustHaveFlags?: MentorScorecardMustHaveFlag[];
			mentorKeyObservations?: string;
		},
		options?: MentorRequestOptions,
	): Promise<MentorAiDraftNoteResponse> =>
		httpRequest<MentorAiDraftNoteResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/scorecard/ai-draft-note`,
			{
				method: "POST",
				body: {
					criteriaScores: body.criteriaScores,
					...(body.strength?.trim() ? { strength: body.strength.trim() } : {}),
					...(body.improvementPoint?.trim()
						? { improvementPoint: body.improvementPoint.trim() }
						: {}),
					mustHaveFlags: body.mustHaveFlags ?? [],
					...(body.mentorKeyObservations?.trim()
						? { mentorKeyObservations: body.mentorKeyObservations.trim() }
						: {}),
				},
				baseUrl: options?.baseUrl,
			},
		),

	validateScorecard: (
		interviewId: string,
		body: {
			criteriaScores: MentorScorecardCriterionInput[];
			strength: string;
			improvementPoint: string;
			assessmentNote: string;
			mustHaveFlags: MentorScorecardMustHaveFlag[];
			recommendedTopicIds: string[];
			privateDeliveryFeedback?: string;
		},
		options?: MentorRequestOptions,
	): Promise<MentorScorecardValidationResponse> =>
		httpRequest<MentorScorecardValidationResponse>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/scorecard/validate`,
			{
				method: "POST",
				body,
				baseUrl: options?.baseUrl,
			},
		),

	submitScorecard: (
		interviewId: string,
		body: {
			criteriaScores: MentorScorecardCriterionInput[];
			strength: string;
			improvementPoint: string;
			assessmentNote: string;
			mustHaveFlags: MentorScorecardMustHaveFlag[];
			recommendedTopicIds: string[];
			privateDeliveryFeedback?: string;
		},
		options?: MentorRequestOptions,
	): Promise<BackendMentorScorecardRecord> =>
		httpRequest<BackendMentorScorecardRecord>(
			`/api/v1/mentor/interviews/${encodeURIComponent(interviewId)}/scorecard`,
			{
				method: "POST",
				body,
				baseUrl: options?.baseUrl,
			},
		),

	getSubmittedScorecard: (
		scorecardId: string,
		options?: MentorRequestOptions,
	): Promise<MentorSubmittedScorecardDetail> =>
		httpRequest<MentorSubmittedScorecardDetail>(
			`/api/v1/mentor/scorecards/${encodeURIComponent(scorecardId)}`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	requestScorecardCorrection: (
		scorecardId: string,
		body: {
			reason: string;
			proposedCriteriaScores?: MentorScorecardCriterionInput[];
			proposedStrength?: string;
			proposedImprovementPoint?: string;
			proposedAssessmentNote?: string;
		},
		options?: MentorRequestOptions,
	): Promise<MentorReviewRequestRecord> =>
		httpRequest<MentorReviewRequestRecord>(
			`/api/v1/mentor/scorecards/${encodeURIComponent(scorecardId)}/correction-requests`,
			{
				method: "POST",
				body: {
					reason: body.reason.trim(),
					...(body.proposedCriteriaScores
						? { proposedCriteriaScores: body.proposedCriteriaScores }
						: {}),
					...(body.proposedStrength?.trim()
						? { proposedStrength: body.proposedStrength.trim() }
						: {}),
					...(body.proposedImprovementPoint?.trim()
						? { proposedImprovementPoint: body.proposedImprovementPoint.trim() }
						: {}),
					...(body.proposedAssessmentNote?.trim()
						? { proposedAssessmentNote: body.proposedAssessmentNote.trim() }
						: {}),
				},
				baseUrl: options?.baseUrl,
			},
		),

	// =========================================================================
	// Workflow 6: Profile, Verification & Calibration
	// =========================================================================
	getProfile: (
		options?: MentorRequestOptions,
	): Promise<MentorProfileResponse> =>
		httpRequest<MentorProfileResponse>("/api/v1/mentor/profile", {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	updateProfile: (
		body: {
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
		},
		options?: MentorRequestOptions,
	): Promise<MentorProfileResponse> =>
		httpRequest<MentorProfileResponse>("/api/v1/mentor/profile", {
			method: "PATCH",
			body,
			baseUrl: options?.baseUrl,
		}),

	updatePreferences: (
		notificationPreferences: Partial<MentorNotificationPreferences>,
		options?: MentorRequestOptions,
	): Promise<{ notificationPreferences: MentorNotificationPreferences }> =>
		httpRequest<{ notificationPreferences: MentorNotificationPreferences }>(
			"/api/v1/mentor/preferences",
			{
				method: "PATCH",
				body: { notificationPreferences },
				baseUrl: options?.baseUrl,
			},
		),

	getCalibrationStatus: (
		options?: MentorRequestOptions,
	): Promise<MentorCalibrationStatusResponse> =>
		httpRequest<MentorCalibrationStatusResponse>(
			"/api/v1/mentor/calibration/status",
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	listCalibrationAssessments: (
		query: {
			status?: CalibrationAssessmentStatus;
			page?: number;
			limit?: number;
		} = {},
		options?: MentorRequestOptions,
	): Promise<PaginatedResult<MentorCalibrationAssessmentSummary>> =>
		httpRequestPaginated<MentorCalibrationAssessmentSummary>(
			"/api/v1/mentor/calibration/assessments",
			{
				method: "GET",
				query,
				baseUrl: options?.baseUrl,
			},
		),

	getCalibrationAssessmentDetail: (
		assessmentId: string,
		options?: MentorRequestOptions,
	): Promise<MentorCalibrationAssessmentDetail> =>
		httpRequest<MentorCalibrationAssessmentDetail>(
			`/api/v1/mentor/calibration/assessments/${encodeURIComponent(assessmentId)}`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	submitCalibrationAssessment: (
		assessmentId: string,
		body: {
			criteriaScores: MentorScorecardCriterionInput[];
			strength: string;
			improvementPoint: string;
			assessmentNote: string;
		},
		options?: MentorRequestOptions,
	): Promise<SubmitCalibrationAssessmentResponse> =>
		httpRequest<SubmitCalibrationAssessmentResponse>(
			`/api/v1/mentor/calibration/assessments/${encodeURIComponent(assessmentId)}/submit`,
			{
				method: "POST",
				body,
				baseUrl: options?.baseUrl,
			},
		),
};

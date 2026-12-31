import type {
	AdminAttentionItemsResponse,
	AdminAuditLogItem,
	AdminBatchCareerQuestProgress,
	AdminBatchListItem,
	AdminBatchMembersResponse,
	AdminBatchProgressAnalytics,
	AdminBatchReadinessDistribution,
	AdminBatchSkillGapHeatmap,
	AdminCareerTrackDetail,
	AdminCareerTrackListItem,
	AdminCentralReviewsResponse,
	AdminConfigVersionHistoryItem,
	AdminEnrollmentListItem,
	AdminEnrollmentTrends,
	AdminFinancialSummary,
	AdminLearnerProgressDetail,
	AdminMentorCapacityAnalytics,
	AdminMentorDetail,
	AdminMentorListItem,
	AdminMentorPayoutHistoryItem,
	AdminMentorPayoutSummaryResponse,
	AdminMissionItem,
	AdminNotificationsResponse,
	AdminOverviewSummary,
	AdminPassportItem,
	AdminPaymentListItem,
	AdminPeerParticipationAnalytics,
	AdminPeerRoomItem,
	AdminPeerRoomParticipantsResponse,
	AdminPeerRoomTurnsResponse,
	AdminPendingReviewsOverview,
	AdminPlatformAdminItem,
	AdminPrepRulesResponse,
	AdminProInterviewDetail,
	AdminProInterviewItem,
	AdminQuestionBankItem,
	AdminRefundItem,
	AdminRevenueAnalytics,
	AdminReviewEvidenceResponse,
	AdminRkpValidationResponse,
	AdminRoleKnowledgePackDetail,
	AdminRoleKnowledgePackItem,
	AdminRolesPermissionsResponse,
	AdminSafeUser,
	AdminScoringGuide,
	AdminScoringSettingsResponse,
	AdminSubscriptionItem,
	AdminSubscriptionPricingConfig,
	AdminSupportLearnerItem,
	AdminTechnicalIssueItem,
	AdminThresholdSettingsResponse,
	AdminTodaysInterviews,
	AdminTrackChaptersResponse,
	AdminTrackLearnerStats,
	BackendBatchStatus,
	BackendMentorCalibrationStatus,
	BackendMentorScreeningStatus,
	BackendReviewRequestStatus,
	BackendReviewRequestType,
	BackendUserStatus,
	FreshnessRulesPayload,
	LearnerPassStateFilter,
	PauseLimitsPayload,
	PracticeCreditsPayload,
	ScoringWeightsPayload,
	UnlockThresholdsPayload,
	XpCapsPayload,
} from "@/api/contracts/admin";
import type { PaginatedResult } from "@/api/contracts/api";
import {
	httpRequest,
	httpRequestPaginated,
	httpRequestWithMeta,
} from "@/api/http-client";

export const adminClient = {
	// =========================================================================
	// Screen 1: Overview
	// =========================================================================
	getOverviewSummary: (): Promise<AdminOverviewSummary> =>
		httpRequest<AdminOverviewSummary>("/api/v1/admin/overview/summary"),

	getActiveLearnersByTrack: (): Promise<AdminTrackLearnerStats[]> =>
		httpRequest<AdminTrackLearnerStats[]>(
			"/api/v1/admin/overview/active-learners-by-track",
		),

	getEnrollmentTrends: (query?: {
		days?: number;
		granularity?: "day" | "week";
		careerTrackId?: string;
	}): Promise<AdminEnrollmentTrends> =>
		httpRequest<AdminEnrollmentTrends>(
			"/api/v1/admin/overview/enrollment-trends",
			{ query },
		),

	getTodaysInterviews: (query?: {
		date?: string;
		careerTrackId?: string;
	}): Promise<AdminTodaysInterviews> =>
		httpRequest<AdminTodaysInterviews>(
			"/api/v1/admin/overview/todays-interviews",
			{ query },
		),

	getPendingReviewsOverview: (query?: {
		limit?: number;
	}): Promise<AdminPendingReviewsOverview> =>
		httpRequest<AdminPendingReviewsOverview>(
			"/api/v1/admin/overview/pending-reviews",
			{ query },
		),

	getAttentionItems: (): Promise<AdminAttentionItemsResponse> =>
		httpRequest<AdminAttentionItemsResponse>(
			"/api/v1/admin/overview/attention-items",
		),

	// =========================================================================
	// Screen 2: Users, Mentors & Admins
	// =========================================================================
	listEnrollments: (query?: {
		page?: number;
		limit?: number;
		userId?: string;
		careerTrackId?: string;
		batchId?: string;
		status?: string;
		accessTier?: "free" | "paid_pass";
		passState?: LearnerPassStateFilter;
		search?: string;
	}): Promise<PaginatedResult<AdminEnrollmentListItem>> =>
		httpRequestPaginated<AdminEnrollmentListItem>("/api/v1/enrollments", {
			query,
		}),

	listUsers: (query?: {
		page?: number;
		limit?: number;
		role?: "learner" | "mentor" | "platform_admin" | "recruiter";
		status?: BackendUserStatus;
		search?: string;
	}): Promise<PaginatedResult<AdminSafeUser>> =>
		httpRequestPaginated<AdminSafeUser>("/api/v1/users", { query }),

	getLearnerProgress: (userId: string): Promise<AdminLearnerProgressDetail> =>
		httpRequest<AdminLearnerProgressDetail>(
			`/api/v1/admin/users/${encodeURIComponent(userId)}/learner-progress`,
		),

	provisionUser: (body: {
		fullName: string;
		email: string;
		phone?: string;
		role: "mentor" | "platform_admin" | "recruiter";
		mentorProfile?: {
			expertiseTrackIds: string[];
			credentialsSummary?: string;
		};
	}): Promise<{
		user: AdminSafeUser;
		inviteExpiresAt: string;
		inviteEmailSent: boolean;
	}> =>
		httpRequest("/api/v1/users", {
			method: "POST",
			body,
		}),

	updateUserStatus: (
		userId: string,
		body: { status: "active" | "suspended" | "deleted"; reason: string },
	): Promise<AdminSafeUser> =>
		httpRequest<AdminSafeUser>(
			`/api/v1/users/${encodeURIComponent(userId)}/status`,
			{
				method: "PATCH",
				body,
			},
		),

	resendUserInvite: (
		userId: string,
	): Promise<{ inviteExpiresAt: string; inviteEmailSent: boolean }> =>
		httpRequest(
			`/api/v1/admin/users/${encodeURIComponent(userId)}/resend-invite`,
			{ method: "POST" },
		),

	revokeUserSessions: (
		userId: string,
		body: { reason: string },
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/users/${encodeURIComponent(userId)}/revoke-sessions`,
			{
				method: "POST",
				body,
			},
		),

	listMentors: (query?: {
		page?: number;
		limit?: number;
		screeningStatus?: BackendMentorScreeningStatus;
		calibrationStatus?: BackendMentorCalibrationStatus;
		careerTrackId?: string;
		isActive?: boolean;
		search?: string;
	}): Promise<PaginatedResult<AdminMentorListItem>> =>
		httpRequestPaginated<AdminMentorListItem>("/api/v1/admin/mentors", {
			query,
		}),

	getMentorDetail: (userId: string): Promise<AdminMentorDetail> =>
		httpRequest<AdminMentorDetail>(
			`/api/v1/admin/mentors/${encodeURIComponent(userId)}`,
		),

	upsertMentorProfile: (
		userId: string,
		body: {
			approvedTrackIds: string[];
			headline?: string;
			title?: string;
			company?: string;
			credentials?: string;
			weeklyCapacity?: number;
			isActive?: boolean;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/interviews/admin/mentors/${encodeURIComponent(userId)}/profile`,
			{
				method: "PUT",
				body,
			},
		),

	updateMentorScreening: (
		userId: string,
		body: {
			screeningStatus: BackendMentorScreeningStatus;
			note: string;
			approvedTrackIds?: string[];
			weeklyCapacity?: number;
			credentialsSummary?: string;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/mentors/${encodeURIComponent(userId)}/screening`,
			{
				method: "PATCH",
				body,
			},
		),

	recordMentorCalibration: (
		userId: string,
		body: {
			careerTrackId: string;
			isCalibrated: boolean;
			validityMonths?: number;
			criteriaScores: Array<{
				key: string;
				label: string;
				level: 1 | 2 | 3 | 4;
				note?: string;
			}>;
			assessmentNote: string;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/interviews/admin/mentors/${encodeURIComponent(userId)}/calibration`,
			{
				method: "POST",
				body,
			},
		),

	listPlatformAdmins: (query?: {
		page?: number;
		limit?: number;
		status?: BackendUserStatus;
		search?: string;
	}): Promise<PaginatedResult<AdminPlatformAdminItem>> =>
		httpRequestPaginated<AdminPlatformAdminItem>("/api/v1/admin/admins", {
			query,
		}),

	// =========================================================================
	// Screen 3: Batches
	// =========================================================================
	listBatches: (query?: {
		page?: number;
		limit?: number;
		careerTrackId?: string;
		status?: BackendBatchStatus;
		search?: string;
	}): Promise<PaginatedResult<AdminBatchListItem>> =>
		httpRequestPaginated<AdminBatchListItem>("/api/v1/batches", { query }),

	createBatch: (body: {
		careerTrackId: string;
		name: string;
		code: string;
		capacity?: number;
		status?: "open" | "active";
		startDate: string;
		endDate?: string | null;
	}): Promise<AdminBatchListItem> =>
		httpRequest<AdminBatchListItem>("/api/v1/batches", {
			method: "POST",
			body,
		}),

	updateBatch: (
		batchId: string,
		body: {
			name?: string;
			capacity?: number;
			status?: BackendBatchStatus;
			startDate?: string;
			endDate?: string | null;
		},
	): Promise<AdminBatchListItem> =>
		httpRequest<AdminBatchListItem>(
			`/api/v1/batches/${encodeURIComponent(batchId)}`,
			{
				method: "PATCH",
				body,
			},
		),

	reassignEnrollmentBatch: (
		enrollmentId: string,
		body: { batchId?: string; autoPlace?: boolean },
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/batch`,
			{
				method: "PATCH",
				body,
			},
		),

	getBatchMembers: async (
		batchId: string,
		query?: {
			page?: number;
			limit?: number;
			status?: string;
			search?: string;
			sortBy?:
				| "readinessScore"
				| "preMentorScore"
				| "currentStreak"
				| "joinedAt";
			sortOrder?: "asc" | "desc";
		},
	): Promise<
		AdminBatchMembersResponse & {
			meta: { page: number; limit: number; total: number };
		}
	> => {
		const res = await httpRequestWithMeta<AdminBatchMembersResponse>(
			`/api/v1/admin/batches/${encodeURIComponent(batchId)}/members`,
			{ query },
		);
		return {
			...res.data,
			meta: res.meta ?? {
				page: query?.page ?? 1,
				limit: query?.limit ?? 20,
				total: res.data.members.length,
			},
		};
	},

	getBatchProgressAnalytics: (
		batchId: string,
	): Promise<AdminBatchProgressAnalytics> =>
		httpRequest<AdminBatchProgressAnalytics>(
			`/api/v1/admin/batches/${encodeURIComponent(batchId)}/analytics/progress`,
		),

	getBatchSkillGapHeatmap: (
		batchId: string,
	): Promise<AdminBatchSkillGapHeatmap> =>
		httpRequest<AdminBatchSkillGapHeatmap>(
			`/api/v1/admin/batches/${encodeURIComponent(batchId)}/analytics/skill-gap-heatmap`,
		),

	getBatchCareerQuestProgress: (
		batchId: string,
	): Promise<AdminBatchCareerQuestProgress> =>
		httpRequest<AdminBatchCareerQuestProgress>(
			`/api/v1/admin/batches/${encodeURIComponent(batchId)}/analytics/career-quest`,
		),

	getBatchReadinessDistribution: (
		batchId: string,
	): Promise<AdminBatchReadinessDistribution> =>
		httpRequest<AdminBatchReadinessDistribution>(
			`/api/v1/admin/batches/${encodeURIComponent(batchId)}/analytics/readiness-distribution`,
		),

	getBatchSupportLearners: (
		batchId: string,
		query?: { page?: number; limit?: number; reasonCode?: string },
	): Promise<PaginatedResult<AdminSupportLearnerItem>> =>
		httpRequestPaginated<AdminSupportLearnerItem>(
			`/api/v1/admin/batches/${encodeURIComponent(batchId)}/learners-requiring-support`,
			{ query },
		),

	// =========================================================================
	// Screen 4: Interviews & Squads
	// =========================================================================
	listPeerRooms: (query?: {
		page?: number;
		limit?: number;
		careerTrackId?: string;
		batchId?: string;
		squadId?: string;
		mode?: string;
		status?: string;
		from?: string;
		to?: string;
	}): Promise<PaginatedResult<AdminPeerRoomItem>> =>
		httpRequestPaginated<AdminPeerRoomItem>(
			"/api/v1/admin/interviews/peer-rooms",
			{ query },
		),

	bulkSchedulePeerRooms: (body: {
		careerTrackId: string;
		batchId?: string;
		squadId?: string;
		topicSkillNodeId: string;
		difficulty?: "beginner" | "intermediate" | "advanced";
		startAt: string;
		roomCount: number;
		intervalMinutes?: number;
		cutoffLeadMinutes?: number;
		capacity?: number;
		roomLabelPrefix?: string;
	}): Promise<AdminPeerRoomItem[]> =>
		httpRequest<AdminPeerRoomItem[]>(
			"/api/v1/admin/interviews/peer-rooms/bulk-schedule",
			{
				method: "POST",
				body,
			},
		),

	updatePeerRoom: (
		roomId: string,
		body: {
			roomLabel?: string;
			status?: "open" | "cancelled" | "closed_unused";
			scheduledStartAt?: string;
			announcement?: string | null;
			reason?: string;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/interviews/peer-rooms/${encodeURIComponent(roomId)}`,
			{
				method: "PATCH",
				body,
			},
		),

	getPeerRoomParticipants: (
		roomId: string,
	): Promise<AdminPeerRoomParticipantsResponse> =>
		httpRequest<AdminPeerRoomParticipantsResponse>(
			`/api/v1/admin/interviews/peer-rooms/${encodeURIComponent(roomId)}/participants`,
		),

	getPeerRoomTurns: (roomId: string): Promise<AdminPeerRoomTurnsResponse> =>
		httpRequest<AdminPeerRoomTurnsResponse>(
			`/api/v1/admin/interviews/peer-rooms/${encodeURIComponent(roomId)}/turns`,
		),

	listProfessionalInterviews: (query?: {
		page?: number;
		limit?: number;
		careerTrackId?: string;
		batchId?: string;
		mentorUserId?: string;
		candidateUserId?: string;
		status?: string;
		from?: string;
		to?: string;
	}): Promise<PaginatedResult<AdminProInterviewItem>> =>
		httpRequestPaginated<AdminProInterviewItem>(
			"/api/v1/admin/interviews/professional",
			{ query },
		),

	getProfessionalInterviewDetail: (
		interviewId: string,
	): Promise<AdminProInterviewDetail> =>
		httpRequest<AdminProInterviewDetail>(
			`/api/v1/admin/interviews/professional/${encodeURIComponent(interviewId)}`,
		),

	issueProfessionalRedo: (
		interviewId: string,
		body: { reason: string },
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/interviews/admin/interviews/${encodeURIComponent(interviewId)}/issue-redo`,
			{
				method: "POST",
				body,
			},
		),

	recordProfessionalNoShow: (
		interviewId: string,
		body: { party: "candidate" | "interviewer"; reason: string },
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/interviews/professional/${encodeURIComponent(interviewId)}/no-show`,
			{
				method: "POST",
				body,
			},
		),

	getPeerParticipationAnalytics: (query?: {
		days?: number;
		careerTrackId?: string;
		batchId?: string;
	}): Promise<AdminPeerParticipationAnalytics> =>
		httpRequest<AdminPeerParticipationAnalytics>(
			"/api/v1/admin/interviews/analytics/peer-participation",
			{ query },
		),

	getMentorCapacityAnalytics: (query?: {
		careerTrackId?: string;
		weekStartDate?: string;
	}): Promise<AdminMentorCapacityAnalytics> =>
		httpRequest<AdminMentorCapacityAnalytics>(
			"/api/v1/admin/interviews/analytics/mentor-capacity",
			{ query },
		),

	// =========================================================================
	// Screen 5: Tracks, Curriculum, RKP & Question Bank
	// =========================================================================
	listCareerTracks: (query?: {
		page?: number;
		limit?: number;
		category?: string;
		search?: string;
		includeInactive?: boolean;
	}): Promise<PaginatedResult<AdminCareerTrackListItem>> =>
		httpRequestPaginated<AdminCareerTrackListItem>("/api/v1/career-tracks", {
			query: {
				includeInactive: true,
				limit: 100,
				...query,
			},
		}),

	getCareerTrackDetail: (
		trackIdOrSlug: string,
	): Promise<AdminCareerTrackDetail> =>
		httpRequest<AdminCareerTrackDetail>(
			`/api/v1/career-tracks/${encodeURIComponent(trackIdOrSlug)}`,
		),

	createCareerTrack: (body: {
		name: string;
		slug: string;
		category: string;
		description: string;
		icon?: string;
		level?: string;
		isActive?: boolean;
	}): Promise<AdminCareerTrackListItem> =>
		httpRequest<AdminCareerTrackListItem>("/api/v1/career-tracks", {
			method: "POST",
			body,
		}),

	updateCareerTrack: (
		trackId: string,
		body: {
			name?: string;
			category?: string;
			description?: string;
			icon?: string;
			level?: string;
			isActive?: boolean;
		},
	): Promise<AdminCareerTrackListItem> =>
		httpRequest<AdminCareerTrackListItem>(
			`/api/v1/career-tracks/${encodeURIComponent(trackId)}`,
			{
				method: "PATCH",
				body,
			},
		),

	createSkillNode: (
		trackId: string,
		body: {
			nodeType: "skill" | "topic" | "concept";
			parentId?: string | null;
			slug: string;
			name: string;
			description?: string | null;
			sortOrder?: number;
			isMustHave?: boolean;
			isCheckpointRequired?: boolean;
			weight?: number;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/career-tracks/${encodeURIComponent(trackId)}/skill-nodes`,
			{
				method: "POST",
				body,
			},
		),

	updateSkillNode: (
		trackId: string,
		nodeId: string,
		body: {
			name?: string;
			description?: string | null;
			sortOrder?: number;
			isMustHave?: boolean;
			isCheckpointRequired?: boolean;
			weight?: number;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/career-tracks/${encodeURIComponent(trackId)}/skill-nodes/${encodeURIComponent(nodeId)}`,
			{
				method: "PATCH",
				body,
			},
		),

	deleteSkillNode: (trackId: string, nodeId: string): Promise<unknown> =>
		httpRequest(
			`/api/v1/career-tracks/${encodeURIComponent(trackId)}/skill-nodes/${encodeURIComponent(nodeId)}`,
			{
				method: "DELETE",
			},
		),

	listTrackChapters: (trackId: string): Promise<AdminTrackChaptersResponse> =>
		httpRequest<AdminTrackChaptersResponse>(
			`/api/v1/admin/content/tracks/${encodeURIComponent(trackId)}/chapters`,
		),

	updateChapterCheckpoint: (
		trackId: string,
		topicNodeId: string,
		body: {
			isCheckpointRequired?: boolean;
			passThreshold?: number;
			estimatedMinutes?: number;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/content/tracks/${encodeURIComponent(trackId)}/chapters/${encodeURIComponent(topicNodeId)}/checkpoint`,
			{
				method: "PATCH",
				body,
			},
		),

	listTrackPacks: (
		trackId: string,
		query?: { page?: number; limit?: number; status?: string },
	): Promise<PaginatedResult<AdminRoleKnowledgePackItem>> =>
		httpRequestPaginated<AdminRoleKnowledgePackItem>(
			`/api/v1/career-tracks/${encodeURIComponent(trackId)}/packs`,
			{ query },
		),

	getPackDetail: (packId: string): Promise<AdminRoleKnowledgePackDetail> =>
		httpRequest<AdminRoleKnowledgePackDetail>(
			`/api/v1/admin/content/packs/${encodeURIComponent(packId)}`,
		),

	createTrackPack: (
		trackId: string,
		body: {
			version: string;
			scoringGuide: AdminScoringGuide;
			skillWeights?: Record<string, number>;
			mustHaveSkillIds?: string[];
			provenance?: Array<Record<string, unknown>>;
		},
	): Promise<AdminRoleKnowledgePackItem> =>
		httpRequest<AdminRoleKnowledgePackItem>(
			`/api/v1/career-tracks/${encodeURIComponent(trackId)}/packs`,
			{
				method: "POST",
				body,
			},
		),

	updateTrackPack: (
		trackId: string,
		packId: string,
		body: {
			status?: "draft" | "reviewed" | "approved" | "archived";
			activate?: boolean;
			scoringGuide?: AdminScoringGuide;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/career-tracks/${encodeURIComponent(trackId)}/packs/${encodeURIComponent(packId)}`,
			{
				method: "PATCH",
				body,
			},
		),

	validateRkpMarkdown: (
		markdown: string,
	): Promise<AdminRkpValidationResponse> =>
		httpRequest<AdminRkpValidationResponse>(
			"/api/v1/admin/content/packs/validate",
			{
				method: "POST",
				body: { markdown },
			},
		),

	importRkpMarkdown: (body: {
		markdown: string;
		category: string;
		icon?: string;
		level?: string;
		slugOverride?: string;
		versionOverride?: string;
		packStatus?: "draft" | "reviewed" | "approved";
		activatePack?: boolean;
	}): Promise<unknown> =>
		httpRequest("/api/v1/admin/content/packs/import", {
			method: "POST",
			body,
		}),

	listQuestionBank: (query?: {
		page?: number;
		limit?: number;
		careerTrackId?: string;
		packId?: string;
		skillNodeId?: string;
		difficulty?: "beginner" | "intermediate" | "advanced";
		search?: string;
	}): Promise<PaginatedResult<AdminQuestionBankItem>> =>
		httpRequestPaginated<AdminQuestionBankItem>(
			"/api/v1/admin/content/questions",
			{ query },
		),

	createQuestionBankItem: (
		packId: string,
		body: {
			externalCode: string;
			skillNodeId?: string;
			difficulty?: "beginner" | "intermediate" | "advanced";
			roleRelevance?: "essential" | "important" | "optional";
			title: string;
			content: string;
			questionCategory?: string;
			reviewStatus?: "draft" | "reviewed" | "approved" | "archived";
			sourceIds?: string[];
		},
	): Promise<AdminQuestionBankItem> =>
		httpRequest<AdminQuestionBankItem>(
			`/api/v1/admin/content/packs/${encodeURIComponent(packId)}/questions`,
			{
				method: "POST",
				body,
			},
		),

	updateQuestionBankItem: (
		packId: string,
		chunkId: string,
		body: {
			skillNodeId?: string | null;
			difficulty?: "beginner" | "intermediate" | "advanced";
			title?: string;
			content?: string;
			questionCategory?: string;
			reviewStatus?: "draft" | "reviewed" | "approved" | "archived";
		},
	): Promise<AdminQuestionBankItem> =>
		httpRequest<AdminQuestionBankItem>(
			`/api/v1/admin/content/packs/${encodeURIComponent(packId)}/questions/${encodeURIComponent(chunkId)}`,
			{
				method: "PATCH",
				body,
			},
		),

	listAdminMissions: (query?: {
		page?: number;
		limit?: number;
		careerTrackId?: string;
		missionType?: string;
		reviewStatus?: string;
	}): Promise<PaginatedResult<AdminMissionItem>> =>
		httpRequestPaginated<AdminMissionItem>(
			"/api/v1/career-quest/admin/missions",
			{
				query,
			},
		),

	generateAdminMission: (body: {
		careerTrackId: string;
		skillNodeId?: string;
		chapterNodeId?: string;
		conceptNodeId?: string;
		missionType?: "standard" | "chapter_checkpoint" | "daily_quest" | "review";
		difficulty?: "beginner" | "intermediate" | "advanced";
		challengeCount?: number;
		approveImmediately?: boolean;
	}): Promise<unknown> =>
		httpRequest("/api/v1/career-quest/admin/missions/generate", {
			method: "POST",
			body,
		}),

	reviewAdminMission: (
		missionId: string,
		body: {
			reviewStatus: "reviewed" | "approved" | "archived";
			reviewNote?: string;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/career-quest/admin/missions/${encodeURIComponent(missionId)}/review`,
			{
				method: "PATCH",
				body,
			},
		),

	// =========================================================================
	// Screen 6: Reviews, Disputes, Pauses, Tech Issues, Fraud & Passports
	// =========================================================================
	listCentralReviews: async (query?: {
		page?: number;
		limit?: number;
		requestType?: BackendReviewRequestType;
		status?: BackendReviewRequestStatus;
		search?: string;
	}): Promise<
		AdminCentralReviewsResponse & {
			meta: { page: number; limit: number; total: number };
		}
	> => {
		const res = await httpRequestWithMeta<AdminCentralReviewsResponse>(
			"/api/v1/admin/reviews",
			{ query },
		);
		return {
			...res.data,
			meta: res.meta ?? {
				page: query?.page ?? 1,
				limit: query?.limit ?? 20,
				total: res.data.items.length,
			},
		};
	},

	getReviewEvidence: (
		reviewRequestId: string,
	): Promise<AdminReviewEvidenceResponse> =>
		httpRequest<AdminReviewEvidenceResponse>(
			`/api/v1/admin/reviews/${encodeURIComponent(reviewRequestId)}`,
		),

	assignReviewRequest: (
		reviewRequestId: string,
		body?: { assignedAdminId?: string },
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/reviews/${encodeURIComponent(reviewRequestId)}/assign`,
			{
				method: "PATCH",
				body: body ?? {},
			},
		),

	resolveScoreDispute: (
		reviewRequestId: string,
		body: {
			decision: "dismiss" | "correct";
			resolutionNote: string;
			correctedCriteriaScores?: Array<{
				key: string;
				label: string;
				level: 1 | 2 | 3 | 4;
				note?: string;
			}>;
			correctedStrength?: string;
			correctedImprovementPoint?: string;
			correctedAssessmentNote?: string;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/interviews/admin/disputes/${encodeURIComponent(reviewRequestId)}/resolve`,
			{
				method: "POST",
				body,
			},
		),

	reviewExtendedPause: (
		reviewRequestId: string,
		body: { decision: "approved" | "rejected"; resolutionNote: string },
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/sprints/admin/extended-pauses/${encodeURIComponent(reviewRequestId)}/review`,
			{
				method: "POST",
				body,
			},
		),

	listTechnicalIssues: (query?: {
		page?: number;
		limit?: number;
		status?: string;
		category?: string;
	}): Promise<PaginatedResult<AdminTechnicalIssueItem>> =>
		httpRequestPaginated<AdminTechnicalIssueItem>(
			"/api/v1/admin/reviews/technical-issues",
			{ query },
		),

	resolveTechnicalIssue: (
		issueReportId: string,
		body: {
			decision: "dismiss" | "mark_reviewed" | "issue_redo";
			resolutionNote: string;
			peerMissingRole?: "candidate" | "interviewer" | "both";
			makeupExpiryDays?: number;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/reviews/technical-issues/${encodeURIComponent(issueReportId)}/resolve`,
			{
				method: "POST",
				body,
			},
		),

	createContentModerationTicket: (body: {
		targetType: "quest_mission" | "role_knowledge_chunk";
		targetId: string;
		reason: string;
		severity?: "low" | "medium" | "high";
	}): Promise<unknown> =>
		httpRequest("/api/v1/admin/reviews/content-moderation", {
			method: "POST",
			body,
		}),

	resolveContentModeration: (
		reviewRequestId: string,
		body: {
			decision: "keep_approved" | "archive_content" | "reject_report";
			resolutionNote: string;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/reviews/content-moderation/${encodeURIComponent(reviewRequestId)}/resolve`,
			{
				method: "POST",
				body,
			},
		),

	resolveFraudInvestigation: (
		reviewRequestId: string,
		body: {
			decision: "dismiss" | "confirm_fraud";
			resolutionNote: string;
			action?:
				| "none"
				| "suspend_user"
				| "revoke_passport"
				| "adjust_practice_credits";
			passportId?: string;
			enrollmentId?: string;
			practiceCreditDelta?: number;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/reviews/fraud-investigations/${encodeURIComponent(reviewRequestId)}/resolve`,
			{
				method: "POST",
				body,
			},
		),

	listPassports: (query?: {
		page?: number;
		limit?: number;
		status?: "active" | "expired" | "revoked";
		careerTrackId?: string;
		search?: string;
	}): Promise<PaginatedResult<AdminPassportItem>> =>
		httpRequestPaginated<AdminPassportItem>("/api/v1/admin/passports", {
			query,
		}),

	revokePassport: (
		passportId: string,
		body: { revocationReason: string },
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/passports/${encodeURIComponent(passportId)}/revoke`,
			{
				method: "POST",
				body,
			},
		),

	// =========================================================================
	// Screen 7: Payments, Revenue, Passes, Refunds & Mentor Payouts
	// =========================================================================
	getFinancialSummary: (): Promise<AdminFinancialSummary> =>
		httpRequest<AdminFinancialSummary>(
			"/api/v1/admin/payments/financial-summary",
		),

	getRevenueAnalytics: (query?: {
		days?: number;
		granularity?: "day" | "month";
	}): Promise<AdminRevenueAnalytics> =>
		httpRequest<AdminRevenueAnalytics>(
			"/api/v1/admin/payments/revenue-analytics",
			{ query },
		),

	listPayments: (query?: {
		page?: number;
		limit?: number;
		status?: "pending" | "completed" | "failed" | "refunded";
		paymentType?:
			| "pass_purchase"
			| "pass_refund"
			| "mentor_payout"
			| "recruiter_fee";
		provider?: string;
		search?: string;
	}): Promise<PaginatedResult<AdminPaymentListItem>> =>
		httpRequestPaginated<AdminPaymentListItem>("/api/v1/payments", { query }),

	verifyPayment: (paymentId: string): Promise<unknown> =>
		httpRequest(`/api/v1/payments/${encodeURIComponent(paymentId)}/verify`, {
			method: "POST",
			body: {},
		}),

	reviewRiskPayment: (
		paymentId: string,
		body: { decision: "approve" | "reject"; resolutionNote: string },
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/payments/${encodeURIComponent(paymentId)}/risk-review`,
			{
				method: "POST",
				body,
			},
		),

	reconcilePendingPayments: (): Promise<unknown> =>
		httpRequest("/api/v1/payments/admin/reconcile-pending", {
			method: "POST",
		}),

	listSubscriptions: (query?: {
		page?: number;
		limit?: number;
		careerTrackId?: string;
		batchId?: string;
		passState?: "all" | "active" | "expiring_soon" | "expired";
		search?: string;
	}): Promise<PaginatedResult<AdminSubscriptionItem>> =>
		httpRequestPaginated<AdminSubscriptionItem>(
			"/api/v1/admin/payments/subscriptions",
			{ query },
		),

	extendSubscription: (
		enrollmentId: string,
		body: {
			extensionDays: number;
			reasonCategory:
				| "service_failure"
				| "approved_extension"
				| "technical_disruption"
				| "goodwill";
			reason: string;
		},
	): Promise<unknown> =>
		httpRequest(
			`/api/v1/payments/enrollments/${encodeURIComponent(enrollmentId)}/extend`,
			{
				method: "POST",
				body,
			},
		),

	listRefunds: (query?: {
		page?: number;
		limit?: number;
		refundStatus?: "pending" | "approved" | "rejected";
	}): Promise<PaginatedResult<AdminRefundItem>> =>
		httpRequestPaginated<AdminRefundItem>("/api/v1/admin/payments/refunds", {
			query,
		}),

	processRefund: (
		paymentId: string,
		body: {
			decision: "approve" | "reject";
			resolutionNote: string;
			overrideCutoffForServiceFailure?: boolean;
			revokePassAccess?: boolean;
		},
	): Promise<unknown> =>
		httpRequest(`/api/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
			method: "POST",
			body,
		}),

	getSubscriptionPricing: (query?: {
		careerTrackId?: string;
	}): Promise<AdminSubscriptionPricingConfig> =>
		httpRequest<AdminSubscriptionPricingConfig>(
			"/api/v1/admin/payments/subscription-pricing",
			{ query },
		),

	updateSubscriptionPricing: (body: {
		careerTrackId?: string | null;
		payload: AdminSubscriptionPricingConfig["payload"];
	}): Promise<AdminSubscriptionPricingConfig> =>
		httpRequest<AdminSubscriptionPricingConfig>(
			"/api/v1/admin/payments/subscription-pricing",
			{
				method: "PUT",
				body,
			},
		),

	getMentorPayoutSummary: (): Promise<AdminMentorPayoutSummaryResponse> =>
		httpRequest<AdminMentorPayoutSummaryResponse>(
			"/api/v1/admin/payments/mentor-payouts/summary",
		),

	listMentorPayouts: (query?: {
		page?: number;
		limit?: number;
		mentorUserId?: string;
		status?: "pending" | "completed" | "failed" | "refunded";
	}): Promise<PaginatedResult<AdminMentorPayoutHistoryItem>> =>
		httpRequestPaginated<AdminMentorPayoutHistoryItem>(
			"/api/v1/admin/payments/mentor-payouts",
			{ query },
		),

	createMentorPayout: (body: {
		mentorUserId: string;
		provider?: "bkash" | "nagad" | "card" | "sslcommerz" | "sandbox";
		providerRef?: string;
		note: string;
		markCompletedImmediately?: boolean;
	}): Promise<unknown> =>
		httpRequest("/api/v1/admin/payments/mentor-payouts", {
			method: "POST",
			body,
		}),

	// =========================================================================
	// Screen 8: Settings, Rules, Permissions, Audit Logs & Notifications
	// =========================================================================
	getScoringSettings: (query?: {
		careerTrackId?: string;
	}): Promise<AdminScoringSettingsResponse> =>
		httpRequest<AdminScoringSettingsResponse>(
			"/api/v1/admin/settings/scoring",
			{
				query,
			},
		),

	updateScoringSettings: (body: {
		careerTrackId?: string | null;
		scoringWeights?: ScoringWeightsPayload;
		freshnessRules?: FreshnessRulesPayload;
	}): Promise<unknown> =>
		httpRequest("/api/v1/admin/settings/scoring", {
			method: "PUT",
			body,
		}),

	getThresholdSettings: (query?: {
		careerTrackId?: string;
	}): Promise<AdminThresholdSettingsResponse> =>
		httpRequest<AdminThresholdSettingsResponse>(
			"/api/v1/admin/settings/thresholds",
			{ query },
		),

	updateThresholdSettings: (body: {
		careerTrackId?: string | null;
		unlockThresholds: UnlockThresholdsPayload;
	}): Promise<unknown> =>
		httpRequest("/api/v1/admin/settings/thresholds", {
			method: "PUT",
			body,
		}),

	getPrepRules: (query?: {
		careerTrackId?: string;
	}): Promise<AdminPrepRulesResponse> =>
		httpRequest<AdminPrepRulesResponse>("/api/v1/admin/settings/rules", {
			query,
		}),

	updatePrepRules: (body: {
		careerTrackId?: string | null;
		pauseLimits?: PauseLimitsPayload;
		practiceCredits?: PracticeCreditsPayload;
		xpCaps?: XpCapsPayload;
	}): Promise<unknown> =>
		httpRequest("/api/v1/admin/settings/rules", {
			method: "PUT",
			body,
		}),

	listConfigVersionHistory: (query?: {
		page?: number;
		limit?: number;
		configType?: string;
		careerTrackId?: string;
		isActive?: boolean;
	}): Promise<PaginatedResult<AdminConfigVersionHistoryItem>> =>
		httpRequestPaginated<AdminConfigVersionHistoryItem>(
			"/api/v1/admin/settings/version-history",
			{ query },
		),

	getRolesAndPermissions: (): Promise<AdminRolesPermissionsResponse> =>
		httpRequest<AdminRolesPermissionsResponse>(
			"/api/v1/admin/settings/roles-permissions",
		),

	listAuditLogs: (query?: {
		page?: number;
		limit?: number;
		category?: string;
		actorUserId?: string;
		targetType?: string;
		action?: string;
		search?: string;
		from?: string;
		to?: string;
	}): Promise<PaginatedResult<AdminAuditLogItem>> =>
		httpRequestPaginated<AdminAuditLogItem>("/api/v1/audit-logs", { query }),

	listAdminNotifications: async (query?: {
		page?: number;
		limit?: number;
		severity?: "critical" | "warning" | "info";
		category?: string;
		isRead?: boolean;
	}): Promise<
		AdminNotificationsResponse & {
			meta: { page: number; limit: number; total: number };
		}
	> => {
		const res = await httpRequestWithMeta<AdminNotificationsResponse>(
			"/api/v1/admin/settings/notifications",
			{ query },
		);
		return {
			...res.data,
			meta: res.meta ?? {
				page: query?.page ?? 1,
				limit: query?.limit ?? 20,
				total: res.data.items.length,
			},
		};
	},

	syncAdminNotifications: (): Promise<{
		evaluatedAttentionItems: number;
		insertedCount: number;
	}> =>
		httpRequest("/api/v1/admin/settings/notifications/sync", {
			method: "POST",
		}),

	markNotificationRead: (notificationId: string): Promise<unknown> =>
		httpRequest(
			`/api/v1/admin/settings/notifications/${encodeURIComponent(notificationId)}/read`,
			{ method: "PATCH" },
		),

	markAllNotificationsRead: (): Promise<{ markedReadCount: number }> =>
		httpRequest("/api/v1/admin/settings/notifications/read-all", {
			method: "POST",
		}),
};

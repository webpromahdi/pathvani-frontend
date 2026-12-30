"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminClient } from "@/api/clients/admin.client";
import type {
	BackendBatchStatus,
	BackendMentorCalibrationStatus,
	BackendMentorScreeningStatus,
	BackendReviewRequestStatus,
	BackendReviewRequestType,
	BackendUserStatus,
	LearnerPassStateFilter,
} from "@/api/contracts/admin";
import { useSession } from "@/features/auth/hooks/use-session";

export function useAdminId() {
	return useSession().user?.id ?? "anonymous";
}

export const adminKeys = {
	all: (adminId: string) => ["admin", adminId] as const,
	// Overview
	overviewSummary: (adminId: string) =>
		["admin", adminId, "overview", "summary"] as const,
	activeLearnersByTrack: (adminId: string) =>
		["admin", adminId, "overview", "active-learners-by-track"] as const,
	enrollmentTrends: (adminId: string, params?: object) =>
		["admin", adminId, "overview", "enrollment-trends", params ?? {}] as const,
	todaysInterviews: (adminId: string, params?: object) =>
		["admin", adminId, "overview", "todays-interviews", params ?? {}] as const,
	pendingReviewsOverview: (adminId: string) =>
		["admin", adminId, "overview", "pending-reviews"] as const,
	attentionItems: (adminId: string) =>
		["admin", adminId, "overview", "attention-items"] as const,
	// Users
	enrollments: (adminId: string, params?: object) =>
		["admin", adminId, "enrollments", params ?? {}] as const,
	learnerProgress: (adminId: string, userId: string | null) =>
		["admin", adminId, "learner-progress", userId ?? "none"] as const,
	mentors: (adminId: string, params?: object) =>
		["admin", adminId, "mentors", params ?? {}] as const,
	mentorDetail: (adminId: string, userId: string | null) =>
		["admin", adminId, "mentor-detail", userId ?? "none"] as const,
	platformAdmins: (adminId: string, params?: object) =>
		["admin", adminId, "platform-admins", params ?? {}] as const,
	// Batches
	batches: (adminId: string, params?: object) =>
		["admin", adminId, "batches", params ?? {}] as const,
	batchMembers: (adminId: string, batchId: string, params?: object) =>
		["admin", adminId, "batch", batchId, "members", params ?? {}] as const,
	batchProgress: (adminId: string, batchId: string) =>
		["admin", adminId, "batch", batchId, "progress"] as const,
	batchHeatmap: (adminId: string, batchId: string) =>
		["admin", adminId, "batch", batchId, "heatmap"] as const,
	batchCareerQuest: (adminId: string, batchId: string) =>
		["admin", adminId, "batch", batchId, "career-quest"] as const,
	batchReadiness: (adminId: string, batchId: string) =>
		["admin", adminId, "batch", batchId, "readiness"] as const,
	batchSupport: (adminId: string, batchId: string, params?: object) =>
		["admin", adminId, "batch", batchId, "support", params ?? {}] as const,
	// Interviews
	peerRooms: (adminId: string, params?: object) =>
		["admin", adminId, "interviews", "peer-rooms", params ?? {}] as const,
	peerRoomParticipants: (adminId: string, roomId: string | null) =>
		[
			"admin",
			adminId,
			"interviews",
			"peer-room",
			roomId ?? "none",
			"participants",
		] as const,
	peerRoomTurns: (adminId: string, roomId: string | null) =>
		[
			"admin",
			adminId,
			"interviews",
			"peer-room",
			roomId ?? "none",
			"turns",
		] as const,
	proInterviews: (adminId: string, params?: object) =>
		["admin", adminId, "interviews", "professional", params ?? {}] as const,
	proInterviewDetail: (adminId: string, interviewId: string | null) =>
		[
			"admin",
			adminId,
			"interviews",
			"professional-detail",
			interviewId ?? "none",
		] as const,
	peerAnalytics: (adminId: string, params?: object) =>
		["admin", adminId, "interviews", "peer-analytics", params ?? {}] as const,
	mentorCapacity: (adminId: string, params?: object) =>
		["admin", adminId, "interviews", "mentor-capacity", params ?? {}] as const,
	// Tracks & Content
	tracks: (adminId: string, params?: object) =>
		["admin", adminId, "tracks", params ?? {}] as const,
	trackDetail: (adminId: string, trackId: string) =>
		["admin", adminId, "track", trackId] as const,
	trackChapters: (adminId: string, trackId: string) =>
		["admin", adminId, "track", trackId, "chapters"] as const,
	trackPacks: (adminId: string, trackId: string) =>
		["admin", adminId, "track", trackId, "packs"] as const,
	packDetail: (adminId: string, packId: string | null) =>
		["admin", adminId, "pack", packId ?? "none"] as const,
	questions: (adminId: string, params?: object) =>
		["admin", adminId, "questions", params ?? {}] as const,
	missions: (adminId: string, params?: object) =>
		["admin", adminId, "missions", params ?? {}] as const,
	// Reviews
	centralReviews: (adminId: string, params?: object) =>
		["admin", adminId, "reviews", "central", params ?? {}] as const,
	reviewEvidence: (adminId: string, reviewRequestId: string | null) =>
		[
			"admin",
			adminId,
			"reviews",
			"evidence",
			reviewRequestId ?? "none",
		] as const,
	technicalIssues: (adminId: string, params?: object) =>
		["admin", adminId, "reviews", "technical-issues", params ?? {}] as const,
	passports: (adminId: string, params?: object) =>
		["admin", adminId, "passports", params ?? {}] as const,
	// Payments
	financialSummary: (adminId: string) =>
		["admin", adminId, "payments", "financial-summary"] as const,
	revenueAnalytics: (adminId: string, params?: object) =>
		["admin", adminId, "payments", "revenue-analytics", params ?? {}] as const,
	payments: (adminId: string, params?: object) =>
		["admin", adminId, "payments", "list", params ?? {}] as const,
	subscriptions: (adminId: string, params?: object) =>
		["admin", adminId, "payments", "subscriptions", params ?? {}] as const,
	refunds: (adminId: string, params?: object) =>
		["admin", adminId, "payments", "refunds", params ?? {}] as const,
	pricing: (adminId: string) =>
		["admin", adminId, "payments", "pricing"] as const,
	mentorPayoutSummary: (adminId: string) =>
		["admin", adminId, "payments", "mentor-payout-summary"] as const,
	mentorPayouts: (adminId: string, params?: object) =>
		["admin", adminId, "payments", "mentor-payouts", params ?? {}] as const,
	// Settings
	scoringSettings: (adminId: string) =>
		["admin", adminId, "settings", "scoring"] as const,
	thresholdSettings: (adminId: string) =>
		["admin", adminId, "settings", "thresholds"] as const,
	prepRules: (adminId: string) =>
		["admin", adminId, "settings", "rules"] as const,
	configVersionHistory: (adminId: string, params?: object) =>
		["admin", adminId, "settings", "version-history", params ?? {}] as const,
	rolesPermissions: (adminId: string) =>
		["admin", adminId, "settings", "roles-permissions"] as const,
	auditLogs: (adminId: string, params?: object) =>
		["admin", adminId, "audit-logs", params ?? {}] as const,
	notifications: (adminId: string, params?: object) =>
		["admin", adminId, "notifications", params ?? {}] as const,
};

const ADMIN_STALE_MS = 60_000;

export function useInvalidateAdmin() {
	const queryClient = useQueryClient();
	const adminId = useAdminId();
	return {
		all: () =>
			queryClient.invalidateQueries({ queryKey: adminKeys.all(adminId) }),
		overview: () =>
			queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "overview"],
			}),
		users: () => {
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "enrollments"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "learner-progress"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "mentors"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "mentor-detail"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "platform-admins"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "overview"],
			});
		},
		batches: () => {
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "batches"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "batch"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "enrollments"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "overview"],
			});
		},
		interviews: () => {
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "interviews"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "overview"],
			});
		},
		tracks: () => {
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "tracks"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "track"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "pack"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "questions"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "missions"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "overview"],
			});
		},
		reviews: () => {
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "reviews"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "passports"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "overview"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "notifications"],
			});
		},
		payments: () => {
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "payments"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "overview"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "batches"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "notifications"],
			});
		},
		settings: () => {
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "settings"],
			});
			void queryClient.invalidateQueries({
				queryKey: ["admin", adminId, "audit-logs"],
			});
		},
	};
}

// ============================================================================
// Core Shared Lookups
// ============================================================================

export function useAdminTracksList(params?: {
	search?: string;
	category?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.tracks(adminId, params),
		queryFn: () => adminClient.listCareerTracks(params),
		enabled: adminId !== "anonymous",
		staleTime: ADMIN_STALE_MS,
	});
}

export function useAdminBatchesList(params?: {
	page?: number;
	limit?: number;
	careerTrackId?: string;
	status?: BackendBatchStatus;
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.batches(adminId, params),
		queryFn: () => adminClient.listBatches(params),
		enabled: adminId !== "anonymous",
		staleTime: ADMIN_STALE_MS,
	});
}

export function useAdminOverviewSummary() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.overviewSummary(adminId),
		queryFn: () => adminClient.getOverviewSummary(),
		enabled: adminId !== "anonymous",
		staleTime: ADMIN_STALE_MS,
	});
}

export function useAdminActiveLearnersByTrack() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.activeLearnersByTrack(adminId),
		queryFn: () => adminClient.getActiveLearnersByTrack(),
		enabled: adminId !== "anonymous",
		staleTime: ADMIN_STALE_MS,
	});
}

export function useAdminEnrollmentTrends(params: {
	days: number;
	granularity?: "day" | "week";
	careerTrackId?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.enrollmentTrends(adminId, params),
		queryFn: () => adminClient.getEnrollmentTrends(params),
		enabled: adminId !== "anonymous",
		staleTime: ADMIN_STALE_MS,
	});
}

export function useAdminTodaysInterviews(params?: {
	date?: string;
	careerTrackId?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.todaysInterviews(adminId, params),
		queryFn: () => adminClient.getTodaysInterviews(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminPendingReviewsOverview() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.pendingReviewsOverview(adminId),
		queryFn: () => adminClient.getPendingReviewsOverview({ limit: 10 }),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminAttentionItems() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.attentionItems(adminId),
		queryFn: () => adminClient.getAttentionItems(),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminNotifications(params?: {
	page?: number;
	limit?: number;
	isRead?: boolean;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.notifications(adminId, params),
		queryFn: () => adminClient.listAdminNotifications(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

// ============================================================================
// Screen 2: Users
// ============================================================================

export function useAdminEnrollments(params?: {
	page?: number;
	limit?: number;
	careerTrackId?: string;
	batchId?: string;
	passState?: LearnerPassStateFilter;
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.enrollments(adminId, params),
		queryFn: () => adminClient.listEnrollments(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminLearnerProgress(userId: string | null) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.learnerProgress(adminId, userId),
		queryFn: () => adminClient.getLearnerProgress(userId as string),
		enabled: adminId !== "anonymous" && Boolean(userId),
		staleTime: 30_000,
	});
}

export function useAdminMentors(params?: {
	page?: number;
	limit?: number;
	screeningStatus?: BackendMentorScreeningStatus;
	calibrationStatus?: BackendMentorCalibrationStatus;
	careerTrackId?: string;
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.mentors(adminId, params),
		queryFn: () => adminClient.listMentors(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminMentorDetail(userId: string | null) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.mentorDetail(adminId, userId),
		queryFn: () => adminClient.getMentorDetail(userId as string),
		enabled: adminId !== "anonymous" && Boolean(userId),
		staleTime: 30_000,
	});
}

export function useAdminPlatformAdmins(params?: {
	page?: number;
	limit?: number;
	status?: BackendUserStatus;
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.platformAdmins(adminId, params),
		queryFn: () => adminClient.listPlatformAdmins(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

// ============================================================================
// Screen 3: Batches Detail
// ============================================================================

export function useAdminBatchMembers(
	batchId: string,
	params?: { page?: number; limit?: number; search?: string },
) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.batchMembers(adminId, batchId, params),
		queryFn: () => adminClient.getBatchMembers(batchId, params),
		enabled: adminId !== "anonymous" && Boolean(batchId),
		staleTime: 30_000,
	});
}

export function useAdminBatchProgress(batchId: string) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.batchProgress(adminId, batchId),
		queryFn: () => adminClient.getBatchProgressAnalytics(batchId),
		enabled: adminId !== "anonymous" && Boolean(batchId),
		staleTime: 30_000,
	});
}

export function useAdminBatchHeatmap(batchId: string) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.batchHeatmap(adminId, batchId),
		queryFn: () => adminClient.getBatchSkillGapHeatmap(batchId),
		enabled: adminId !== "anonymous" && Boolean(batchId),
		staleTime: 60_000,
	});
}

export function useAdminBatchCareerQuest(batchId: string) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.batchCareerQuest(adminId, batchId),
		queryFn: () => adminClient.getBatchCareerQuestProgress(batchId),
		enabled: adminId !== "anonymous" && Boolean(batchId),
		staleTime: 60_000,
	});
}

export function useAdminBatchReadiness(batchId: string) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.batchReadiness(adminId, batchId),
		queryFn: () => adminClient.getBatchReadinessDistribution(batchId),
		enabled: adminId !== "anonymous" && Boolean(batchId),
		staleTime: 60_000,
	});
}

export function useAdminBatchSupport(
	batchId: string,
	params?: { page?: number; limit?: number },
) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.batchSupport(adminId, batchId, params),
		queryFn: () => adminClient.getBatchSupportLearners(batchId, params),
		enabled: adminId !== "anonymous" && Boolean(batchId),
		staleTime: 30_000,
	});
}

// ============================================================================
// Screen 4: Interviews
// ============================================================================

export function useAdminPeerRooms(params?: {
	page?: number;
	limit?: number;
	careerTrackId?: string;
	batchId?: string;
	status?: string;
	from?: string;
	to?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.peerRooms(adminId, params),
		queryFn: () => adminClient.listPeerRooms(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminPeerRoomParticipants(roomId: string | null) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.peerRoomParticipants(adminId, roomId),
		queryFn: () => adminClient.getPeerRoomParticipants(roomId as string),
		enabled: adminId !== "anonymous" && Boolean(roomId),
		staleTime: 15_000,
	});
}

export function useAdminPeerRoomTurns(roomId: string | null) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.peerRoomTurns(adminId, roomId),
		queryFn: () => adminClient.getPeerRoomTurns(roomId as string),
		enabled: adminId !== "anonymous" && Boolean(roomId),
		staleTime: 15_000,
	});
}

export function useAdminProInterviews(params?: {
	page?: number;
	limit?: number;
	careerTrackId?: string;
	batchId?: string;
	status?: string;
	from?: string;
	to?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.proInterviews(adminId, params),
		queryFn: () => adminClient.listProfessionalInterviews(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminProInterviewDetail(interviewId: string | null) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.proInterviewDetail(adminId, interviewId),
		queryFn: () =>
			adminClient.getProfessionalInterviewDetail(interviewId as string),
		enabled: adminId !== "anonymous" && Boolean(interviewId),
		staleTime: 20_000,
	});
}

export function useAdminPeerAnalytics(
	params?: { days?: number; careerTrackId?: string; batchId?: string },
	enabled = true,
) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.peerAnalytics(adminId, params),
		queryFn: () => adminClient.getPeerParticipationAnalytics(params),
		enabled: enabled && adminId !== "anonymous",
		staleTime: 60_000,
	});
}

export function useAdminMentorCapacity(
	params?: { careerTrackId?: string },
	enabled = true,
) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.mentorCapacity(adminId, params),
		queryFn: () => adminClient.getMentorCapacityAnalytics(params),
		enabled: enabled && adminId !== "anonymous",
		staleTime: 60_000,
	});
}

// ============================================================================
// Screen 5: Tracks & Content
// ============================================================================

export function useAdminTrackDetail(trackId: string) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.trackDetail(adminId, trackId),
		queryFn: () => adminClient.getCareerTrackDetail(trackId),
		enabled: adminId !== "anonymous" && Boolean(trackId),
		staleTime: 30_000,
	});
}

export function useAdminTrackChapters(trackId: string) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.trackChapters(adminId, trackId),
		queryFn: () => adminClient.listTrackChapters(trackId),
		enabled: adminId !== "anonymous" && Boolean(trackId),
		staleTime: 30_000,
	});
}

export function useAdminTrackPacks(trackId: string) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.trackPacks(adminId, trackId),
		queryFn: () => adminClient.listTrackPacks(trackId, { limit: 50 }),
		enabled: adminId !== "anonymous" && Boolean(trackId),
		staleTime: 30_000,
	});
}

export function useAdminPackDetail(packId: string | null) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.packDetail(adminId, packId),
		queryFn: () => adminClient.getPackDetail(packId as string),
		enabled: adminId !== "anonymous" && Boolean(packId),
		staleTime: 30_000,
	});
}

export function useAdminQuestionBank(params?: {
	page?: number;
	limit?: number;
	careerTrackId?: string;
	packId?: string;
	skillNodeId?: string;
	difficulty?: "beginner" | "intermediate" | "advanced";
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.questions(adminId, params),
		queryFn: () => adminClient.listQuestionBank(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminMissions(params?: {
	page?: number;
	limit?: number;
	careerTrackId?: string;
	missionType?: string;
	reviewStatus?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.missions(adminId, params),
		queryFn: () => adminClient.listAdminMissions(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

// ============================================================================
// Screen 6: Reviews & Passports
// ============================================================================

export function useAdminCentralReviews(params?: {
	page?: number;
	limit?: number;
	requestType?: BackendReviewRequestType;
	status?: BackendReviewRequestStatus;
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.centralReviews(adminId, params),
		queryFn: () => adminClient.listCentralReviews(params),
		enabled: adminId !== "anonymous",
		staleTime: 20_000,
	});
}

export function useAdminReviewEvidence(reviewRequestId: string | null) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.reviewEvidence(adminId, reviewRequestId),
		queryFn: () => adminClient.getReviewEvidence(reviewRequestId as string),
		enabled: adminId !== "anonymous" && Boolean(reviewRequestId),
		staleTime: 15_000,
	});
}

export function useAdminTechnicalIssues(
	params?: { page?: number; limit?: number; status?: string },
	enabled = true,
) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.technicalIssues(adminId, params),
		queryFn: () => adminClient.listTechnicalIssues(params),
		enabled: enabled && adminId !== "anonymous",
		staleTime: 20_000,
	});
}

export function useAdminPassports(
	params?: {
		page?: number;
		limit?: number;
		status?: "active" | "expired" | "revoked";
		search?: string;
	},
	enabled = true,
) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.passports(adminId, params),
		queryFn: () => adminClient.listPassports(params),
		enabled: enabled && adminId !== "anonymous",
		staleTime: 30_000,
	});
}

// ============================================================================
// Screen 7: Payments & Passes
// ============================================================================

export function useAdminFinancialSummary() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.financialSummary(adminId),
		queryFn: () => adminClient.getFinancialSummary(),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminRevenueAnalytics(params: {
	days: number;
	granularity?: "day" | "month";
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.revenueAnalytics(adminId, params),
		queryFn: () => adminClient.getRevenueAnalytics(params),
		enabled: adminId !== "anonymous",
		staleTime: 60_000,
	});
}

export function useAdminPayments(params?: {
	page?: number;
	limit?: number;
	status?: "pending" | "completed" | "failed" | "refunded";
	paymentType?:
		| "pass_purchase"
		| "pass_refund"
		| "mentor_payout"
		| "recruiter_fee";
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.payments(adminId, params),
		queryFn: () => adminClient.listPayments(params),
		enabled: adminId !== "anonymous",
		staleTime: 20_000,
	});
}

export function useAdminSubscriptions(params?: {
	page?: number;
	limit?: number;
	careerTrackId?: string;
	batchId?: string;
	passState?: "all" | "active" | "expiring_soon" | "expired";
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.subscriptions(adminId, params),
		queryFn: () => adminClient.listSubscriptions(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminRefunds(params?: {
	page?: number;
	limit?: number;
	refundStatus?: "pending" | "approved" | "rejected";
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.refunds(adminId, params),
		queryFn: () => adminClient.listRefunds(params),
		enabled: adminId !== "anonymous",
		staleTime: 20_000,
	});
}

export function useAdminSubscriptionPricing() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.pricing(adminId),
		queryFn: () => adminClient.getSubscriptionPricing(),
		enabled: adminId !== "anonymous",
		staleTime: 60_000,
	});
}

export function useAdminMentorPayoutSummary() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.mentorPayoutSummary(adminId),
		queryFn: () => adminClient.getMentorPayoutSummary(),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminMentorPayouts(params?: {
	page?: number;
	limit?: number;
	status?: "pending" | "completed" | "failed" | "refunded";
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.mentorPayouts(adminId, params),
		queryFn: () => adminClient.listMentorPayouts(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

// ============================================================================
// Screen 8: Settings & Audit Logs
// ============================================================================

export function useAdminScoringSettings() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.scoringSettings(adminId),
		queryFn: () => adminClient.getScoringSettings(),
		enabled: adminId !== "anonymous",
		staleTime: 60_000,
	});
}

export function useAdminThresholdSettings() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.thresholdSettings(adminId),
		queryFn: () => adminClient.getThresholdSettings(),
		enabled: adminId !== "anonymous",
		staleTime: 60_000,
	});
}

export function useAdminPrepRules() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.prepRules(adminId),
		queryFn: () => adminClient.getPrepRules(),
		enabled: adminId !== "anonymous",
		staleTime: 60_000,
	});
}

export function useAdminConfigVersionHistory(params?: {
	page?: number;
	limit?: number;
	configType?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.configVersionHistory(adminId, params),
		queryFn: () => adminClient.listConfigVersionHistory(params),
		enabled: adminId !== "anonymous",
		staleTime: 30_000,
	});
}

export function useAdminRolesPermissions() {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.rolesPermissions(adminId),
		queryFn: () => adminClient.getRolesAndPermissions(),
		enabled: adminId !== "anonymous",
		staleTime: 60_000,
	});
}

export function useAdminAuditLogs(params?: {
	page?: number;
	limit?: number;
	category?: string;
	search?: string;
}) {
	const adminId = useAdminId();
	return useQuery({
		queryKey: adminKeys.auditLogs(adminId, params),
		queryFn: () => adminClient.listAuditLogs(params),
		enabled: adminId !== "anonymous",
		staleTime: 20_000,
	});
}

import type { PaginatedResult } from "@/api/contracts/api";
import {
	type BackendMockInterview,
	type BackendScorecard,
	type BookProfessionalInterviewInput,
	buildBookProfessionalInterviewPayload,
	buildCreatePrivateMatchPayload,
	buildEnterPeerRoomPayload,
	buildJoinPeerRoomPayload,
	buildPeerScorecardDraftPayload,
	buildReportInterviewIssuePayload,
	buildSaveObserverNotesPayload,
	buildSubmitPeerScorecardPayload,
	buildSubmitScorecardDisputePayload,
	buildUpdateLobbyReadinessPayload,
	type CompleteTurnResponse,
	type CreatePrivateMatchInput,
	type EnterPeerRoomResponse,
	type IssueReportSubmissionResult,
	type JoinProfessionalInterviewResponse,
	type LiveKitJoinInfo,
	type NextTurnQuestionResponse,
	type PeerRoomListResponse,
	type PeerScorecardDraftPayload,
	type PrivateAiInterviewGuideView,
	type PrivateMatchResult,
	type PrivatePracticeRequest,
	type ProfessionalHistoryItem,
	type ProfessionalOverviewResponse,
	type ReportInterviewIssueInput,
	type RoomLobbyStateView,
	type ScorecardWithDisputeView,
	type SerializedLiveSessionView,
	type SubmitPeerScorecardInput,
	type SubmitScorecardDisputeResponse,
} from "@/api/contracts/learner/interview";
import { httpRequest, httpRequestPaginated } from "@/api/http-client";

export interface InterviewRequestOptions {
	baseUrl?: string;
}

function peerPath(enrollmentId: string, suffix: string): string {
	return `/api/v1/interviews/peer/enrollments/${encodeURIComponent(enrollmentId)}/${suffix}`;
}

function sessionPath(roomId: string, suffix: string): string {
	return `/api/v1/interviews/sessions/${encodeURIComponent(roomId)}/${suffix}`;
}

function proPath(enrollmentId: string, suffix: string): string {
	return `/api/v1/interviews/professional/enrollments/${encodeURIComponent(enrollmentId)}/${suffix}`;
}

export const interviewClient = {
	/* ---------------------- Peer Rooms & Lobby ------------------------------- */
	listPeerRooms: (
		enrollmentId: string,
		options?: InterviewRequestOptions,
	): Promise<PeerRoomListResponse> =>
		httpRequest<PeerRoomListResponse>(peerPath(enrollmentId, "rooms"), {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	joinPeerRoom: (
		enrollmentId: string,
		roomId: string,
		options?: InterviewRequestOptions,
	): Promise<RoomLobbyStateView> =>
		httpRequest<RoomLobbyStateView>(
			peerPath(enrollmentId, `rooms/${encodeURIComponent(roomId)}/join`),
			{
				method: "POST",
				body: buildJoinPeerRoomPayload(true),
				baseUrl: options?.baseUrl,
			},
		),

	leavePeerRoom: (
		enrollmentId: string,
		roomId: string,
		options?: InterviewRequestOptions,
	): Promise<{ removed: boolean }> =>
		httpRequest<{ removed: boolean }>(
			peerPath(enrollmentId, `rooms/${encodeURIComponent(roomId)}/leave`),
			{
				method: "DELETE",
				baseUrl: options?.baseUrl,
			},
		),

	getPeerLobby: (
		enrollmentId: string,
		roomId: string,
		options?: InterviewRequestOptions,
	): Promise<RoomLobbyStateView> =>
		httpRequest<RoomLobbyStateView>(
			peerPath(enrollmentId, `rooms/${encodeURIComponent(roomId)}/lobby`),
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	updatePeerReadiness: (
		enrollmentId: string,
		roomId: string,
		status: "ready" | "waiting",
		options?: InterviewRequestOptions,
	): Promise<RoomLobbyStateView> =>
		httpRequest<RoomLobbyStateView>(
			peerPath(enrollmentId, `rooms/${encodeURIComponent(roomId)}/readiness`),
			{
				method: "PATCH",
				body: buildUpdateLobbyReadinessPayload(status),
				baseUrl: options?.baseUrl,
			},
		),

	enterPeerRoom: (
		enrollmentId: string,
		roomId: string,
		consentedToUnscored?: boolean,
		options?: InterviewRequestOptions,
	): Promise<EnterPeerRoomResponse> =>
		httpRequest<EnterPeerRoomResponse>(
			peerPath(enrollmentId, `rooms/${encodeURIComponent(roomId)}/enter`),
			{
				method: "POST",
				body: buildEnterPeerRoomPayload(consentedToUnscored),
				baseUrl: options?.baseUrl,
			},
		),

	/* ---------------------- Private 1-on-1 Matchmaking ----------------------- */
	requestPrivateMatch: (
		enrollmentId: string,
		input: CreatePrivateMatchInput,
		options?: InterviewRequestOptions,
	): Promise<PrivateMatchResult> =>
		httpRequest<PrivateMatchResult>(peerPath(enrollmentId, "private-matches"), {
			method: "POST",
			body: buildCreatePrivateMatchPayload(input),
			baseUrl: options?.baseUrl,
		}),

	cancelPrivateMatch: (
		enrollmentId: string,
		requestId: string,
		options?: InterviewRequestOptions,
	): Promise<PrivatePracticeRequest> =>
		httpRequest<PrivatePracticeRequest>(
			peerPath(
				enrollmentId,
				`private-matches/${encodeURIComponent(requestId)}`,
			),
			{
				method: "DELETE",
				baseUrl: options?.baseUrl,
			},
		),

	listPeerHistory: (
		enrollmentId: string,
		pagination: { page?: number; limit?: number } = {},
		options?: InterviewRequestOptions,
	): Promise<PaginatedResult<ScorecardWithDisputeView>> =>
		httpRequestPaginated<ScorecardWithDisputeView>(
			peerPath(enrollmentId, "history"),
			{
				method: "GET",
				query: {
					page: pagination.page,
					limit: pagination.limit,
				},
				baseUrl: options?.baseUrl,
			},
		),

	/* ---------------------- Live Session Control ----------------------------- */
	getSessionState: (
		roomId: string,
		options?: InterviewRequestOptions,
	): Promise<SerializedLiveSessionView> =>
		httpRequest<SerializedLiveSessionView>(sessionPath(roomId, "state"), {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	issueSessionToken: (
		roomId: string,
		options?: InterviewRequestOptions,
	): Promise<LiveKitJoinInfo> =>
		httpRequest<LiveKitJoinInfo>(sessionPath(roomId, "token"), {
			method: "POST",
			baseUrl: options?.baseUrl,
		}),

	getTurnGuide: (
		roomId: string,
		turnId: string,
		options?: InterviewRequestOptions,
	): Promise<PrivateAiInterviewGuideView | null> =>
		httpRequest<PrivateAiInterviewGuideView | null>(
			sessionPath(roomId, `turns/${encodeURIComponent(turnId)}/guide`),
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	nextTurnQuestion: (
		roomId: string,
		turnId: string,
		options?: InterviewRequestOptions,
	): Promise<NextTurnQuestionResponse> =>
		httpRequest<NextTurnQuestionResponse>(
			sessionPath(roomId, `turns/${encodeURIComponent(turnId)}/next-question`),
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		),

	completeTurn: (
		roomId: string,
		turnId: string,
		options?: InterviewRequestOptions,
	): Promise<CompleteTurnResponse> =>
		httpRequest<CompleteTurnResponse>(
			sessionPath(roomId, `turns/${encodeURIComponent(turnId)}/complete`),
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		),

	leaveLiveSession: (
		roomId: string,
		deliberate = true,
		options?: InterviewRequestOptions,
	): Promise<unknown> =>
		httpRequest<unknown>(sessionPath(roomId, "leave"), {
			method: "POST",
			body: { deliberate },
			baseUrl: options?.baseUrl,
		}),

	saveObserverNotes: (
		roomId: string,
		notes: string,
		options?: InterviewRequestOptions,
	): Promise<{ saved: true }> =>
		httpRequest<{ saved: true }>(sessionPath(roomId, "observer-notes"), {
			method: "PUT",
			body: buildSaveObserverNotesPayload(notes),
			baseUrl: options?.baseUrl,
		}),

	savePeerScorecardDraft: (
		roomId: string,
		turnId: string,
		payload: PeerScorecardDraftPayload,
		options?: InterviewRequestOptions,
	): Promise<{
		id: string;
		turnId: string;
		payload: PeerScorecardDraftPayload;
	}> =>
		httpRequest(
			sessionPath(
				roomId,
				`turns/${encodeURIComponent(turnId)}/scorecard-draft`,
			),
			{
				method: "PUT",
				body: buildPeerScorecardDraftPayload(payload),
				baseUrl: options?.baseUrl,
			},
		),

	submitPeerScorecard: (
		roomId: string,
		turnId: string,
		input: SubmitPeerScorecardInput,
		options?: InterviewRequestOptions,
	): Promise<BackendScorecard> => {
		const headers: Record<string, string> = {};
		if (input.idempotencyKey?.trim()) {
			headers["Idempotency-Key"] = input.idempotencyKey.trim();
		}
		return httpRequest<BackendScorecard>(
			sessionPath(roomId, `turns/${encodeURIComponent(turnId)}/scorecard`),
			{
				method: "POST",
				headers,
				body: buildSubmitPeerScorecardPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
	},

	reportIssue: (
		roomId: string,
		input: ReportInterviewIssueInput,
		options?: InterviewRequestOptions,
	): Promise<IssueReportSubmissionResult> =>
		httpRequest<IssueReportSubmissionResult>(
			sessionPath(roomId, "report-issue"),
			{
				method: "POST",
				body: buildReportInterviewIssuePayload(input),
				baseUrl: options?.baseUrl,
			},
		),

	/* ---------------------- Professional Mock Interviews --------------------- */
	getProfessionalOverview: (
		enrollmentId: string,
		options?: InterviewRequestOptions,
	): Promise<ProfessionalOverviewResponse> =>
		httpRequest<ProfessionalOverviewResponse>(
			proPath(enrollmentId, "overview"),
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		),

	bookProfessionalInterview: (
		enrollmentId: string,
		input: BookProfessionalInterviewInput,
		options?: InterviewRequestOptions,
	): Promise<BackendMockInterview> =>
		httpRequest<BackendMockInterview>(proPath(enrollmentId, "bookings"), {
			method: "POST",
			body: buildBookProfessionalInterviewPayload(input),
			baseUrl: options?.baseUrl,
		}),

	cancelProfessionalBooking: (
		enrollmentId: string,
		interviewId: string,
		options?: InterviewRequestOptions,
	): Promise<BackendMockInterview> =>
		httpRequest<BackendMockInterview>(
			proPath(enrollmentId, `bookings/${encodeURIComponent(interviewId)}`),
			{
				method: "DELETE",
				baseUrl: options?.baseUrl,
			},
		),

	joinProfessionalInterview: (
		enrollmentId: string,
		interviewId: string,
		options?: InterviewRequestOptions,
	): Promise<JoinProfessionalInterviewResponse> =>
		httpRequest<JoinProfessionalInterviewResponse>(
			proPath(enrollmentId, `bookings/${encodeURIComponent(interviewId)}/join`),
			{
				method: "POST",
				baseUrl: options?.baseUrl,
			},
		),

	listProfessionalHistory: (
		enrollmentId: string,
		options?: InterviewRequestOptions,
	): Promise<ProfessionalHistoryItem[]> =>
		httpRequest<ProfessionalHistoryItem[]>(proPath(enrollmentId, "history"), {
			method: "GET",
			baseUrl: options?.baseUrl,
		}),

	/* ---------------------- Scorecard Disputes ------------------------------- */
	submitScorecardDispute: (
		scorecardId: string,
		reason: string,
		options?: InterviewRequestOptions,
	): Promise<SubmitScorecardDisputeResponse> =>
		httpRequest<SubmitScorecardDisputeResponse>(
			`/api/v1/interviews/scorecards/${encodeURIComponent(scorecardId)}/disputes`,
			{
				method: "POST",
				body: buildSubmitScorecardDisputePayload(reason),
				baseUrl: options?.baseUrl,
			},
		),
};

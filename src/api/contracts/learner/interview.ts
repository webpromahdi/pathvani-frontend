export type ScoringLevel =
	| "developing"
	| "approaching"
	| "proficient"
	| "strong";

export type PeerRoomMode = "peer_shared" | "peer_private";

export type PeerRoomDifficulty = "beginner" | "intermediate" | "advanced";

export type PeerFormat = "candidate_only" | "interviewer_only" | "role_swap";

export type PeerRoomStatus =
	| "open"
	| "lobby_open"
	| "finalized"
	| "in_progress"
	| "completed"
	| "closed_unused"
	| "insufficient_participants"
	| "ended_below_two"
	| "cancelled";

export type PeerScheduleStatus =
	| "pending"
	| "ready"
	| "unscored_fallback"
	| "insufficient_participants"
	| "closed_unused";

export type PeerLobbyStatus = "waiting" | "ready" | "absent" | "late_declined";

export type PeerLiveStatus =
	| "not_joined"
	| "connected"
	| "reconnecting"
	| "left"
	| "timed_out";

export type PeerTurnStatus =
	| "upcoming"
	| "active"
	| "paused_reconnect"
	| "completed"
	| "cancelled_departure";

export type LiveViewerRole = "interviewer" | "candidate" | "observer";

export type LiveKitRole = "interviewer" | "candidate" | "observer" | "mentor";

export type InterviewIssueCategory = "technical" | "conduct" | "question";

export type MockInterviewStatus =
	| "slot_open"
	| "requested"
	| "scheduled"
	| "in_progress"
	| "completed"
	| "cancelled"
	| "no_show_candidate"
	| "no_show_interviewer"
	| "tech_failure_redo";

export type ScorecardDisputeStatus = "none" | "open" | "resolved" | "dismissed";

/* -------------------------------------------------------------------------- */
/* Peer Scheduled Rooms & Lobby DTOs                                          */
/* -------------------------------------------------------------------------- */

export interface PeerMakeupOffer {
	id: string;
	roomId: string;
	userId: string;
	enrollmentId: string;
	missingRole: "interviewer" | "candidate";
	reason: string;
	status: "available" | "redeemed" | "expired";
	redeemedRoomId: string | null;
	expiresAt: string;
	createdAt: string;
}

export interface PeerRoomSummaryView {
	id: string;
	mode: PeerRoomMode;
	roomLabel: string;
	topicSkillNodeId: string;
	topicName: string;
	difficulty: PeerRoomDifficulty;
	capacity: number;
	memberCount: number;
	readyCount: number;
	status: PeerRoomStatus;
	scheduleStatus: PeerScheduleStatus;
	scheduledStartAt: string;
	cutoffAt: string;
	isJoinedByMe: boolean;
	myLobbyStatus: PeerLobbyStatus | null;
	isFull: boolean;
}

export interface PeerRoomListResponse {
	rooms: PeerRoomSummaryView[];
	activeSessionRoomId: string | null;
	practiceCreditBalance: number;
	makeupOffers: PeerMakeupOffer[];
}

export interface LobbyMemberView {
	userId: string;
	fullName: string;
	seatNumber: number;
	lobbyStatus: PeerLobbyStatus;
	consentedToShared: boolean;
	consentedToUnscored: boolean;
}

export interface LobbyTurnPreviewView {
	id: string;
	turnNumber: number;
	interviewerUserId: string;
	candidateUserId: string;
	status: PeerTurnStatus;
	isScored: boolean;
	isFinalTurn: boolean;
}

export interface RoomLobbyStateView {
	roomId: string;
	mode: PeerRoomMode;
	roomLabel: string;
	topicSkillNodeId: string;
	topicName: string;
	difficulty: PeerRoomDifficulty;
	capacity: number;
	status: PeerRoomStatus;
	scheduleStatus: PeerScheduleStatus;
	scheduleRevision: number;
	isScored: boolean;
	announcement: string | null;
	scheduledStartAt: string;
	cutoffAt: string;
	remainingSeconds: number;
	isFinalized: boolean;
	speakingMinutes: number;
	turnDurationSeconds: number;
	readyCount: number;
	members: LobbyMemberView[];
	schedule: LobbyTurnPreviewView[];
	myTurns: LobbyTurnPreviewView[];
	myLobbyStatus: PeerLobbyStatus | null;
	myConsentedToUnscored: boolean;
}

/* -------------------------------------------------------------------------- */
/* Private 1-on-1 Matchmaking DTOs                                            */
/* -------------------------------------------------------------------------- */

export interface PrivatePracticeRequest {
	id: string;
	enrollmentId: string;
	userId: string;
	careerTrackId: string;
	batchId: string | null;
	squadId: string | null;
	topicSkillNodeId: string;
	difficulty: PeerRoomDifficulty;
	preferredFormat: PeerFormat;
	preferredStartAt: string;
	status: "searching" | "matched" | "cancelled" | "expired";
	matchedRoomId: string | null;
	matchedSource: "squad" | "batch" | null;
	createdAt: string;
	updatedAt: string;
}

export interface MatchedPeerRoom {
	id: string;
	mode: PeerRoomMode;
	roomLabel: string;
	topicSkillNodeId: string;
	difficulty: PeerRoomDifficulty;
	privateFormat: PeerFormat | null;
	turnDurationSeconds: number;
	scheduledStartAt: string;
	status: PeerRoomStatus;
}

export interface PrivateMatchResult {
	request: PrivatePracticeRequest;
	matchedRoom: MatchedPeerRoom | null;
	matchedSource: "squad" | "batch" | null;
}

export interface CreatePrivateMatchInput {
	topicSkillNodeId: string;
	difficulty: PeerRoomDifficulty;
	format: PeerFormat;
	preferredStartAt: string;
}

/* -------------------------------------------------------------------------- */
/* Live Interview Room & LiveKit DTOs                                         */
/* -------------------------------------------------------------------------- */

export interface LiveKitJoinInfo {
	url: string;
	token: string;
	roomName: string;
	role: LiveKitRole;
	canPublishAudio: boolean;
	canPublishVideo: boolean;
}

export interface ScoringRubricItem {
	level: ScoringLevel;
	label: string;
	description: string;
}

export interface SafeCurrentQuestionView {
	id: string;
	difficulty: "Core" | "Applied" | "Scenario";
	prompt: string;
}

export interface PrivateAiInterviewGuideView {
	questionId: string;
	difficulty: "Core" | "Applied" | "Scenario";
	prompt: string;
	referenceAnswer: string;
	requiredConcepts: string[];
	commonMisconceptions: string[];
	followUpQuestions: string[];
	scoringGuide: ScoringRubricItem[];
}

export interface SerializedTurnView {
	id: string;
	turnNumber: number;
	revision: number;
	interviewerUserId: string;
	candidateUserId: string;
	status: PeerTurnStatus;
	isScored: boolean;
	isFinalTurn: boolean;
}

export interface SerializedParticipantView {
	userId: string;
	seatNumber: number;
	lobbyStatus: PeerLobbyStatus;
	liveStatus: PeerLiveStatus;
}

export interface PeerScorecardDraftPayload {
	overallLevel: ScoringLevel;
	technicalAccuracy: ScoringLevel;
	conceptualUnderstanding: ScoringLevel;
	logicalReasoning: ScoringLevel;
	communicationClarity: ScoringLevel;
	strength: string;
	improvement: string;
	note: string;
	recommendedConcepts: string[];
}

export interface SerializedScorecardDraftView {
	id: string;
	turnId: string;
	candidateUserId: string;
	payload: PeerScorecardDraftPayload;
	submittedScorecardId: string | null;
}

export interface LiveReconnectStateView {
	participantUserId: string;
	role: string | null;
	remainingSeconds: number;
	deadlineAt: string;
}

export interface SerializedLiveSessionView {
	roomId: string;
	mode: PeerRoomMode;
	roomLabel: string;
	status: PeerRoomStatus;
	scheduleRevision: number;
	scheduleStatus: PeerScheduleStatus;
	isScored: boolean;
	announcement: string | null;
	turnDurationSeconds: number;
	reconnectWindowSeconds: number;
	currentTurnIndex: number;
	activeTurnId: string | null;
	turnRemainingSeconds: number;
	activeTurnEndsAt: string | null;
	reconnectState: LiveReconnectStateView | null;
	viewerRole: LiveViewerRole;
	participants: SerializedParticipantView[];
	turns: SerializedTurnView[];
	currentQuestion: SafeCurrentQuestionView | null;
	/** Strictly populated ONLY when viewerUserId === activeTurn.interviewerUserId. */
	aiInterviewGuide: PrivateAiInterviewGuideView | null;
	/** Strictly isolated to viewerUserId only. */
	myObserverNotes: string;
	/** Strictly isolated to viewerUserId only. */
	myScorecardDrafts: SerializedScorecardDraftView[];
}

export interface EnterPeerRoomResponse {
	session: SerializedLiveSessionView;
	livekit: LiveKitJoinInfo;
}

export interface NextTurnQuestionResponse {
	turnId: string;
	currentQuestion: SafeCurrentQuestionView | null;
	aiInterviewGuide: PrivateAiInterviewGuideView | null;
}

export interface CompleteTurnResponse {
	completed: boolean;
	ended: boolean;
	nextTurnId?: string;
}

export interface SubmitPeerScorecardInput extends PeerScorecardDraftPayload {
	recommendedTopicIds?: string[];
	idempotencyKey?: string;
}

export interface ReportInterviewIssueInput {
	category: InterviewIssueCategory;
	description: string;
}

export interface IssueReportSubmissionResult {
	report: {
		id: string;
		category: InterviewIssueCategory;
		description: string;
		status: string;
		createdAt: string;
	};
	reviewRequestId: string | null;
}

/* -------------------------------------------------------------------------- */
/* Scorecards, Disputes & Professional Mock Interviews DTOs                   */
/* -------------------------------------------------------------------------- */

export interface ScorecardCriterion {
	criterionKey: string;
	criterionName: string;
	level: 1 | 2 | 3 | 4;
	normalizedScore: number;
	weight: number;
	skillNodeId?: string;
}

export interface MustHaveFlag {
	skillNodeId: string;
	skillName: string;
	level: 1;
	note?: string;
}

export interface AiQualityCheck {
	isSpecific: boolean;
	isConstructive: boolean;
	isRelevant: boolean;
	contributionScore: number;
	flaggedReason?: string;
}

export interface BackendScorecard {
	id: string;
	interviewId: string | null;
	scorecardType: "peer" | "professional" | "mentor_calibration";
	evaluatorUserId: string;
	candidateUserId: string | null;
	candidateEnrollmentId: string | null;
	careerTrackId: string;
	packId: string;
	criteriaScores: ScorecardCriterion[];
	overallNormalized: string | number;
	strength: string;
	improvementPoint: string;
	assessmentNote: string;
	mustHaveFlags: MustHaveFlag[];
	recommendedTopicIds: string[];
	privateDeliveryFeedback: string | null;
	aiQualityCheck: AiQualityCheck | null;
	supersedesId: string | null;
	correctionReason: string | null;
	submittedAt: string;
	createdAt: string;
}

export interface ScorecardWithDisputeView {
	scorecard: BackendScorecard;
	disputeStatus: ScorecardDisputeStatus;
	issueReportsCount?: number;
}

export interface BackendMockInterview {
	id: string;
	interviewType: "peer" | "professional";
	careerTrackId: string;
	batchId: string | null;
	squadId: string | null;
	candidateUserId: string | null;
	candidateEnrollmentId: string | null;
	interviewerUserId: string;
	interviewerEnrollmentId: string | null;
	candidateJoinedAt: string | null;
	interviewerJoinedAt: string | null;
	noShowUserId: string | null;
	peerFormat: PeerFormat | null;
	status: MockInterviewStatus;
	scheduledStartAt: string;
	scheduledEndAt: string;
	weekStartDate: string;
	meetingUrl: string | null;
	redoOfInterviewId: string | null;
	isScored: boolean;
	peerRoomId: string | null;
	livekitRoomName: string | null;
	focusCriteria: string[];
	createdAt: string;
	updatedAt: string;
}

export interface ProfessionalMentorSlotView {
	id: string;
	mentorUserId: string;
	careerTrackId: string;
	slotStartAt: string;
	slotEndAt: string;
	weekStartDate: string;
	status: "open" | "booked" | "cancelled";
}

export interface AvailableMentorView {
	userId: string;
	fullName: string;
	title: string | null;
	company: string | null;
	avatarUrl: string | null;
	headline: string | null;
	bio: string | null;
	focusCriteria: string[];
	isCalibrated: boolean;
	weeklyCapacity: number;
	openSlots: ProfessionalMentorSlotView[];
}

export interface ProfessionalOverviewResponse {
	eligibility: {
		unlocked: boolean;
		preMentorScoreUnrounded: number;
		unlockThreshold: number;
		checkpointsPassed: number;
		checkpointsRequired: number;
		passActive: boolean;
		permissionLost: boolean;
		missingRequirements: string[];
	};
	weeklyAllowance: {
		currentWeekStart: string;
		currentWeekEnd: string;
		nextMondayDate: string;
		activeBookingThisWeek: BackendMockInterview | null;
		completedBookingThisWeek: BackendMockInterview | null;
		canBookThisWeek: boolean;
		completedInPassCount: number;
		maxProInterviewsTotal: number;
		maxProInterviewsPerWeek: number;
		interviewDurationMinutes: number;
	};
	availableMentors: AvailableMentorView[];
}

export interface BookProfessionalInterviewInput {
	slotId: string;
	focusCriteria?: string[];
}

export interface JoinProfessionalInterviewResponse {
	interview: BackendMockInterview;
	livekit: LiveKitJoinInfo;
}

export interface ProfessionalHistoryItem {
	interview: BackendMockInterview;
	scorecard: BackendScorecard | null;
	disputeStatus: string;
}

export interface SubmitScorecardDisputeResponse {
	id: string;
	requestType: string;
	targetType: string;
	targetId: string;
	status: string;
	reason: string;
	createdAt: string;
}

/* -------------------------------------------------------------------------- */
/* Socket.IO /interviews Event Payloads                                       */
/* -------------------------------------------------------------------------- */

export interface SocketLobbyFinalizedPayload {
	roomId: string;
	status: PeerRoomStatus;
	scheduleStatus: PeerScheduleStatus;
	scheduleRevision: number;
	isScored: boolean;
	announcement: string | null;
}

export interface SocketTurnChangedPayload {
	turnNumber: number;
	interviewerUserId: string | null;
	candidateUserId: string | null;
	currentQuestion: SafeCurrentQuestionView | null;
	clearPrivateGuide: boolean;
	activeTurnEndsAt?: string | null;
}

export interface SocketQuestionChangedPayload {
	turnId: string;
	currentQuestion: SafeCurrentQuestionView | null;
}

export interface SocketPresenceChangedPayload {
	userId: string;
	liveStatus: PeerLiveStatus;
}

export interface SocketReconnectPausedPayload {
	participantId: string;
	role: "interviewer" | "candidate" | string;
	reconnectDeadlineAt: string;
	remainingSeconds: number;
}

export interface SocketReconnectResumedPayload {
	participantId: string;
	turnEndsAt: string;
}

export interface SocketScheduleRebuiltPayload {
	roomId: string;
	scheduleRevision: number;
	turns: Array<{
		id: string;
		turnNumber: number;
		interviewerUserId: string;
		candidateUserId: string;
		status: PeerTurnStatus;
		isScored: boolean;
		isFinalTurn: boolean;
	}>;
	makeupOffers: Array<{
		userId: string;
		missingRole: "interviewer" | "candidate";
		reason: string;
	}>;
	announcement: string | null;
}

export interface SocketScorecardDraftOpenedPayload {
	roomId: string;
	turnId: string;
	candidateUserId: string;
}

export interface SocketSessionEndedPayload {
	roomId: string;
	endedReason: "completed" | "ended_below_two" | string;
	completedTurnsCount: number;
}

export interface SocketInterviewErrorPayload {
	code: string;
	message: string;
}

/* -------------------------------------------------------------------------- */
/* Strict Payload Builders (Zod `.strict()` aligned)                          */
/* -------------------------------------------------------------------------- */

export function buildJoinPeerRoomPayload(consentedToShared: true) {
	return { consentedToShared };
}

export function buildUpdateLobbyReadinessPayload(status: "ready" | "waiting") {
	return { status };
}

export function buildEnterPeerRoomPayload(consentedToUnscored?: boolean) {
	return consentedToUnscored !== undefined ? { consentedToUnscored } : {};
}

export function buildCreatePrivateMatchPayload(input: CreatePrivateMatchInput) {
	return {
		topicSkillNodeId: input.topicSkillNodeId.trim(),
		difficulty: input.difficulty,
		format: input.format,
		preferredStartAt: input.preferredStartAt,
	};
}

export function buildSaveObserverNotesPayload(notes: string) {
	return { notes: notes.slice(0, 4000) };
}

export function buildPeerScorecardDraftPayload(
	payload: PeerScorecardDraftPayload,
): PeerScorecardDraftPayload {
	return {
		overallLevel: payload.overallLevel,
		technicalAccuracy: payload.technicalAccuracy,
		conceptualUnderstanding: payload.conceptualUnderstanding,
		logicalReasoning: payload.logicalReasoning,
		communicationClarity: payload.communicationClarity,
		strength: payload.strength.slice(0, 1000),
		improvement: payload.improvement.slice(0, 1000),
		note: payload.note.slice(0, 2000),
		recommendedConcepts: payload.recommendedConcepts
			.map((c) => c.trim())
			.filter(Boolean)
			.slice(0, 12),
	};
}

export function buildSubmitPeerScorecardPayload(
	input: SubmitPeerScorecardInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {
		overallLevel: input.overallLevel,
		technicalAccuracy: input.technicalAccuracy,
		conceptualUnderstanding: input.conceptualUnderstanding,
		logicalReasoning: input.logicalReasoning,
		communicationClarity: input.communicationClarity,
		strength: input.strength.trim(),
		improvement: input.improvement.trim(),
		note: input.note.trim(),
		recommendedConcepts: input.recommendedConcepts
			.map((c) => c.trim())
			.filter(Boolean)
			.slice(0, 12),
		recommendedTopicIds: (input.recommendedTopicIds ?? []).slice(0, 10),
	};
	if (input.idempotencyKey?.trim()) {
		body.idempotencyKey = input.idempotencyKey.trim();
	}
	return body;
}

export function buildReportInterviewIssuePayload(
	input: ReportInterviewIssueInput,
) {
	return {
		category: input.category,
		description: input.description.trim(),
	};
}

export function buildBookProfessionalInterviewPayload(
	input: BookProfessionalInterviewInput,
): Record<string, unknown> {
	const body: Record<string, unknown> = {
		slotId: input.slotId.trim(),
	};
	if (input.focusCriteria && input.focusCriteria.length > 0) {
		body.focusCriteria = input.focusCriteria
			.map((c) => c.trim())
			.filter(Boolean)
			.slice(0, 6);
	}
	return body;
}

export function buildSubmitScorecardDisputePayload(reason: string) {
	return { reason: reason.trim() };
}

/* -------------------------------------------------------------------------- */
/* Pure Display & Normalization Helpers                                       */
/* -------------------------------------------------------------------------- */

export function numericLevelToScoringLevel(level: number): ScoringLevel {
	if (level >= 4) return "strong";
	if (level === 3) return "proficient";
	if (level === 2) return "approaching";
	return "developing";
}

export function normalizedScoreToScoringLevel(score: number): ScoringLevel {
	if (score >= 85) return "strong";
	if (score >= 60) return "proficient";
	if (score >= 25) return "approaching";
	return "developing";
}

export function normalizeDisputeStatus(
	raw: string | null | undefined,
): ScorecardDisputeStatus {
	if (raw === "open" || raw === "in_review") return "open";
	if (raw === "resolved") return "resolved";
	if (raw === "dismissed" || raw === "rejected") return "dismissed";
	return "none";
}

export function getFirstName(fullName: string | null | undefined): string {
	const trimmed = fullName?.trim();
	if (!trimmed) return "Learner";
	return trimmed.split(/\s+/)[0] ?? trimmed;
}

export function getInitialsFromName(
	fullName: string | null | undefined,
): string {
	const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "PL";
	return parts
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase() ?? "")
		.join("");
}

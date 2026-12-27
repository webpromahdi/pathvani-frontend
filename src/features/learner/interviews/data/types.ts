export type InterviewSessionMode =
	| "peer_shared"
	| "peer_private"
	| "professional_mentor";

export type ParticipantRole = "interviewer" | "candidate" | "observer";

export type ParticipantLobbyStatus =
	| "ready"
	| "waiting"
	| "absent"
	| "late_declined";

export type ParticipantLiveStatus =
	| "connected"
	| "reconnecting"
	| "left"
	| "timed_out";

export interface InterviewParticipant {
	id: string;
	firstName: string;
	fullName: string;
	initials: string;
	avatarUrl: string;
	trackTitle: string;
	isCurrentUser?: boolean;
}

export interface RoomSeatMember {
	participantId: string;
	status: ParticipantLobbyStatus;
	consentedToShared: boolean;
}

export interface ScheduledPeerRoom {
	id: string;
	roomLabel: string;
	topic: string;
	topicId: string;
	timeLabel: string;
	dhakaTimeShort: string;
	dhakaDate: string;
	batchLabel: string;
	capacity: number;
	turnDurationSeconds: number;
	defaultCountdownSeconds: number;
	members: RoomSeatMember[];
}

export type TurnStatus =
	| "upcoming"
	| "active"
	| "paused_reconnect"
	| "completed"
	| "cancelled_departure";

export interface ScheduledTurn {
	/** Stable ID across schedule revisions so retries/refreshes never duplicate credit. */
	id: string;
	turnNumber: number;
	interviewerId: string;
	candidateId: string;
	questionId: string;
	status: TurnStatus;
	isScored: boolean;
	isFinalTurn?: boolean;
}

export interface MakeupOffer {
	participantId: string;
	missingRole: "interviewer" | "candidate";
	reason: string;
}

export type ScheduleResolutionStatus =
	| "ready"
	| "unscored_fallback"
	| "insufficient_participants"
	| "closed_unused";

export interface TurnSchedulePlan {
	revision: number;
	status: ScheduleResolutionStatus;
	attendeeIds: string[];
	turns: ScheduledTurn[];
	speakingMinutes: number;
	isScored: boolean;
	announcement: string | null;
	makeupOffers: MakeupOffer[];
}

export type ScoringLevel =
	| "developing"
	| "approaching"
	| "proficient"
	| "strong";

export interface ScoringRubricItem {
	level: ScoringLevel;
	label: string;
	description: string;
}

export interface InterviewQuestion {
	id: string;
	topicId: string;
	difficulty: "Core" | "Applied" | "Scenario";
	prompt: string;
	referenceAnswer: string;
	requiredConcepts: string[];
	commonMisconceptions: string[];
	followUpQuestions: string[];
	scoringGuide: ScoringRubricItem[];
}

export interface PeerScorecard {
	id: string;
	sessionId: string;
	turnId: string;
	interviewerId: string;
	candidateId: string;
	topic: string;
	submittedAtDhaka: string;
	overallLevel: ScoringLevel;
	criteria: {
		technicalAccuracy: ScoringLevel;
		conceptualUnderstanding: ScoringLevel;
		logicalReasoning: ScoringLevel;
		communicationClarity: ScoringLevel;
	};
	strength: string;
	improvement: string;
	note: string;
	recommendedConcepts: string[];
	disputeStatus?: "none" | "submitted";
	disputeReason?: string;
}

export interface PeerScorecardDraft {
	turnId: string;
	candidateId: string;
	topic: string;
	overallLevel: ScoringLevel;
	technicalAccuracy: ScoringLevel;
	conceptualUnderstanding: ScoringLevel;
	logicalReasoning: ScoringLevel;
	communicationClarity: ScoringLevel;
	strength: string;
	improvement: string;
	note: string;
	recommendedConceptsText: string;
}

export interface PeerInterviewHistoryItem {
	id: string;
	roomLabel: string;
	mode: "shared" | "private";
	topic: string;
	dateDhakaLabel: string;
	partnerName: string;
	yourRole: "Interviewer" | "Candidate" | "Role swap";
	scored: boolean;
	status: "Completed" | "Scorecard pending" | "Make-up credit issued";
	receivedScorecard?: PeerScorecard;
	submittedScorecard?: PeerScorecard;
}

export type PrivatePracticeFormat =
	| "role_swap"
	| "candidate_only"
	| "interviewer_only";

export interface PrivatePracticeMatch {
	id: string;
	partner: InterviewParticipant;
	source: "squad" | "batch";
	topic: string;
	topicId: string;
	difficulty: "Foundational" | "Standard" | "Challenging";
	format: PrivatePracticeFormat;
	timeLabel: string;
	durationMinutes: number;
}

export interface MentorSlot {
	id: string;
	dhakaDate: string;
	dayLabel: string;
	timeLabel: string;
	fullLabel: string;
	available: boolean;
}

export interface ProfessionalMentor {
	id: string;
	name: string;
	initials: string;
	avatarUrl: string;
	title: string;
	company: string;
	verified: boolean;
	nextAvailableLabel: string;
	focusCriteria: string[];
	bio: string;
	slots: MentorSlot[];
}

export interface ProfessionalEligibilityState {
	/** Unrounded score; gate is >= 51 out of 60 before display rounding. */
	preMentorScore: number;
	preMentorMax: number;
	unlockThreshold: number;
	checkpointsPassed: number;
	checkpointsRequired: number;
	passActive: boolean;
	passLabel: string;
	/** True when learner previously unlocked & completed mentor interviews, then score dipped below 51. */
	permissionLost: boolean;
}

export interface ProfessionalBooking {
	id: string;
	mentorId: string;
	slotId: string;
	weekStartDate: string;
	dhakaDate: string;
	timeLabel: string;
	focusCriteria: string[];
	status: "booked" | "completed" | "cancelled";
}

export interface MentorCriterionScore {
	criterion: string;
	level: ScoringLevel;
}

export interface MentorScorecard {
	id: string;
	interviewId: string;
	mentorName: string;
	mentorTitle: string;
	mentorCompany: string;
	dateDhakaLabel: string;
	criteria: MentorCriterionScore[];
	strength: string;
	improvement: string;
	assessmentNote: string;
	mustHaveFlags: string[];
	recommendedTopics: string[];
	disputeStatus?: "none" | "submitted";
	disputeReason?: string;
}

export interface ProfessionalInterviewHistoryItem {
	id: string;
	mentorName: string;
	mentorTitle: string;
	mentorCompany: string;
	dateDhakaLabel: string;
	weekLabel: string;
	durationMinutes: number;
	status: "Completed" | "Scorecard pending" | "Technical redo issued";
	scorecard?: MentorScorecard;
}

export interface ActiveLiveSession {
	sessionId: string;
	mode: InterviewSessionMode;
	roomId: string;
	roomLabel: string;
	topic: string;
	topicId: string;
	turnDurationSeconds: number;
	reconnectWindowSeconds: number;
	schedule: TurnSchedulePlan;
	currentTurnIndex: number;
	turnRemainingSeconds: number;
	/** Per-turn active question index into topic's question bank (offset per turn so questions stay distinct). */
	questionOffsetsByTurnId: Record<string, number>;
	participantLiveStatus: Record<string, ParticipantLiveStatus>;
	/** Active reconnect countdown if one of the current speakers disconnected. */
	reconnectState: {
		participantId: string;
		role: "interviewer" | "candidate";
		remainingSeconds: number;
	} | null;
	/** Strictly private observer notes keyed by sessionId. */
	observerNotes: string;
	/** Strictly private pending/saved interviewer scorecard drafts keyed by turnId. */
	scorecardDrafts: Record<string, PeerScorecardDraft>;
	/** Submitted read-only peer scorecards keyed by turnId. */
	submittedScorecards: Record<string, PeerScorecard>;
	/** For professional mentor sessions only. */
	mentorSession?: {
		bookingId: string;
		mentorId: string;
		focusCriteria: string[];
		completed: boolean;
		privateNotes: string;
	};
	/** Set when session finishes gracefully or ends early (< 2 attendees). */
	endedReason:
		| null
		| "completed_all_turns"
		| "ended_below_two"
		| "left_early"
		| "mentor_completed";
	statusNotice: string | null;
}

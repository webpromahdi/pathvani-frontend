export type MentorTrackId = "ml-engineer" | "data-analyst";

export type ScoringLevel =
	| "insufficient"
	| "developing"
	| "proficient"
	| "advanced";

export const SCORING_LEVELS: readonly {
	value: ScoringLevel;
	label: string;
	shortLabel: string;
	numericWeight: number;
}[] = [
	{
		value: "insufficient",
		label: "Insufficient",
		shortLabel: "Insufficient",
		numericWeight: 1,
	},
	{
		value: "developing",
		label: "Developing",
		shortLabel: "Developing",
		numericWeight: 2,
	},
	{
		value: "proficient",
		label: "Proficient",
		shortLabel: "Proficient",
		numericWeight: 3,
	},
	{
		value: "advanced",
		label: "Advanced",
		shortLabel: "Advanced",
		numericWeight: 4,
	},
] as const;

export interface ScoringCriterionRubric {
	id: string;
	name: string;
	weightPercent: number;
	observableBehaviors: Record<ScoringLevel, string>;
	referenceExplanation: string;
	commonMisconceptions: string[];
}

export interface ApprovedScoringGuide {
	trackId: MentorTrackId;
	trackName: string;
	packVersion: string;
	approvedAt: string;
	mustHaveSkills: string[];
	recommendedTopicPool: string[];
	feedbackRequirements: string[];
	criteria: ScoringCriterionRubric[];
}

export interface InterviewCriterionPrompt {
	criterionId: string;
	criterionName: string;
	question: string;
	referenceAnswer: string;
	followUpQuestions: string[];
	scoringNotes: Record<ScoringLevel, string>;
}

export interface CandidatePreparationSummary {
	preMentorScore: number;
	preMentorMax: number;
	checkpointsPassed: number;
	checkpointsRequired: number;
	weeklySprintConsistency: string;
	completedQuestsCount: number;
	focusTopics: string[];
	weakAreas: string[];
	recentHighlight: string;
	previousProInterviewsCount: number;
}

export type AvailabilitySlotStatus = "available" | "booked" | "completed";

export interface AvailabilitySlot {
	id: string;
	/** YYYY-MM-DD in Asia/Dhaka (UTC+6). */
	date: string;
	/** Minutes since 00:00 in Asia/Dhaka (e.g. 20:00 = 1200). */
	startMinute: number;
	/** Always startMinute + 10 for 10-minute professional mock interviews. */
	endMinute: number;
	trackId: MentorTrackId;
	trackName: string;
	status: AvailabilitySlotStatus;
	interviewId?: string;
}

export type MentorInterviewStatus =
	| "upcoming"
	| "in_progress"
	| "awaiting_scorecard"
	| "completed";

export type MentorIssueCategory =
	| "technical_failure"
	| "candidate_no_show"
	| "audio_video_disruption"
	| "policy_concern";

export interface InterviewIssueReport {
	id: string;
	category: MentorIssueCategory;
	note: string;
	reportedAtIso: string;
	qualifiesForRedo: boolean;
}

export interface MentorInterview {
	id: string;
	slotId: string;
	candidateId: string;
	candidateName: string;
	candidateInitials: string;
	trackId: MentorTrackId;
	trackName: string;
	/** YYYY-MM-DD in Asia/Dhaka. */
	date: string;
	startMinute: number;
	endMinute: number;
	scheduledStartIso: string;
	scheduledEndIso: string;
	status: MentorInterviewStatus;
	/** 3 to 4 focused assessment criteria for this 10-minute interview. */
	criteriaPrompts: InterviewCriterionPrompt[];
	preparation: CandidatePreparationSummary;
	/** Simulated initial countdown remaining seconds for Next Interview hero. */
	startsInMinutes?: number;
	completedAtIso?: string;
	issueReports: InterviewIssueReport[];
}

export type ScorecardStatus = "draft" | "submitted";

export interface MentorScorecardDraft {
	ratings: Record<string, ScoringLevel | null>;
	strength: string;
	improvement: string;
	assessmentNote: string;
	mustHaveFlags: string[];
	recommendedTopics: string[];
	aiDraftUsed: boolean;
	updatedAtIso: string;
}

export interface MentorScorecard {
	interviewId: string;
	status: ScorecardStatus;
	ratings: Record<string, ScoringLevel | null>;
	strength: string;
	improvement: string;
	assessmentNote: string;
	mustHaveFlags: string[];
	recommendedTopics: string[];
	aiDraftUsed: boolean;
	updatedAtIso: string;
	submittedAtIso?: string;
	countedTowardVerification: boolean;
}

export type DisputeStatus = "open" | "under_review" | "resolved";

export interface ScorecardDispute {
	id: string;
	interviewId: string;
	candidateName: string;
	trackName: string;
	interviewDateLabel: string;
	raisedAtIso: string;
	reason: string;
	status: DisputeStatus;
	mentorResponse?: string;
	resolutionNote?: string;
	resolvedAtIso?: string;
}

export type CorrectionStatus = "pending_review" | "approved" | "declined";

export interface ScorecardCorrectionRequest {
	id: string;
	interviewId: string;
	candidateName: string;
	trackName: string;
	requestedAtIso: string;
	affectedSection: string;
	reason: string;
	proposedSummary: string;
	status: CorrectionStatus;
	adminNote?: string;
}

export type VerificationStatus = "verified" | "pending_review";
export type CalibrationStatus =
	| "calibrated"
	| "expiring_soon"
	| "recalibration_required";

export interface SampleCalibrationAssessment {
	id: string;
	title: string;
	trackId: MentorTrackId;
	trackName: string;
	candidateAlias: string;
	dueDate: string;
	status: "assigned" | "completed";
	transcriptExcerpt: string;
	criteria: {
		id: string;
		name: string;
		prompt: string;
		candidateResponse: string;
		referenceLevel: ScoringLevel;
	}[];
	submittedRatings?: Record<string, ScoringLevel>;
	agreementPercent?: number;
	completedAtIso?: string;
}

export interface MentorProfile {
	id: string;
	displayName: string;
	initials: string;
	headline: string;
	organization: string;
	approvedTracks: { id: MentorTrackId; name: string }[];
	verificationStatus: VerificationStatus;
	screeningSteps: {
		label: string;
		completedAt: string;
	}[];
	calibrationStatus: CalibrationStatus;
	calibrationAgreementPercent: number;
	calibrationThresholdPercent: number;
	lastCalibratedDate: string;
	calibrationValidUntil: string;
	sampleAssessments: SampleCalibrationAssessment[];
}

export type EarningStatus = "pending" | "released";

export interface InterviewEarningRecord {
	id: string;
	interviewId?: string;
	/** YYYY-MM-DD in Asia/Dhaka. */
	date: string;
	/** YYYY-MM for month filtering. */
	monthKey: string;
	startMinute: number;
	trackId: MentorTrackId;
	trackName: string;
	candidateName: string;
	/** Illustrative BDT amount. */
	amountBdt: number;
	status: EarningStatus;
	payoutId?: string;
	scorecardSubmitted: boolean;
}

export interface PayoutRecord {
	id: string;
	referenceCode: string;
	payoutDate: string;
	periodLabel: string;
	monthKey: string;
	interviewCount: number;
	ratePerInterviewBdt: number;
	totalAmountBdt: number;
	methodLabel: string;
	accountMask: string;
	status: "paid" | "processing";
}

export interface PayoutDetails {
	method: "bank_transfer" | "bkash" | "nagad";
	institutionName: string;
	accountHolderName: string;
	accountMask: string;
	routingNote: string;
	scheduleNote: string;
	illustrativeRateBdt: number;
}

export interface BulkSlotPreviewItem {
	date: string;
	startMinute: number;
	endMinute: number;
	trackId: MentorTrackId;
	trackName: string;
	hasOverlap: boolean;
	overlapReason?: string;
}

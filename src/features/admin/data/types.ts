export type AdminTrackId =
	| "trk-frontend"
	| "trk-backend"
	| "trk-ml"
	| "trk-data"
	| "trk-devops"
	| string;

export type TrackPublicationStatus =
	| "draft"
	| "in_review"
	| "published"
	| "archived";

export type QuestionDifficulty = "beginner" | "intermediate" | "advanced";

export type QuestionType =
	| "definition"
	| "comparison"
	| "conceptual"
	| "reasoning"
	| "code_analysis"
	| "debugging"
	| "scenario"
	| "practical";

export type ContentReviewStatus =
	| "draft"
	| "in_review"
	| "approved"
	| "published"
	| "archived";

export interface AdminQuestMissionItem {
	id: string;
	title: string;
	objective: string;
	estimatedMinutes: number;
	challengeCount: number;
	isCheckpoint: boolean;
}

export interface AdminConceptNode {
	id: string;
	title: string;
	difficulty: QuestionDifficulty;
	summary: string;
	requiredConcepts: string[];
	missions: AdminQuestMissionItem[];
}

export interface AdminChapterNode {
	id: string;
	title: string;
	description: string;
	checkpointRequired: boolean;
	checkpointPassScore: number;
	checkpointDurationMinutes: number;
	concepts: AdminConceptNode[];
}

export interface AdminSkillNode {
	id: string;
	title: string;
	weightPercent: number;
	description: string;
	chapters: AdminChapterNode[];
}

export interface KnowledgePackSourceRef {
	id: string;
	title: string;
	publisher: string;
	url: string;
	sourceType: "official_docs" | "engineering_blog" | "publication" | "curated";
	verificationStatus: "verified" | "pending_review" | "needs_update";
	lastReviewedAt: string;
}

export interface ScoringGuideCriterion {
	id: string;
	name: string;
	weightPercent: number;
	mustHave: boolean;
	level1: string;
	level2: string;
	level3: string;
	level4: string;
}

export interface KnowledgePackVersionRecord {
	version: string;
	status: "active" | "archived" | "draft";
	publishedAt: string;
	publishedBy: string;
	summary: string;
	validationStatus: "passed" | "warnings" | "failed";
}

export interface RoleKnowledgePack {
	id: string;
	name: string;
	activeVersion: string;
	validationStatus: "passed" | "warnings" | "failed";
	lastValidatedAt: string;
	indexedChunks: number;
	sources: KnowledgePackSourceRef[];
	scoringCriteria: ScoringGuideCriterion[];
	versions: KnowledgePackVersionRecord[];
}

export interface QuestionBankItem {
	id: string;
	trackId: string;
	skillId: string;
	skillName: string;
	chapterTitle: string;
	conceptTitle: string;
	prompt: string;
	difficulty: QuestionDifficulty;
	questionType: QuestionType;
	reviewStatus: ContentReviewStatus;
	aiGenerated: boolean;
	referenceAnswer: string;
	hints: string[];
	requiredConcepts: string[];
	followUpQuestions: string[];
	scoringCriteria: string;
	sourceReference: string;
	contentVersion: string;
	updatedAt: string;
}

export interface AdminCareerTrack {
	id: string;
	slug: string;
	name: string;
	category: string;
	description: string;
	iconKey: "layout" | "server" | "brain" | "bar-chart" | "cloud" | "shield";
	publicationStatus: TrackPublicationStatus;
	activeLearnersCount: number;
	skills: AdminSkillNode[];
	knowledgePack: RoleKnowledgePack;
	updatedAt: string;
}

export type LearnerPassStatus =
	| "active_pass"
	| "expiring_soon"
	| "expired"
	| "free_tier"
	| "suspended";

export type LearnerSupportStatus = "on_track" | "needs_support" | "at_risk";

export interface AdminLearnerSkillScore {
	skillName: string;
	status:
		| "not_assessed"
		| "needs_improvement"
		| "developing"
		| "proficient"
		| "mastered";
	score: number;
	freshnessPercent: number;
}

export interface AdminLearnerRecord {
	id: string;
	fullName: string;
	email: string;
	phone: string;
	trackId: string;
	batchId: string | null;
	passStatus: LearnerPassStatus;
	accountStatus: "active" | "suspended";
	lastActiveAt: string;
	enrolledAt: string;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	proInterviewsUsed: number;
	proInterviewsCap: number;
	/** Unrounded floats for strict eligibility gate calculation. */
	masteryScore: number;
	consistencyScore: number;
	peerScore: number;
	preMentorScore: number;
	mentorScore: number | null;
	readinessScore: number | null;
	qualifyingMentorCount: number;
	requiredCheckpointsPassed: number;
	requiredCheckpointsTotal: number;
	sprintWeekNumber: number;
	activeDaysLast28: number;
	pauseDaysUsed: number;
	missionsCompleted: number;
	peerInterviewsCompleted: number;
	supportStatus: LearnerSupportStatus;
	supportReason?: string;
	skills: AdminLearnerSkillScore[];
}

export type MentorScreeningStatus =
	| "applied"
	| "identity_verified"
	| "trial_pending"
	| "approved"
	| "rejected";

export type MentorCalibrationStatus =
	| "calibrated"
	| "expiring_soon"
	| "recalibration_required"
	| "uncalibrated";

export interface AdminMentorRecord {
	id: string;
	fullName: string;
	email: string;
	phone: string;
	organization: string;
	experienceYears: number;
	specializationTrackIds: string[];
	screeningStatus: MentorScreeningStatus;
	calibrationStatus: MentorCalibrationStatus;
	calibrationAgreementPercent: number | null;
	calibrationValidUntil: string | null;
	weeklyCapacitySlots: number;
	weeklyBookedSlots: number;
	completedInterviewsThisMonth: number;
	accountStatus: "active" | "invited" | "suspended";
	inviteSentAt: string | null;
	lastActiveAt: string | null;
}

export type AdminSubRole =
	| "super_admin"
	| "operations_admin"
	| "content_curator"
	| "finance_support";

export interface AdminAccountRecord {
	id: string;
	fullName: string;
	email: string;
	subRole: AdminSubRole;
	permissions: string[];
	accessStatus: "active" | "invited" | "suspended";
	lastActiveAt: string;
	createdAt: string;
}

export type BatchStatus = "open" | "full" | "closed";

export interface BatchSkillGapRow {
	skillName: string;
	needsImprovement: number;
	developing: number;
	proficient: number;
	mastered: number;
}

export interface BatchChapterCompletionRow {
	chapter: string;
	completionRate: number;
	checkpointPassRate: number;
}

export interface BatchReadinessBandRow {
	band: string;
	learners: number;
	isProEligibleBand?: boolean;
}

export interface AdminBatchRecord {
	id: string;
	name: string;
	trackId: string;
	capacity: number;
	memberCount: number;
	status: BatchStatus;
	autoOverflowEnabled: boolean;
	createdAt: string;
	avgPreMentorScore: number;
	activePeerRoomsCount: number;
	skillGapHeatmap: BatchSkillGapRow[];
	chapterCompletion: BatchChapterCompletionRow[];
	readinessDistribution: BatchReadinessBandRow[];
}

export type PeerRoomStatus =
	| "open"
	| "lobby_ready"
	| "live"
	| "completed"
	| "cancelled";

export interface PeerRoomParticipant {
	learnerId: string;
	learnerName: string;
	ready: boolean;
	attended: boolean;
	assignedPair: number | null;
}

export interface PeerTurnSlot {
	pairNumber: number;
	turnLabel: string;
	interviewerName: string;
	candidateName: string;
	timeWindow: string;
	status: "scheduled" | "in_progress" | "completed";
}

export interface AdminPeerRoomRecord {
	id: string;
	roomName: string;
	trackId: string;
	batchId: string;
	topic: string;
	scheduledDate: string; // YYYY-MM-DD in Asia/Dhaka
	scheduledTimeLabel: string;
	period: "today" | "upcoming" | "past";
	status: PeerRoomStatus;
	maxSeats: 6;
	participants: PeerRoomParticipant[];
	turns: PeerTurnSlot[];
}

export type ProInterviewStatus =
	| "scheduled"
	| "completed"
	| "learner_no_show"
	| "mentor_no_show"
	| "technical_failure"
	| "redo_granted"
	| "cancelled";

export interface AdminProInterviewRecord {
	id: string;
	learnerId: string;
	learnerName: string;
	mentorId: string;
	mentorName: string;
	trackId: string;
	scheduledDate: string;
	scheduledTimeLabel: string;
	durationMinutes: 10;
	period: "today" | "upcoming" | "past";
	status: ProInterviewStatus;
	focusTopic: string;
	scorecardSubmitted: boolean;
	redoEligible: boolean;
	notes?: string;
}

export type ReviewCategory =
	| "ai_content"
	| "interview_dispute"
	| "technical_issue"
	| "extended_pause"
	| "content_moderation"
	| "fraud_suspicious"
	| "credential_revocation";

export type ReviewPriority = "urgent" | "high" | "medium" | "low";
export type ReviewStatus = "open" | "in_review" | "resolved";

export interface ReviewDecisionEntry {
	id: string;
	actor: string;
	action: string;
	remark: string;
	timestamp: string;
}

export interface AdminReviewRecord {
	id: string;
	title: string;
	category: ReviewCategory;
	trackId: string | null;
	submittedBy: string;
	submittedByRole: "Learner" | "Mentor" | "AI Pipeline" | "Automated Guard";
	submittedAt: string;
	priority: ReviewPriority;
	status: ReviewStatus;
	resolution?: "approved" | "rejected" | "resolved" | "correction_requested";
	summary: string;
	evidenceItems: { label: string; value: string }[];
	relatedRecordLabel: string;
	relatedRecordId: string;
	decisionHistory: ReviewDecisionEntry[];
}

export type PaymentTransactionStatus =
	| "settled"
	| "under_review"
	| "pending"
	| "failed"
	| "refunded";

export interface AdminPaymentTransaction {
	id: string;
	reference: string;
	learnerId: string;
	learnerName: string;
	trackId: string;
	amountBdt: number;
	method: "bKash" | "Nagad" | "Visa Card" | "Mastercard";
	gateway: "SSLCommerz";
	createdAt: string;
	status: PaymentTransactionStatus;
	riskFlagReason?: string;
	batchAssignedName?: string;
}

export type AdminPassStatus =
	| "active"
	| "expiring_soon"
	| "expired"
	| "revoked";

export interface AdminPassRecord {
	id: string;
	learnerId: string;
	learnerName: string;
	trackId: string;
	batchName: string;
	activatedAt: string;
	expiresAt: string;
	proInterviewsUsed: number;
	proInterviewsCap: number;
	status: AdminPassStatus;
	extensionDaysGranted: number;
	extensionReason?: string;
}

export type RefundApprovalStatus =
	| "pending"
	| "approved"
	| "rejected"
	| "processed";

export interface AdminRefundRecord {
	id: string;
	paymentReference: string;
	learnerId: string;
	learnerName: string;
	trackId: string;
	amountBdt: number;
	completedProInterviews: number;
	reason: string;
	requestedAt: string;
	status: RefundApprovalStatus;
	reviewerNote?: string;
}

export type PayoutSettlementStatus =
	| "pending"
	| "approved"
	| "paid"
	| "on_hold";

export interface AdminMentorPayoutRecord {
	id: string;
	mentorId: string;
	mentorName: string;
	periodLabel: string;
	completedSessions: number;
	ratePerSessionBdt: number;
	qualityBonusBdt: number;
	payableAmountBdt: number;
	status: PayoutSettlementStatus;
	settledAt?: string;
}

export interface PassPricingConfig {
	passName: string;
	durationMonths: number;
	priceBdt: number;
	maxProInterviews: number;
	refundEligibilityMaxProInterviews: number;
	autoRenew: false;
	updatedAt: string;
}

export interface ScoringConfigVersion {
	version: string;
	preset: "full_45_15_40" | "pre_peer_60_0_40";
	practiceWeight: number;
	peerWeight: number;
	mentorWeight: number;
	proInterviewUnlockThreshold: number;
	verifiedJobsInitialThreshold: number;
	verifiedJobsContinuedThreshold: number;
	minQualifyingMentorInterviews: number;
	requiredCheckpointsMandatory: boolean;
	mentorCalibrationValidityMonths: number;
	mentorCalibrationMinAgreement: number;
	isActive: boolean;
	publishedAt: string;
	publishedBy: string;
	changeReason: string;
}

export interface PreparationRulesConfig {
	version: string;
	selfRestDaysPerWeek: number;
	examPauseDaysPerPass: number;
	holidayPauseDaysPerPass: number;
	adminApprovalThresholdConsecutiveDays: number;
	proInterviewMaxMinutes: number;
	proInterviewsPerWeekLimit: number;
	proInterviewsPerPassCap: number;
	peerRoomMaxSeats: number;
	peerSamePartnerMaxInFourWeeks: number;
	freshnessGraceDays: number;
	freshnessDailyDecayPercent: number;
	freshnessFloorPercent: number;
	consistencyRollingDays: number;
	dailyActiveMinMinutes: number;
	dailyXpCap: number;
	updatedAt: string;
	updatedBy: string;
}

export interface RolePermissionMatrixRow {
	capabilityId: string;
	module: string;
	capability: string;
	super_admin: boolean;
	operations_admin: boolean;
	content_curator: boolean;
	finance_support: boolean;
	locked?: boolean;
	lockReason?: string;
}

export interface AdminAuditLogEntry {
	id: string;
	adminName: string;
	adminEmail: string;
	action: string;
	category:
		| "users"
		| "batches"
		| "interviews"
		| "content"
		| "reviews"
		| "payments"
		| "settings";
	resource: string;
	timestamp: string;
	summary: string;
	details: Record<string, string | number | boolean>;
}

export interface DailyActivationPoint {
	date: string; // YYYY-MM-DD
	label: string;
	activations: number;
	settledBdt: number;
	refundsBdt: number;
	byTrack: Record<string, number>;
}

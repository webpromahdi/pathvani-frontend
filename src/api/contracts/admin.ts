import type { PaginatedResult } from "@/api/contracts/api";

// ============================================================================
// Common Primitives
// ============================================================================

export type AdminApiResult<T> = Promise<T>;
export type AdminPaginatedResult<T> = Promise<PaginatedResult<T>>;

// ============================================================================
// Screen 1: Overview
// ============================================================================

export interface AdminOverviewSummary {
	asOfDate: string;
	todayDhaka: string;
	learners: {
		total: number;
		active: number;
	};
	enrollments: {
		total: number;
		free: number;
		activePaidPasses: number;
		expiredPasses: number;
		mockInterviewUnlocked: number;
		averageReadinessScore: number;
	};
	batches: {
		total: number;
		activeOrOpen: number;
		open: number;
	};
	mentors: {
		totalProfiles: number;
		calibratedActive: number;
	};
	interviewsToday: {
		peerRooms: number;
		professionalBookings: number;
	};
	pendingReviews: number;
	activePassports: number;
	revenueLast30Days: {
		currency: "BDT";
		grossPassPoisha: number;
		grossPassBdt: string;
		refundedPoisha: number;
		refundedBdt: string;
		netRevenuePoisha: number;
		netRevenueBdt: string;
	};
}

export interface AdminTrackLearnerStats {
	careerTrackId: string;
	name: string;
	slug: string;
	category: string;
	isActive: boolean;
	totalEnrollments: number;
	activePaidLearners: number;
	freeLearners: number;
	expiredLearners: number;
	mockInterviewUnlockedCount: number;
	averagePreMentorScore: number;
	averageReadinessScore: number;
}

export interface AdminEnrollmentTrendBucket {
	bucketDate: string;
	newEnrollments: number;
	diagnosticsCompleted: number;
	paidPassActivations: number;
}

export interface AdminEnrollmentTrends {
	startDate: string;
	endDate: string;
	granularity: "day" | "week";
	totals: {
		newEnrollments: number;
		diagnosticsCompleted: number;
		paidPassActivations: number;
		conversionRatePercent: number;
	};
	series: AdminEnrollmentTrendBucket[];
}

export interface AdminTodaysInterviews {
	date: string;
	summary: {
		peerRoomsTotal: number;
		peerRoomsLive: number;
		peerRoomsCompleted: number;
		professionalTotal: number;
		professionalLive: number;
		professionalCompleted: number;
	};
	peerRooms: Array<{
		id: string;
		roomLabel: string;
		mode: string;
		careerTrackId: string;
		careerTrackName: string;
		batchId: string | null;
		capacity: number;
		status: string;
		scheduleStatus: string;
		scheduledStartAt: string;
		cutoffAt: string;
		joinedCount: number;
		readyCount: number;
	}>;
	professionalInterviews: Array<{
		id: string;
		careerTrackId: string;
		careerTrackName: string;
		batchId: string | null;
		candidateUserId: string | null;
		candidateName: string | null;
		interviewerUserId: string;
		mentorName: string | null;
		status: string;
		scheduledStartAt: string;
		scheduledEndAt: string;
		candidateJoinedAt: string | null;
		interviewerJoinedAt: string | null;
	}>;
}

export interface AdminPendingReviewsOverview {
	totals: {
		totalPending: number;
		open: number;
		inReview: number;
	};
	countsByType: Record<string, { open: number; inReview: number }>;
	oldestPendingItems: Array<{
		id: string;
		requestType: string;
		targetType: string;
		targetId: string;
		status: string;
		reason: string;
		submittedByUserId: string;
		submittedByName: string;
		assignedAdminId: string | null;
		createdAt: string;
	}>;
}

export interface AdminAttentionItem {
	dedupeKey: string;
	severity: "critical" | "warning" | "info";
	category:
		| "batch_capacity"
		| "mentor_calibration"
		| "payment_risk"
		| "technical_issue"
		| "system_health";
	title: string;
	message: string;
	targetType: string;
	targetId: string | null;
	metadata: Record<string, unknown>;
}

export interface AdminAttentionItemsResponse {
	asOfDate: string;
	total: number;
	items: AdminAttentionItem[];
}

// ============================================================================
// Screen 2: Users, Mentors & Platform Admins
// ============================================================================

export type BackendUserStatus =
	| "active"
	| "suspended"
	| "pending_invite"
	| "deleted";

export type LearnerPassStateFilter =
	| "active_pass"
	| "expiring_soon"
	| "free_tier"
	| "expired"
	| "suspended";

export interface AdminSafeUser {
	id: string;
	fullName: string;
	email: string | null;
	phone: string | null;
	authProvider: string;
	role: "learner" | "mentor" | "platform_admin" | "recruiter";
	status: BackendUserStatus;
	emailVerifiedAt: string | null;
	phoneVerifiedAt: string | null;
	mustChangePassword: boolean;
	inviteExpiresAt?: string | null;
	sessionsRevokedAt?: string | null;
	profile?: Record<string, unknown> | null;
	mentorProfile?: {
		screeningStatus?: string;
		expertiseTrackIds?: string[];
		calibrationStatus?: string;
		credentialsSummary?: string;
		payoutMethod?: Record<string, unknown>;
	} | null;
	createdAt: string;
	updatedAt: string;
}

export interface AdminEnrollmentListItem {
	id: string;
	userId: string;
	careerTrackId: string;
	batchId: string | null;
	squadId: string | null;
	accessTier: "free" | "paid_pass";
	status: "active" | "paused" | "expired" | "completed";
	passStartedAt: string | null;
	passExpiresAt: string | null;
	preMentorScore: number | string;
	mentorScore: number | string | null;
	readinessScore: number | string;
	mockInterviewUnlocked: boolean;
	verifiedJobsUnlocked: boolean;
	xpTotal: number;
	practiceCredits: number;
	currentStreak: number;
	createdAt: string;
	updatedAt: string;
	learner?: {
		id: string;
		fullName: string;
		email: string | null;
		status: BackendUserStatus;
	} | null;
	careerTrack?: {
		id: string;
		name: string;
		title: string;
		slug: string;
		category: string;
	} | null;
	batch?: {
		id: string;
		name: string;
		code: string;
		status: string;
	} | null;
}

export interface AdminLearnerSkillEntry {
	skillNodeId: string;
	skillName: string;
	status:
		| "not_assessed"
		| "needs_improvement"
		| "developing"
		| "proficient"
		| "mastered";
	masteryScore: number;
	freshnessPercent: number;
}

export interface AdminLearnerProgressDetail {
	learner: AdminSafeUser;
	enrollments: Array<{
		enrollmentId: string;
		careerTrack: {
			id: string;
			name: string;
			slug: string;
		};
		batch: {
			id: string;
			name: string | null;
			code: string | null;
		} | null;
		accessState: {
			accessTier: "free" | "paid_pass";
			status: string;
			hasActivePaidPass: boolean;
			isPassExpired: boolean;
			passStartedAt: string | null;
			passExpiresAt: string | null;
		};
		scores: {
			preMentorScore: number;
			mentorScore: number | null;
			readinessScore: number;
			mockInterviewUnlocked: boolean;
			verifiedJobsUnlocked: boolean;
		};
		engagement: {
			xpTotal: number;
			practiceCredits: number;
			currentStreak: number;
			longestStreak: number;
			achievementsCount: number;
		};
		skillMapSummary: {
			not_assessed: number;
			needs_improvement: number;
			developing: number;
			proficient: number;
			mastered: number;
		};
		skills?: AdminLearnerSkillEntry[];
		diagnostic: {
			enrollmentId: string;
			analysisStatus: string;
			overallScore: number | string | null;
			answeredCount: number;
			totalQuestions: number;
			analysisCompletedAt: string | null;
		} | null;
		interviews: {
			completedPeerCount: number;
			completedProfessionalCount: number;
		};
		activePausesCount: number;
		passports: Array<{
			id: string;
			verificationCode: string;
			status: string;
			assessmentLevel: string;
			issuedAt: string;
			expiresAt: string | null;
			revokedAt: string | null;
		}>;
		payments: Array<{
			id: string;
			paymentType: string;
			provider: string;
			amountPoisha: number;
			status: string;
			settledAt: string | null;
			createdAt: string;
		}>;
	}>;
}

export type BackendMentorScreeningStatus =
	| "pending"
	| "in_review"
	| "approved"
	| "rejected"
	| "suspended";

export type BackendMentorCalibrationStatus =
	| "uncalibrated"
	| "calibrated"
	| "recalibration_required"
	| "expired";

export interface AdminMentorListItem {
	user: AdminSafeUser;
	screeningStatus: BackendMentorScreeningStatus;
	calibrationStatus: BackendMentorCalibrationStatus;
	approvedTrackIds: string[];
	weeklyCapacity: number;
	isActive: boolean;
	calibratedAt: string | null;
	calibrationExpiresAt: string | null;
	headline: string | null;
	title: string | null;
	company: string | null;
	metrics: {
		completedInterviewsCount: number;
		upcomingScheduledCount: number;
		upcomingOpenSlotsCount: number;
	};
}

export interface AdminMentorDetail {
	user: AdminSafeUser;
	mentorProfile: {
		id: string;
		userId: string;
		headline: string | null;
		title: string | null;
		company: string | null;
		credentials: string | null;
		approvedTrackIds: string[];
		weeklyCapacity: number;
		isActive: boolean;
		isCalibrated: boolean;
		calibratedAt: string | null;
		calibrationExpiresAt: string | null;
	} | null;
	screeningStatus: BackendMentorScreeningStatus;
	calibrationStatus: BackendMentorCalibrationStatus;
	calibrations: Array<{
		id: string;
		careerTrackId: string;
		overallNormalized: number | string;
		assessmentNote: string;
		evaluatorUserId: string;
		submittedAt: string;
	}>;
	upcomingSlots: Array<{
		id: string;
		careerTrackId: string;
		slotStartAt: string;
		slotEndAt: string;
		status: string;
	}>;
	recentInterviews: Array<{
		id: string;
		careerTrackId: string;
		status: string;
		scheduledStartAt: string;
		scheduledEndAt: string;
	}>;
	payouts: Array<{
		id: string;
		provider: string;
		providerRef: string;
		amountPoisha: number;
		currency: string;
		status: string;
		settledAt: string | null;
		createdAt: string;
	}>;
}

export interface AdminPlatformAdminItem extends AdminSafeUser {
	actionsLast30DaysCount?: number;
}

// ============================================================================
// Screen 3: Batches
// ============================================================================

export type BackendBatchStatus =
	| "open"
	| "full"
	| "active"
	| "completed"
	| "archived";

export interface AdminBatchListItem {
	id: string;
	careerTrackId: string;
	name: string;
	code: string;
	capacity: number;
	status: BackendBatchStatus;
	startDate: string;
	endDate: string | null;
	createdAt: string;
	updatedAt: string;
	careerTrack: {
		id: string;
		name: string;
		slug: string;
		category: string;
		isActive: boolean;
	} | null;
	enrolledCount: number;
	remainingCapacity: number;
	averageReadinessScore: number;
}

export interface AdminBatchMemberItem {
	enrollmentId: string;
	userId: string;
	fullName: string;
	email: string | null;
	userStatus: BackendUserStatus;
	accessTier: "free" | "paid_pass";
	enrollmentStatus: string;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	batchJoinedAt: string | null;
	squadId: string | null;
	squadName: string | null;
	preMentorScore: number;
	mentorScore: number | null;
	readinessScore: number;
	mockInterviewUnlocked: boolean;
	verifiedJobsUnlocked: boolean;
	xpTotal: number;
	practiceCredits: number;
	currentStreak: number;
	daysRemainingOnPass: number;
}

export interface AdminBatchMembersResponse {
	batch: {
		id: string;
		code: string;
		name: string;
		careerTrackId: string;
		status: BackendBatchStatus;
		capacity: number;
		enrolledCount: number;
		remainingCapacity: number;
		utilizationPercent: number;
		startDate: string;
		endDate: string | null;
	};
	members: AdminBatchMemberItem[];
}

export interface AdminBatchProgressAnalytics {
	batch: {
		id: string;
		code: string;
		name: string;
		status: BackendBatchStatus;
		capacity: number;
		careerTrack: { id: string; name: string; slug: string } | null;
	};
	totals: {
		enrolledCount: number;
		activePaidPassCount: number;
		diagnosticsCompletedCount: number;
		sprintConfiguredCount: number;
		weeklyActiveLearnersCount: number;
		mockInterviewUnlockedCount: number;
		verifiedJobsUnlockedCount: number;
	};
	rates: {
		capacityUtilizationPercent: number;
		diagnosticCompletionPercent: number;
		weeklyActiveRatePercent: number;
		mockInterviewUnlockRatePercent: number;
	};
	averages: {
		preMentorScore: number;
		mentorScore: number | null;
		readinessScore: number;
		currentStreak: number;
	};
}

export interface AdminBatchSkillGapHeatmap {
	batchId: string;
	careerTrackId: string;
	totalLearners: number;
	skills: Array<{
		skillNodeId: string;
		name: string;
		slug: string;
		isMustHave: boolean;
		assessedLearnersCount: number;
		totalLearnersCount: number;
		averageAssessedMastery: number | null;
		gapRatePercent: number;
		statusCounts: {
			not_assessed: number;
			needs_improvement: number;
			developing: number;
			proficient: number;
			mastered: number;
		};
	}>;
}

export interface AdminBatchCareerQuestProgress {
	batchId: string;
	enrolledCount: number;
	attempts: {
		totalEvaluated: number;
		independentCount: number;
		assistedCount: number;
		passedCount: number;
		averageScore: number;
	};
	byMissionType: Record<
		string,
		{
			evaluated: number;
			passed: number;
			passRatePercent: number;
			averageScore: number;
		}
	>;
	reviewQueue: { due: number; upcoming: number; completed: number };
	averageXp: number;
}

export interface AdminBatchReadinessDistribution {
	batchId: string;
	careerTrackId: string;
	totalLearners: number;
	thresholds: {
		mockInterviewMinPreMentorScore: number;
		verifiedJobsContinuedReadinessScore: number;
		verifiedJobsInitialReadinessScore: number;
	};
	thresholdAttainment: {
		meetsPreMentorThresholdCount: number;
		meetsVerifiedJobsContinuedCount: number;
		meetsVerifiedJobsInitialCount: number;
		hasMentorScoreCount: number;
	};
	preMentorBuckets: Array<{
		label: string;
		min: number;
		max: number;
		count: number;
	}>;
	readinessBuckets: Array<{
		label: string;
		min: number;
		max: number;
		count: number;
	}>;
}

export interface AdminSupportLearnerItem {
	enrollmentId: string;
	userId: string;
	fullName: string;
	email: string | null;
	preMentorScore: number;
	readinessScore: number;
	currentStreak: number;
	practiceCredits: number;
	daysRemainingOnPass: number | null;
	riskScore: number;
	reasonCodes: string[];
}

// ============================================================================
// Screen 4: Interviews & Squads
// ============================================================================

export interface AdminPeerRoomItem {
	id: string;
	mode: string;
	roomLabel: string;
	careerTrackId: string;
	careerTrackName: string;
	batchId: string | null;
	squadId: string | null;
	topicSkillNodeId: string;
	topicName: string;
	packId: string;
	packVersion: string;
	capacity: number;
	difficulty: string;
	status: string;
	scheduleStatus: string;
	scheduleRevision: number;
	isScored: boolean;
	scheduledStartAt: string;
	cutoffAt: string;
	startedAt: string | null;
	endedAt: string | null;
	joinedCount: number;
	readyCount: number;
	connectedCount: number;
}

export interface AdminPeerRoomParticipantsResponse {
	room: {
		id: string;
		roomLabel: string;
		capacity: number;
		status: string;
		scheduledStartAt: string;
		cutoffAt: string;
	};
	attendanceSummary: {
		totalJoined: number;
		readyCount: number;
		absentCount: number;
		connectedCount: number;
		departedCount: number;
	};
	participants: Array<{
		id: string;
		userId: string;
		enrollmentId: string;
		fullName: string;
		email: string | null;
		seatNumber: number;
		consentedToShared: boolean;
		consentedToUnscored: boolean;
		lobbyStatus: string;
		liveStatus: string;
		lastHeartbeatAt: string | null;
		leftDeliberately: boolean;
	}>;
	makeupOffers: Array<{
		id: string;
		userId: string;
		missingRole: string;
		reason: string;
		status: string;
		expiresAt: string;
	}>;
}

export interface AdminPeerRoomTurnsResponse {
	room: {
		id: string;
		roomLabel: string;
		status: string;
		scheduleStatus: string;
		scheduleRevision: number;
		isScored: boolean;
		turnDurationSeconds: number;
		currentTurnIndex: number;
	};
	turns: Array<{
		id: string;
		revision: number;
		turnNumber: number;
		status: string;
		isScored: boolean;
		isFinalTurn: boolean;
		interviewerUserId: string;
		interviewerName: string | null;
		candidateUserId: string;
		candidateName: string | null;
		mockInterviewId: string | null;
		startedAt: string | null;
		completedAt: string | null;
		scorecardSubmitted: boolean;
		scorecardId: string | null;
		overallNormalized: number | null;
	}>;
}

export interface AdminProInterviewItem {
	id: string;
	careerTrackId: string;
	careerTrackName: string;
	batchId: string | null;
	candidateUserId: string | null;
	candidateEnrollmentId: string | null;
	interviewerUserId: string;
	status: string;
	scheduledStartAt: string;
	scheduledEndAt: string;
	weekStartDate: string | null;
	candidateJoinedAt: string | null;
	interviewerJoinedAt: string | null;
	focusCriteria: string[] | null;
	redoOfInterviewId: string | null;
	candidate: {
		id: string;
		fullName: string;
		email: string | null;
	} | null;
	mentor: {
		id: string;
		fullName: string;
		email: string | null;
	} | null;
	scorecard: {
		id: string;
		overallNormalized: number;
		submittedAt: string;
	} | null;
}

export interface AdminProInterviewDetail {
	interview: {
		id: string;
		careerTrackId: string;
		batchId: string | null;
		candidateUserId: string | null;
		candidateEnrollmentId: string | null;
		interviewerUserId: string;
		status: string;
		scheduledStartAt: string;
		scheduledEndAt: string;
		focusCriteria: string[] | null;
		redoOfInterviewId: string | null;
	};
	candidate: { id: string; fullName: string; email: string | null } | null;
	mentor: { id: string; fullName: string; email: string | null } | null;
	scorecards: Array<{
		id: string;
		overallNormalized: number | string;
		assessmentNote: string;
		submittedAt: string;
	}>;
	issueReports: Array<{
		id: string;
		category: string;
		description: string;
		status: string;
		createdAt: string;
	}>;
}

export interface AdminPeerParticipationAnalytics {
	windowDays: number;
	startDate: string;
	endDate: string;
	rooms: {
		total: number;
		completed: number;
		completionRatePercent: number;
		unscoredFallback: number;
		insufficientParticipants: number;
		closedUnused: number;
	};
	interviews: {
		total: number;
		completed: number;
		noShows: number;
		noShowRatePercent: number;
		roleSwapCount: number;
		distinctCandidates: number;
	};
	feedbackQuality: {
		totalPeerScorecards: number;
		averageAiContributionScore: number;
	};
}

export interface AdminMentorCapacityAnalytics {
	weekStartDate: string;
	activeCalibratedMentorsTotal: number;
	overall: {
		eligibleLearnersCount: number;
		expectedWeeklyInterviewsPerLearner: number;
		interviewDurationMinutes: number;
		weeklyDemandSlots: number;
		weeklyDemandMinutes: number;
		weeklyDemandHours: number;
		weeklySupplySlots: number;
		weeklySupplyMinutes: number;
		weeklySupplyHours: number;
		openSlotsThisWeek: number;
		bookedSlotsThisWeek: number;
		capacityGapMinutes: number;
		utilizationPercent: number;
		status: "surplus" | "balanced" | "shortage";
	};
	byTrack: Array<{
		careerTrackId: string;
		careerTrackName: string;
		careerTrackSlug: string;
		calibratedMentorsCount: number;
		eligibleLearnersCount: number;
		weeklyDemandSlots: number;
		weeklySupplySlots: number;
		openSlotsThisWeek: number;
		bookedSlotsThisWeek: number;
		utilizationPercent: number;
		status: "surplus" | "balanced" | "shortage";
	}>;
}

// ============================================================================
// Screen 5: Tracks, Curriculum, Knowledge Packs & Question Bank
// ============================================================================

export interface AdminSkillTreeNode {
	id: string;
	careerTrackId: string;
	parentId: string | null;
	nodeType: "skill" | "topic" | "concept";
	slug: string;
	name: string;
	description: string | null;
	icon: string | null;
	sortOrder: number;
	isMustHave: boolean;
	isCheckpointRequired: boolean;
	weight: number | string;
	children: AdminSkillTreeNode[];
}

export interface AdminCareerTrackListItem {
	id: string;
	name: string;
	title: string;
	slug: string;
	category: string;
	description: string;
	icon: string;
	level: string;
	isActive: boolean;
	activePackId: string | null;
	hasActivePack: boolean;
	activePack: {
		id: string;
		version: string;
		status: string;
		publishedAt: string | null;
	} | null;
	counts: {
		skills: number;
		topics: number;
		concepts: number;
		requiredCheckpoints: number;
	};
	updatedAt: string;
}

export interface AdminCareerTrackDetail {
	careerTrack: {
		id: string;
		name: string;
		slug: string;
		category: string;
		description: string;
		icon: string;
		level: string;
		isActive: boolean;
		activePackId: string | null;
		updatedAt: string;
	};
	title: string;
	icon: string;
	level: string;
	overview: string;
	activePack: {
		id: string;
		version: string;
		status: string;
		publishedAt: string | null;
		scoringGuide: AdminScoringGuide;
		skillWeights: Record<string, number>;
		mustHaveSkillIds: string[];
	} | null;
	skillTree: AdminSkillTreeNode[];
}

export interface AdminScoringGuide {
	levels: Array<{
		level: 1 | 2 | 3 | 4;
		label: string;
		normalizedScore: number;
		description: string;
	}>;
	criteria: Array<{
		key: string;
		label: string;
		weight: number;
		description: string;
		levelDescriptors?: Record<string, string>;
	}>;
}

export interface AdminPackProvenanceItem {
	title: string;
	url?: string;
	author?: string;
	sourceType?: string;
	license?: string;
	retrievedAt?: string;
	verifiedBy?: string;
	notes?: string;
}

export interface AdminRoleKnowledgePackItem {
	id: string;
	careerTrackId: string;
	version: string;
	status: "draft" | "reviewed" | "approved" | "archived";
	ragIndexRef: string | null;
	scoringGuide: AdminScoringGuide;
	skillWeights: Record<string, number>;
	mustHaveSkillIds: string[];
	provenance: AdminPackProvenanceItem[];
	publishedAt: string | null;
	createdAt: string;
	updatedAt: string;
	isActiveOnTrack: boolean;
}

export interface AdminRoleKnowledgePackDetail {
	pack: AdminRoleKnowledgePackItem;
	careerTrack: {
		id: string;
		name: string;
		slug: string;
		activePackId: string | null;
	} | null;
	isActiveOnTrack: boolean;
	stats: {
		totalChunks: number;
		totalTokens: number;
		bySectionType: Record<string, { chunks: number; tokens: number }>;
	};
}

export interface AdminTrackChaptersResponse {
	careerTrack: { id: string; name: string; slug: string };
	chapters: Array<{
		topicNodeId: string;
		slug: string;
		name: string;
		description: string | null;
		sortOrder: number;
		isMustHave: boolean;
		isCheckpointRequired: boolean;
		parentSkill: { id: string; name: string; slug: string } | null;
		conceptsCount: number;
		standardMissionsCount: number;
		checkpointMissions: Array<{
			id: string;
			title: string;
			passThreshold: number;
			estimatedMinutes: number;
			reviewStatus: string;
			validationStatus: string;
		}>;
	}>;
}

export interface AdminQuestionBankItem {
	id: string;
	packId: string;
	careerTrackId: string;
	skillNodeId: string | null;
	sectionType: string;
	externalCode: string;
	skillCode: string | null;
	conceptCode: string | null;
	difficulty: "beginner" | "intermediate" | "advanced";
	roleRelevance: string;
	title: string;
	content: string;
	tokenCount: number;
	sortOrder: number;
	metadata: {
		questionCategory?: string;
		reviewStatus?: "draft" | "reviewed" | "approved" | "archived";
		sourceIds?: string[];
		[key: string]: unknown;
	};
	packVersion: string;
	packStatus: string;
	careerTrackName: string;
	updatedAt: string;
}

export interface AdminRkpValidationResponse {
	valid: boolean;
	errors: string[];
	warnings: string[];
	summary: {
		trackName: string;
		trackSlug: string;
		packExternalId: string;
		version: string;
		totalSkills: number;
		totalConcepts: number;
		totalChunks: number;
		totalTokens: number;
		provenanceSourcesCount: number;
		bySectionType: Record<string, number>;
	} | null;
}

export interface AdminMissionItem {
	id: string;
	careerTrackId: string;
	skillNodeId: string | null;
	chapterNodeId: string | null;
	conceptNodeId: string | null;
	missionType: string;
	title: string;
	difficulty: string;
	estimatedMinutes: number;
	passThreshold: number;
	reviewStatus: string;
	validationStatus: string;
	createdAt: string;
}

// ============================================================================
// Screen 6: Reviews, Moderation, Fraud & Passports
// ============================================================================

export type BackendReviewRequestType =
	| "mentor_screening"
	| "score_dispute"
	| "extended_pause"
	| "subscription_extension"
	| "technical_issue"
	| "content_moderation"
	| "fraud_investigation"
	| "user_report"
	| "payment_risk_review";

export type BackendReviewRequestStatus =
	| "open"
	| "in_review"
	| "approved"
	| "rejected"
	| "resolved";

export interface AdminCentralReviewItem {
	id: string;
	requestType: BackendReviewRequestType;
	targetType: string;
	targetId: string;
	submittedByUserId: string;
	assignedAdminId: string | null;
	status: BackendReviewRequestStatus;
	reason: string;
	payload: Record<string, unknown> | null;
	resolutionNote: string | null;
	resolvedAt: string | null;
	createdAt: string;
	updatedAt: string;
	submittedBy: {
		id: string;
		fullName: string;
		email: string | null;
	};
}

export interface AdminCentralReviewsResponse {
	summary: {
		openCountsByType: Record<string, number>;
	};
	items: AdminCentralReviewItem[];
}

export interface AdminReviewEvidenceResponse {
	reviewRequest: Omit<AdminCentralReviewItem, "submittedBy">;
	submittedBy: {
		id: string;
		fullName: string;
		email: string | null;
		role: string;
	} | null;
	assignedAdmin: {
		id: string;
		fullName: string;
		email: string | null;
		role: string;
	} | null;
	targetEvidence: Record<string, unknown> | null;
	decisionHistory: Array<{
		id: string;
		category: string;
		actorUserId: string | null;
		targetType: string;
		targetId: string | null;
		action: string;
		metadata: Record<string, unknown>;
		createdAt: string;
	}>;
}

export interface AdminTechnicalIssueItem {
	id: string;
	peerRoomId: string | null;
	mockInterviewId: string | null;
	reporterUserId: string;
	reviewRequestId: string | null;
	category: string;
	description: string;
	status: string;
	createdAt: string;
	reporter: {
		id: string;
		fullName: string;
		email: string | null;
	};
}

export interface AdminPassportItem {
	id: string;
	enrollmentId: string;
	userId: string;
	careerTrackId: string;
	verificationCode: string;
	status: "active" | "expired" | "revoked";
	assessmentLevel: string;
	mentorScoreSnapshot: number | string;
	issuedAt: string;
	expiresAt: string | null;
	revokedAt: string | null;
	revocationReason: string | null;
	learnerName?: string;
	learnerEmail?: string | null;
	careerTrackName?: string;
}

// ============================================================================
// Screen 7: Payments, Revenue, Passes, Refunds & Mentor Payouts
// ============================================================================

export interface AdminFinancialSummary {
	asOfDate: string;
	currency: "BDT";
	allTime: {
		grossPassPoisha: number;
		grossPassBdt: string;
		passPurchasesCount: number;
		refundedPoisha: number;
		refundedBdt: string;
		refundsCount: number;
		mentorPayoutPoisha: number;
		mentorPayoutBdt: string;
		mentorPayoutsCount: number;
		netRevenuePoisha: number;
		netRevenueBdt: string;
	};
	currentMonth: {
		month: string;
		grossPassPoisha: number;
		grossPassBdt: string;
		refundedPoisha: number;
		refundedBdt: string;
		mentorPayoutPoisha: number;
		mentorPayoutBdt: string;
		netRevenuePoisha: number;
		netRevenueBdt: string;
	};
	operations: {
		pendingPaymentsCount: number;
		riskHeldPaymentsCount: number;
		pendingRefundRequestsCount: number;
		activePassesCount: number;
		expiredPassesCount: number;
	};
}

export interface AdminRevenueSeriesBucket {
	bucketDate: string;
	grossPassPoisha: number;
	grossPassBdt: string;
	refundedPoisha: number;
	refundedBdt: string;
	mentorPayoutPoisha: number;
	mentorPayoutBdt: string;
	netRevenuePoisha: number;
	netRevenueBdt: string;
	passPurchasesCount: number;
}

export interface AdminRevenueAnalytics {
	startDate: string;
	endDate: string;
	granularity: "day" | "month";
	currency: "BDT";
	series: AdminRevenueSeriesBucket[];
	byProvider: Array<{
		provider: string;
		transactionsCount: number;
		totalPoisha: number;
		totalBdt: string;
	}>;
	byCareerTrack: Array<{
		careerTrackId: string;
		careerTrackName: string;
		purchasesCount: number;
		totalPoisha: number;
		totalBdt: string;
	}>;
}

export interface AdminPaymentListItem {
	id: string;
	userId: string;
	enrollmentId: string | null;
	paymentType:
		| "pass_purchase"
		| "pass_refund"
		| "mentor_payout"
		| "recruiter_fee";
	provider: string;
	paymentGateway: string;
	paymentMethod: string | null;
	providerRef: string;
	amountPoisha: number;
	amountBdt: string;
	currency: string;
	status: "pending" | "completed" | "failed" | "refunded";
	settledAt: string | null;
	activatedAt: string | null;
	expiresAt: string | null;
	riskReviewRequired: boolean;
	riskTitle: string | null;
	createdAt: string;
	updatedAt: string;
	batchPlacement?: {
		batchId: string;
		batchName: string;
		batchCode: string;
	} | null;
	careerTrack?: {
		id: string;
		name: string;
		slug: string;
	} | null;
	learner?: {
		id: string;
		fullName: string;
		email: string | null;
	} | null;
}

export interface AdminSubscriptionItem {
	enrollmentId: string;
	userId: string;
	learnerName: string;
	learnerEmail: string | null;
	careerTrackId: string;
	careerTrackName: string;
	batchId: string | null;
	batchCode: string | null;
	status: string;
	passStartedAt: string | null;
	passExpiresAt: string | null;
	readinessScore: number;
	mockInterviewUnlocked: boolean;
	daysRemaining: number;
	isExpired: boolean;
}

export interface AdminRefundItem {
	paymentId: string;
	userId: string;
	learnerName: string;
	learnerEmail: string | null;
	enrollmentId: string | null;
	provider: string;
	providerRef: string;
	amountPoisha: number;
	amountBdt: string;
	currency: string;
	paymentStatus: string;
	settledAt: string | null;
	refundRequest: {
		status?: "pending" | "approved" | "rejected";
		reason?: string;
		requestedAt?: string;
		completedProInterviewsAtRequest?: number;
		serviceFailureClaim?: boolean;
		resolutionNote?: string;
	} | null;
	refundPaymentId: string | null;
}

export interface AdminSubscriptionPricingConfig {
	configId: string;
	version: number;
	careerTrackId: string | null;
	effectiveFrom: string;
	payload: {
		threeMonthPass: {
			planName: string;
			durationMonths: number;
			durationDays: number;
			pricePoisha: number;
			currency: "BDT";
			isIllustrative: boolean;
			maxProInterviewsTotal: number;
			maxProInterviewsPerWeek: number;
			interviewDurationMinutes: number;
			refundCutoffCompletedProInterviews: number;
			benefits?: Array<{ id: string; label: string }>;
			serviceConditions?: string[];
			refundPolicyDisclosure?: string;
		};
	};
}

export interface AdminMentorPayoutSummaryResponse {
	compensationConfig: {
		configId: string | null;
		version: number;
		payload: {
			baseRatePerInterviewPoisha: number;
			qualityIncentiveBonusPoisha: number;
			disputedPenaltyDeductionPoisha: number;
			currency: "BDT";
			minScorecardNoteLengthForBonus: number;
			stagedReleaseHoldDays: number;
		};
	};
	totals: {
		mentorsCount: number;
		totalUnsettledPoisha: number;
		totalUnsettledBdt: string;
		totalPaidPoisha: number;
		totalPaidBdt: string;
	};
	mentors: Array<{
		mentorUserId: string;
		fullName: string;
		email: string | null;
		completedInterviewsTotal: number;
		alreadySettledInterviewsCount: number;
		totalPaidPoisha: number;
		totalPaidBdt: string;
		unsettled: {
			eligibleInterviewIds: string[];
			eligibleInterviewsCount: number;
			baseTotalPoisha: number;
			qualityBonusCount: number;
			qualityBonusTotalPoisha: number;
			penaltyCount: number;
			penaltyDeductionTotalPoisha: number;
			netPayablePoisha: number;
			netPayableBdt: string;
			currency: "BDT";
		};
	}>;
}

export interface AdminMentorPayoutHistoryItem {
	id: string;
	userId: string;
	mentorName: string;
	mentorEmail: string | null;
	provider: string;
	providerRef: string;
	amountPoisha: number;
	amountBdt: string;
	currency: string;
	status: "pending" | "completed" | "failed" | "refunded";
	settledAt: string | null;
	metadata: {
		interviewsCount?: number;
		baseTotalPoisha?: number;
		qualityBonusTotalPoisha?: number;
		penaltyDeductionTotalPoisha?: number;
		note?: string;
		[key: string]: unknown;
	};
	createdAt: string;
}

// ============================================================================
// Screen 8: Settings, Rules, Permissions, Audit Logs & Notifications
// ============================================================================

export interface VersionedConfigEnvelope<TPayload> {
	configId: string | null;
	version: number;
	careerTrackId: string | null;
	effectiveFrom: string | null;
	payload: TPayload;
}

export interface ScoringWeightsPayload {
	mode: "full_45_15_40" | "pre_peer_60_0_40";
	practiceWeight: number;
	peerWeight: number;
	mentorWeight: number;
	practiceInternal: { mastery: number; consistency: number };
	peerInternal: {
		participation: number;
		performance: number;
		contribution: number;
	};
	consistencyWindowDays: number;
	consistencyHalfLifeDays: number;
	activeDayMinMinutes: number;
	masteryBestOfLast: { best: number; last: number };
	mentorBestOfLast: { best: number; last: number };
	peerTrimmedLast: number;
	peerMinDistinctEvaluators: number;
}

export interface FreshnessRulesPayload {
	gracePeriodDays: number;
	dailyDecayPercent: number;
	floorRatioOfBestScore: number;
	restoreOnPassScoreMin: number;
}

export interface UnlockThresholdsPayload {
	mockInterviewMinPreMentorScore: number;
	mockInterviewRequireAllCheckpoints: boolean;
	passportMinQualifyingInterviews: number;
	passportValidityMonths: number;
	verifiedJobsInitialReadinessScore: number;
	verifiedJobsContinuedReadinessScore: number;
	verifiedJobsMinQualifyingInterviews: number;
	mentorScoreValidityMonths: number;
	mentorAssessmentLevels: {
		proficientMin: number;
		jobReadyMin: number;
	};
}

export interface PauseLimitsPayload {
	maxSelfDeclaredRestDaysPerWeek: number;
	maxSelfDeclaredExamPauseDaysPerPass: number;
	maxSelfDeclaredHolidayPauseDaysPerPass: number;
	requireAdminApprovalAboveDays: number;
}

export interface PracticeCreditsPayload {
	initialCredits: number;
	maxCredits: number;
	noShowPenalty: number;
	completedInterviewReward: number;
	minCreditsToBook: number;
	maxScoredInterviewsSamePartnerIn28Days: number;
	freeCancellationWindowHours: number;
}

export interface XpCapsPayload {
	dailyXpCap: number;
	maxXpPerMissionRepeat: number;
	maxScoredRepeatsPerMissionPerDay: number;
	dailyQuestXp: number;
	chapterCheckpointXp: number;
}

export interface AdminScoringSettingsResponse {
	careerTrackId: string | null;
	scoringWeights: VersionedConfigEnvelope<ScoringWeightsPayload>;
	freshnessRules: VersionedConfigEnvelope<FreshnessRulesPayload>;
}

export interface AdminThresholdSettingsResponse {
	careerTrackId: string | null;
	unlockThresholds: VersionedConfigEnvelope<UnlockThresholdsPayload>;
}

export interface AdminPrepRulesResponse {
	careerTrackId: string | null;
	pauseLimits: VersionedConfigEnvelope<PauseLimitsPayload>;
	practiceCredits: VersionedConfigEnvelope<PracticeCreditsPayload>;
	careerQuestRules: VersionedConfigEnvelope<Record<string, unknown>>;
	xpCaps: VersionedConfigEnvelope<XpCapsPayload>;
	aiLimits: VersionedConfigEnvelope<Record<string, unknown>>;
	mentorCompensation: VersionedConfigEnvelope<Record<string, unknown>>;
	adminNotificationRules: VersionedConfigEnvelope<Record<string, unknown>>;
}

export interface AdminConfigVersionHistoryItem {
	id: string;
	configType: string;
	careerTrackId: string | null;
	version: number;
	isActive: boolean;
	effectiveFrom: string;
	payload: Record<string, unknown>;
	createdBy: string | null;
	createdAt: string;
	createdByUser: {
		id: string;
		fullName: string;
		email: string | null;
	} | null;
}

export interface AdminRolesPermissionsResponse {
	roles: Array<{
		role: "platform_admin" | "mentor" | "learner" | "recruiter";
		displayName: string;
		selfRegistrationAllowed: boolean;
		dataScope: string;
		capabilities: string[];
		counts: {
			total: number;
			active: number;
			suspended: number;
			pendingInvite: number;
		};
	}>;
}

export interface AdminAuditLogItem {
	id: string;
	category: string;
	actorUserId: string | null;
	targetType: string;
	targetId: string | null;
	action: string;
	metadata: Record<string, unknown>;
	createdAt: string;
	actor?: {
		id: string;
		fullName: string;
		email: string | null;
	} | null;
}

export interface AdminNotificationRecord {
	id: string;
	recipientUserId: string | null;
	severity: "critical" | "warning" | "info";
	category: string;
	title: string;
	message: string;
	targetType: string | null;
	targetId: string | null;
	isRead: boolean;
	readAt: string | null;
	createdAt: string;
}

export interface AdminNotificationsResponse {
	unreadCount: number;
	items: AdminNotificationRecord[];
}

// ============================================================================
// Pure Display / Status Helpers
// ============================================================================

export function deriveLearnerPassStatus(
	enrollment: Pick<
		AdminEnrollmentListItem,
		"accessTier" | "status" | "passExpiresAt" | "learner"
	>,
	nowMs: number = Date.now(),
): LearnerPassStateFilter {
	if (enrollment.learner?.status === "suspended") {
		return "suspended";
	}
	if (enrollment.accessTier !== "paid_pass") {
		return "free_tier";
	}
	if (enrollment.status === "expired" || !enrollment.passExpiresAt) {
		return "expired";
	}
	const expMs = new Date(enrollment.passExpiresAt).getTime();
	if (Number.isNaN(expMs) || expMs <= nowMs) {
		return "expired";
	}
	const daysLeft = (expMs - nowMs) / (24 * 60 * 60 * 1000);
	if (daysLeft <= 14) {
		return "expiring_soon";
	}
	return "active_pass";
}

export function poishaToBdt(poisha: number): number {
	return Math.round(poisha) / 100;
}

export function formatAdminPaymentDisplayStatus(
	payment: Pick<AdminPaymentListItem, "status" | "riskReviewRequired">,
): "settled" | "under_review" | "pending" | "failed" | "refunded" {
	if (payment.status === "completed") return "settled";
	if (payment.status === "pending" && payment.riskReviewRequired) {
		return "under_review";
	}
	return payment.status;
}

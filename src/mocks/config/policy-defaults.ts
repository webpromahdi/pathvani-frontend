/**
 * Mock backend default configuration payloads.
 * In production HTTP mode, these policies are owned and served by the backend.
 */
export const subscriptionPlanConfig = {
	configId: "cfg_subscription_plans_v1",
	configVersion: 1,
	planName: "3-Month Pass",
	durationMonths: 3,
	durationDays: 90,
	/** Stored in integer poisha (1 BDT = 100 poisha), configurable mock price BDT 1,499. */
	pricePoisha: 149900,
	priceBdt: 1499,
	currency: "BDT" as const,
	paymentGateway: "SSLCommerz" as const,
	autoRenewal: false as const,
	/** Commercial pricing has not yet been formally approved and is marked illustrative/test mode. */
	isIllustrative: true,
	isTestMode: true,
	maxProInterviewsTotal: 13,
	maxProInterviewsPerWeek: 1,
	interviewDurationMinutes: 10,
	refundCutoffCompletedProInterviews: 3,
	idempotencyReuseWindowMs: 30 * 60 * 1000,
	mockGatewayChannels: [
		"bKash",
		"Nagad",
		"Visa",
		"Mastercard",
		"Rocket",
	] as const,
} as const;

export const batchConfig = {
	defaultCapacity: 60,
	cycleDurationDays: subscriptionPlanConfig.durationDays,
} as const;

export const pauseLimitsConfig = {
	configId: "cfg_pause_limits_v1",
	configVersion: 1,
	maxSelfDeclaredRestDaysPerWeek: 2,
	maxSelfDeclaredExamPauseDaysPerPass: 14,
	maxSelfDeclaredHolidayPauseDaysPerPass: 7,
	requireAdminApprovalAboveDays: 7,
	maxSelfPauseSpanDays: 30,
	maxExtendedPauseSpanDays: 61,
} as const;

export const sprintPolicyConfig = {
	configId: "cfg_sprint_planner_v1",
	configVersion: 1,
	minDailyMinutes: 10,
	maxDailyMinutes: 240,
	defaultDailyMinutes: 45,
	presetDailyMinutes: [15, 30, 45, 60, 90] as const,
	defaultStudyDays: [1, 2, 3, 4, 6] as const,
	defaultPace: "standard" as const,
	defaultGoal: "balanced" as const,
} as const;

export const scoringConfig = {
	configId: "cfg_scoring_weights_v1",
	configVersion: 1,
	mode: "pre_peer_60_0_40" as const,
	practiceWeight: 60,
	peerWeight: 0,
	mentorWeight: 40,
	practiceInternal: {
		mastery: 0.75,
		consistency: 0.25,
	},
	peerInternal: {
		participation: 0.4,
		performance: 0.45,
		contribution: 0.15,
	},
	masteryBestOfLast: {
		best: 3,
		last: 5,
	},
	mentorBestOfLast: {
		best: 3,
		last: 5,
	},
	consistencyWindowDays: 28,
	consistencyHalfLifeDays: 14,
	activeDayMinMinutes: 10,
	maxFocusedMinutesPerDay: 720,
	mockInterviewMinPreMentorScore: 51,
	mockInterviewRequireAllCheckpoints: true,
	verifiedJobsInitialReadinessScore: 95,
	verifiedJobsContinuedReadinessScore: 90,
	passportMinQualifyingInterviews: 3,
	passportValidityMonths: 12,
	mentorScoreValidityMonths: 12,
	mentorAssessmentLevels: {
		proficientMin: 60,
		jobReadyMin: 80,
	},
	freshnessGracePeriodDays: 21,
	freshnessDailyDecayPercent: 1,
	freshnessFloorRatioOfBestScore: 0.8,
	freshnessRestoreOnPassScoreMin: 70,
} as const;

/**
 * Supported scoring weight presets aligned with backend `scoring_weights` configurations
 * (Doc §7.2): full product (45/15/40) and before Peer Mock Interviews are available (60/0/40).
 */
export const SCORING_WEIGHT_PRESETS = {
	full_45_15_40: {
		configId: "cfg_scoring_weights_full_v1",
		configVersion: 1,
		mode: "full_45_15_40" as const,
		label: "Full product (45 / 15 / 40)",
		practiceWeight: 45,
		peerWeight: 15,
		mentorWeight: 40,
	},
	pre_peer_60_0_40: {
		configId: "cfg_scoring_weights_pre_peer_v1",
		configVersion: 1,
		mode: "pre_peer_60_0_40" as const,
		label: "Before Peer Mock Interviews (60 / 0 / 40)",
		practiceWeight: 60,
		peerWeight: 0,
		mentorWeight: 40,
	},
} as const;

/** Aligned with backend `DEFAULT_CONFIGURATION_PAYLOADS.xp_caps` and `ai_limits`. */
export const xpCapsConfig = {
	configId: "cfg_xp_caps_v1",
	configVersion: 1,
	dailyXpCap: 300,
	maxXpPerMissionRepeat: 10,
	maxScoredRepeatsPerMissionPerDay: 2,
	dailyQuestXp: 50,
	chapterCheckpointXp: 100,
} as const;

export const checkpointPolicyConfig = {
	configId: "cfg_ai_limits_v1",
	configVersion: 1,
	maxAttemptsPerWeek: 3,
	passScoreMin: 70,
} as const;

/** Configurable spaced-repetition review intervals (days) for Targeted Review Queue. */
export const reviewScheduleConfig = {
	configId: "cfg_review_schedule_v1",
	configVersion: 1,
	intervalsDays: [1, 3, 7, 14, 30] as readonly number[],
	masteryConsecutivePasses: 3,
	passScoreMin: 70,
} as const;

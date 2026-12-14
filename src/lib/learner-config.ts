/** Configurable prototype settings for learner flows. Values align with backend default configurations; commercial prices are illustrative. */
export const cvUploadConfig = {
	maxSizeMb: 5,
	acceptedExtensions: [".pdf", ".docx"],
	acceptedMimeTypes: [
		"application/pdf",
		"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	],
	/** Temporary retention for uploaded CVs. Null until the data policy defines a period. */
	retentionDays: null as number | null,
};

export const diagnosticPolicy = {
	freeAttemptsPerEnrollment: 1,
};

export const subscriptionPlanConfig = {
	configId: "cfg_subscription_plans_v1",
	configVersion: 1,
	planName: "3-Month Pass",
	durationDays: 90,
	/** Stored in integer poisha (1 BDT = 100 poisha), aligned with backend DEFAULT_CONFIGURATION_PAYLOADS. */
	pricePoisha: 299900,
	priceBdt: 2999,
	currency: "BDT" as const,
	autoRenewal: false as const,
	/** Commercial pricing has not yet been formally approved and is marked illustrative. */
	isIllustrative: true,
	maxProInterviewsTotal: 13,
	maxProInterviewsPerWeek: 1,
	interviewDurationMinutes: 10,
	refundCutoffCompletedProInterviews: 3,
	idempotencyReuseWindowMs: 30 * 60 * 1000,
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

export const scoringConfig = {
	configId: "cfg_scoring_weights_v1",
	configVersion: 1,
	mode: "full_45_15_40" as const,
	practiceWeight: 45,
	peerWeight: 15,
	mentorWeight: 40,
	consistencyWindowDays: 28,
	consistencyHalfLifeDays: 14,
	activeDayMinMinutes: 10,
	maxFocusedMinutesPerDay: 720,
	mockInterviewMinPreMentorScore: 51,
	verifiedJobsInitialReadinessScore: 95,
	verifiedJobsContinuedReadinessScore: 90,
	passportMinQualifyingInterviews: 3,
	passportValidityMonths: 12,
	freshnessGracePeriodDays: 21,
	freshnessDailyDecayPercent: 1,
	freshnessFloorRatioOfBestScore: 0.8,
} as const;

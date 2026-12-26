import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type {
	CareerQuestOverviewResponse,
	MissionAttempt,
	MissionCatalogItem,
} from "@/api/contracts/learner/career-quest";
import type {
	LearnerJourney,
	LearnerStage,
} from "@/api/contracts/learner/learner";
import type { ReadinessSummary } from "@/api/contracts/learner/scoring";
import type {
	PlannedTaskItem,
	SprintDayView,
	SprintWeekResponse,
} from "@/api/contracts/learner/sprint";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	formatDashboardHeaderDate,
	formatPointsGap,
	formatScoreValue,
	resolveHeroBannerModel,
	resolveReadinessOverviewModel,
	resolveTodayActivitiesModel,
	resolveWeeklyActivityModel,
	resolveWelcomeModel,
	shouldFetchCareerQuestForJourney,
	shouldFetchReadinessForStage,
	shouldFetchSprintForStage,
} from "@/features/learner/overview/lib/dashboard-selectors";

function makeJourney(
	stage: LearnerStage,
	overrides: Partial<LearnerJourney> = {},
): LearnerJourney {
	return {
		learner: {
			id: "user-1",
			fullName: "Mahdi Al Hasan",
			email: "mahdi@example.com",
			emailVerified: true,
			provider: "password",
			personal: {},
		},
		enrollmentId: stage === "select_track" ? null : "enr-1",
		stage,
		enrollment:
			stage === "select_track"
				? null
				: {
						id: "enr-1",
						learnerId: "user-1",
						careerTrackId: "track-1",
						careerTrackSlug: "machine-learning-engineer",
						batchId: "batch-1",
						accessTier:
							stage === "paid_new" ||
							stage === "paid_active" ||
							stage === "paid_expired"
								? "paid_pass"
								: "free",
						status: stage === "paid_expired" ? "expired" : "active",
						passStartedAt: "2026-10-01T00:00:00.000Z",
						passExpiresAt:
							stage === "paid_expired"
								? "2026-12-20T00:00:00.000Z"
								: "2027-03-01T00:00:00.000Z",
						enrolledAt: "2026-10-01T00:00:00.000Z",
						intakeProfile: {
							currentStatus: "student",
							educationLevel: "bachelors",
							technicalSkills: ["Python", "PyTorch"],
							weeklyHours: "5_10",
							preferredSchedule: "weekday_evenings",
							preparationPreferences: ["practice"],
						},
						intakeDraft: null,
						profileCompleted: stage !== "profile",
						cv: null,
						onboarding: {
							careerTrackSelectedAt: "2026-10-01T00:00:00.000Z",
							profileCompletedAt:
								stage === "profile" ? null : "2026-10-01T01:00:00.000Z",
							cvUploadedAt:
								stage === "profile" || stage === "cv"
									? null
									: "2026-10-01T02:00:00.000Z",
						},
					},
		careerTrack:
			stage === "select_track"
				? null
				: {
						id: "track-1",
						slug: "machine-learning-engineer",
						title: "Machine Learning Engineer",
						category: "AI",
						icon: "brain",
						level: "Entry-level",
						shortDescription: "ML engineering preparation",
						skills: ["Python", "PyTorch"],
					},
		onboarding: {
			careerTrackSelectedAt:
				stage === "select_track" ? null : "2026-10-01T00:00:00.000Z",
			profileCompletedAt:
				stage === "select_track" || stage === "profile"
					? null
					: "2026-10-01T01:00:00.000Z",
			cvUploadedAt:
				stage === "select_track" || stage === "profile" || stage === "cv"
					? null
					: "2026-10-01T02:00:00.000Z",
			profileComplete: stage !== "select_track" && stage !== "profile",
			cvUploaded:
				stage !== "select_track" && stage !== "profile" && stage !== "cv",
			cvExpired: false,
			onboardingCompleted:
				stage !== "select_track" && stage !== "profile" && stage !== "cv",
		},
		diagnostic: {
			status:
				stage === "diagnostic_in_progress"
					? "draft"
					: stage === "diagnostic_processing" ||
							stage === "diagnostic_failed" ||
							stage === "diagnosed" ||
							stage === "paid_new" ||
							stage === "paid_active" ||
							stage === "paid_expired"
						? "submitted"
						: "not_started",
			lifecycleStatus:
				stage === "diagnostic_in_progress"
					? "in_progress"
					: stage === "diagnostic_processing"
						? "processing"
						: stage === "diagnostic_failed"
							? "failed"
							: stage === "diagnosed" ||
									stage === "paid_new" ||
									stage === "paid_active" ||
									stage === "paid_expired"
								? "completed"
								: "not_started",
			analysisStatus:
				stage === "diagnostic_processing"
					? "processing"
					: stage === "diagnostic_failed"
						? "failed"
						: stage === "diagnosed" ||
								stage === "paid_new" ||
								stage === "paid_active" ||
								stage === "paid_expired"
							? "completed"
							: "not_started",
			analysisStage: null,
			attemptId: "diag-1",
			answeredCount: stage === "diagnostic_in_progress" ? 6 : 12,
			flaggedCount: 0,
			totalQuestions: 12,
			startedAt: null,
			submittedAt: null,
			retryEligible: stage === "diagnostic_failed",
		},
		diagnosticSummary:
			stage === "diagnosed"
				? {
						reportAvailable: true,
						reportId: "rep-1",
						answeredCount: 12,
						totalQuestions: 12,
						canRetryAnalysis: false,
						strongestSkill: {
							areaId: "area-1",
							title: "Python Fundamentals",
							estimate: 84,
						},
						skillMapCoverage: {
							assessedAreasCount: 4,
							totalAreasCount: 5,
							roleSubject: "machine learning",
						},
						topPriorities: [
							{
								rank: 1,
								title: "Model evaluation & precision-recall tradeoffs",
								skillNodeId: "skill-1",
								areaId: "area-2",
							},
						],
						summaryLines: {
							report: "Ready",
							skillMap: "4 of 5 assessed",
							priorities: "1 priority",
						},
					}
				: null,
		subscription:
			stage === "paid_active" ||
			stage === "paid_new" ||
			stage === "paid_expired"
				? {
						enrollmentId: "enr-1",
						careerTrack: null,
						batch: null,
						accessTier: "paid_pass",
						enrollmentStatus: stage === "paid_expired" ? "expired" : "active",
						subscriptionState:
							stage === "paid_expired"
								? "expired_paid_pass"
								: "active_paid_pass",
						hasActivePaidPass: stage !== "paid_expired",
						isPassExpired: stage === "paid_expired",
						passStartedAt: "2026-10-01T00:00:00.000Z",
						passExpiresAt:
							stage === "paid_expired"
								? "2026-12-20T00:00:00.000Z"
								: "2027-03-01T00:00:00.000Z",
						daysRemaining: stage === "paid_expired" ? 0 : 65,
						autoRenewal: false,
						canPurchaseNewPass: false,
						canRepurchasePass: stage === "paid_expired",
						pendingPayment: null,
						professionalInterviewUsage: {
							completedInCurrentPass: 0,
							maxAllowedInPass: 13,
							remainingInPass: 13,
							maxPerWeek: 1,
							interviewDurationMinutes: 10,
							unusedWeeksCarryForward: false,
						},
						scorePreservation: {
							scoreDecaySuspended: stage === "paid_expired",
							scoreHistoryPreserved: true,
							achievementsPreserved: true,
							achievementsCount: 2,
							activeReadinessPassportsCount: 0,
							readinessPassportRetained: true,
							verifiedJobsUnlocked: false,
							verifiedJobsEverUnlocked: false,
							verifiedJobsRequiresActivePass: false,
							mockInterviewUnlocked: false,
							currentPreMentorScore: 46,
							currentMentorScore: null,
							currentReadinessScore: 46,
						},
						activePlanOffer: {
							configId: "cfg-1",
							configVersion: 1,
							planName: "3-Month Pass",
							durationMonths: 3,
							durationDays: 90,
							pricePoisha: 499900,
							priceBdt: "4999.00",
							currency: "BDT",
							paymentGateway: "SSLCommerz",
							isIllustrative: false,
							isTestMode: false,
							benefits: [],
							refundCutoffCompletedProInterviews: 3,
						},
						refundEligibility: {
							paymentId: null,
							eligible: false,
							canRequestServiceFailureReview: false,
							completedProInterviewsInPass: 0,
							refundCutoffCompletedProInterviews: 3,
							reason: "",
							existingRefundRequestStatus: null,
						},
						latestPassPayment: null,
						latestCompletedPayment: null,
						serviceConditions: [],
						refundPolicyDisclosure: "",
					}
				: null,
		batch:
			stage === "paid_new" || stage === "paid_active"
				? {
						id: "batch-1",
						code: "MLE-2026-B1",
						name: "MLE Cohort 1",
						careerTrackSlug: "machine-learning-engineer",
						careerTrackName: "Machine Learning Engineer",
						status: "open",
						capacity: 60,
						enrolledCount: 28,
						remainingCapacity: 32,
						startDate: "2026-10-01",
						endDate: null,
						joinedAt: "2026-10-01T00:00:00.000Z",
						cycleDurationDays: 90,
					}
				: null,
		hasGeneratedSprint: stage === "paid_active",
		progress: null,
		...overrides,
	};
}

function makeSprintDay(
	calendarDate: string,
	dayOfWeek: number,
	overrides: Partial<SprintDayView> = {},
): SprintDayView {
	const dayNames = [
		"Monday",
		"Tuesday",
		"Wednesday",
		"Thursday",
		"Friday",
		"Saturday",
		"Sunday",
	];
	return {
		id: `day-${calendarDate}`,
		calendarDate,
		dayOfWeek,
		dayName: dayNames[dayOfWeek - 1] ?? "Monday",
		sprintWeekNumber: 3,
		dayType: "planned",
		pauseStatus: "none",
		pauseReviewRequestId: null,
		excludedFromConsistency: false,
		suspendsFreshnessDecay: false,
		plannedTasks: [],
		completedTasksCount: 0,
		totalTasksCount: 0,
		plannedMinutes: 45,
		plannedBudgetMinutes: 45,
		focusedMinutes: 0,
		isActiveDay: false,
		persisted: true,
		daySummary: "Model evaluation",
		dayVisualState: "today",
		hasConfirmedAppointment: false,
		...overrides,
	};
}

function makeSprint(
	overrides: Partial<SprintWeekResponse> = {},
): SprintWeekResponse {
	const todayTasks: PlannedTaskItem[] = [
		{
			id: "t-1",
			taskType: "quest_mission",
			title: "Confusion matrix",
			skillName: "Model evaluation",
			estimatedMinutes: 15,
			referenceId: "mission-1",
			completed: true,
			status: "completed",
			availableInCurrentPhase: true,
		},
		{
			id: "t-2",
			taskType: "targeted_review",
			title: "Feature scaling",
			skillName: "Feature engineering",
			estimatedMinutes: 10,
			referenceId: "mission-2",
			completed: true,
			status: "completed",
			availableInCurrentPhase: true,
		},
		{
			id: "t-3",
			taskType: "quest_mission",
			title: "Precision vs. recall",
			skillName: "Model evaluation",
			estimatedMinutes: 15,
			referenceId: "mission-3",
			completed: false,
			status: "in_progress",
			availableInCurrentPhase: true,
		},
		{
			id: "t-4",
			taskType: "peer_interview",
			title: "Peer mock interview",
			skillName: "Interview practice",
			estimatedMinutes: 30,
			completed: false,
			status: "booked",
			appointment: {
				bookingId: "bk-1",
				scheduledTimeLabel: "8:00 PM – 8:30 PM (Asia/Dhaka)",
				partnerOrMentorName: "Room 01",
				confirmed: true,
				canJoinNow: false,
			},
			availableInCurrentPhase: false,
			availabilityNote: "Peer Mock Interviews launch in Phase 2.",
		},
	];

	const days: SprintDayView[] = [
		makeSprintDay("2026-12-21", 1, {
			completedTasksCount: 2,
			totalTasksCount: 2,
			focusedMinutes: 30,
			isActiveDay: true,
			dayVisualState: "completed",
		}),
		makeSprintDay("2026-12-22", 2, {
			completedTasksCount: 3,
			totalTasksCount: 3,
			focusedMinutes: 45,
			isActiveDay: true,
			dayVisualState: "completed",
		}),
		makeSprintDay("2026-12-23", 3, {
			dayType: "rest",
			excludedFromConsistency: true,
			completedTasksCount: 0,
			totalTasksCount: 0,
			dayVisualState: "rest",
			daySummary: "Rest day",
		}),
		makeSprintDay("2026-12-24", 4, {
			dayType: "exam_pause",
			pauseStatus: "self_declared",
			excludedFromConsistency: true,
			suspendsFreshnessDecay: true,
			completedTasksCount: 0,
			totalTasksCount: 0,
			dayVisualState: "paused",
			daySummary: "Examination pause",
		}),
		makeSprintDay("2026-12-25", 5, {
			completedTasksCount: 1,
			totalTasksCount: 2,
			focusedMinutes: 20,
			isActiveDay: true,
			dayVisualState: "partial",
		}),
		makeSprintDay("2026-12-26", 6, {
			plannedTasks: todayTasks,
			completedTasksCount: 2,
			totalTasksCount: 4,
			focusedMinutes: 25,
			isActiveDay: true,
			dayVisualState: "today",
		}),
		makeSprintDay("2026-12-27", 7, {
			completedTasksCount: 0,
			totalTasksCount: 3,
			dayVisualState: "upcoming",
		}),
	];

	return {
		enrollmentId: "enr-1",
		userId: "user-1",
		careerTrackSlug: "machine-learning-engineer",
		careerTrackName: "Machine Learning Engineer",
		timezone: "Asia/Dhaka",
		todayDate: "2026-12-26",
		hasGeneratedPlan: true,
		setupCompleted: true,
		hasPersistedDaysInWeek: true,
		availableWeekNumbers: [1, 2, 3],
		maxNavigableWeek: 3,
		week: {
			sprintWeekNumber: 3,
			weekStartDate: "2026-12-21",
			weekEndDate: "2026-12-27",
			isCurrentWeek: true,
		},
		schedulePreferences: {
			weeklyStudyDays: 5,
			preferredStudyDays: [1, 2, 4, 5, 6],
			dailyMinutes: 45,
			dailyMinuteOverrides: {},
			totalWeeklyMinutes: 225,
			preferredPace: "standard",
			weeklyHours: "5_10",
			preferredSchedule: "weekday_evenings",
			preparationPreferences: [],
			preparationGoal: "balanced",
			upcomingInterviewDate: null,
			goals: null,
		},
		pendingNextWeekSchedule: null,
		accessState: {
			accessTier: "paid_pass",
			status: "active",
			hasActivePaidPass: true,
			isPassExpired: false,
			passStartedAt: "2026-10-01T00:00:00.000Z",
			passExpiresAt: "2027-03-01T00:00:00.000Z",
			mockInterviewUnlocked: false,
			diagnosticCompleted: true,
		},
		streak: {
			currentStreak: 6,
			longestStreak: 9,
			activeToday: true,
			lastActiveDate: "2026-12-26",
			effectiveAsOfDate: "2026-12-26",
		},
		activeDayMinMinutes: 10,
		metrics: {
			totalDays: 7,
			plannedDaysCount: 5,
			restDaysCount: 1,
			pausedDaysCount: 1,
			pendingPauseDaysCount: 0,
			activeDaysCount: 4,
			totalPlannedMinutes: 225,
			totalFocusedMinutes: 120,
			totalTasksCount: 18,
			completedTasksCount: 14,
			taskCompletionRatePercent: 77.78,
		},
		scoringSummary: {
			sprintTaskCompletionPercent: 77.78,
			activePreparationDaysCount: 4,
			currentStreak: 6,
			longestStreak: 9,
			consistencyPercent: 88,
			consistencyNote: "",
			masteryPercent: 76,
			masteryNote: "",
			xpTotal: 640,
			preMentorScore: { value: 46, max: 60, evidence: "" },
			readinessScore: null,
			readinessNote: "",
			decaySuspendedByPassExpiry: false,
		},
		days,
		pauseQuotas: {
			todayDate: "2026-12-26",
			config: {
				id: "pl-1",
				version: 1,
				limits: {
					maxSelfDeclaredRestDaysPerWeek: 2,
					maxSelfDeclaredExamPauseDaysPerPass: 14,
					maxSelfDeclaredHolidayPauseDaysPerPass: 7,
					requireAdminApprovalAboveDays: 7,
				},
			},
			passWindow: {
				passStartedAt: "2026-10-01T00:00:00.000Z",
				passExpiresAt: "2027-03-01T00:00:00.000Z",
				passStartDate: "2026-10-01",
				passExpiryDate: "2027-03-01",
				hasActivePaidPass: true,
				pausesExtendPassExpiry: false,
			},
			currentWeek: {
				weekStartDate: "2026-12-21",
				weekEndDate: "2026-12-27",
				selfDeclaredRestDaysUsed: 1,
				selfDeclaredRestDaysRemaining: 1,
				scheduledRestDaysCount: 1,
			},
			currentPass: {
				selfDeclaredExamPauseDaysUsed: 1,
				selfDeclaredExamPauseDaysRemaining: 13,
				selfDeclaredHolidayPauseDaysUsed: 0,
				selfDeclaredHolidayPauseDaysRemaining: 7,
				approvedExtendedPauseDaysUsed: 0,
				pendingExtendedPauseDaysCount: 0,
			},
			upcomingAndActivePauses: [],
			pauseHistory: [],
		},
		pauseOverview: {
			activePause: null,
			scheduledPauses: [],
			pendingApprovalPauses: [],
			recentPauses: [],
		},
		personalization: {
			careerTrack: {
				slug: "machine-learning-engineer",
				name: "Machine Learning Engineer",
			},
			diagnosticCompleted: true,
			diagnosticWeakConcepts: [],
			diagnosticPriorities: [],
			priorityWeakSkills: [],
			preferredStudyDays: [1, 2, 4, 5, 6],
			preferredPace: "standard",
			weeklyHours: "5_10",
			mandatoryAssessmentsPreserved: true,
			professionalMockInterviewUnlocked: false,
		},
		whyThisSprint: null,
		recommendedNextActivity: todayTasks[2],
		interviewEligibility: {
			canIncludePeerInterview: true,
			canIncludeProInterview: false,
			preMentorScoreUnrounded: 46,
			requiredPreMentorScore: 51,
			requiredCheckpointsPassed: 2,
			requiredCheckpointsTotal: 3,
			proInterviewBookedThisWeek: false,
		},
		confirmedAppointments: [],
		nextAvailablePreparationDate: "2026-12-27",
		aiCoachAdjustmentHook: {
			available: false,
			lastAdjustedAt: null,
			note: null,
		},
		...overrides,
	};
}

function makeReadiness(
	overrides: Partial<ReadinessSummary> = {},
): ReadinessSummary {
	return {
		asOfDate: "2026-12-26T12:00:00.000Z",
		enrollmentId: "enr-1",
		userId: "user-1",
		careerTrackId: "track-1",
		config: {
			id: "cfg-sw-1",
			version: 2,
			mode: "full_45_15_40",
			label: "Full product (45 / 15 / 40)",
			practiceWeight: 45,
			peerWeight: 15,
			mentorWeight: 40,
			practiceInternal: { mastery: 0.75, consistency: 0.25 },
			masteryBestOfLast: { best: 3, last: 5 },
			unlockThresholds: {
				configId: "cfg-ut-1",
				configVersion: 1,
				mockInterviewMinPreMentorScore: 51,
				mockInterviewRequireAllCheckpoints: true,
				passportMinQualifyingInterviews: 3,
				verifiedJobsInitialReadinessScore: 95,
				verifiedJobsContinuedReadinessScore: 90,
			},
		},
		scores: {
			practicePointsUnrounded: 35,
			practicePoints: 35,
			practiceMaxPoints: 45,
			peerPointsUnrounded: 11,
			peerPoints: 11,
			peerMaxPoints: 15,
			preMentorScoreUnrounded: 46,
			preMentorScore: 46,
			preMentorMaxPoints: 60,
			mentorScoreUnrounded: null,
			mentorScore: null,
			mentorPointsUnrounded: null,
			mentorPoints: null,
			mentorMaxPoints: 40,
			readinessScoreUnrounded: null,
			readinessScore: null,
			readinessMaxPoints: 100,
			isCompleteReadinessScore: false,
		},
		mastery: {
			overallMastery: 76,
			assessedSkillsCount: 4,
			totalSkillsCount: 5,
			totalWeight: 100,
			requiredCheckpointsTotal: 3,
			requiredCheckpointsPassed: 2,
			allRequiredCheckpointsPassed: false,
			totalPassedCheckpointsCount: 2,
			decaySuspendedByPassExpiry: false,
		},
		consistency: {
			consistencyScore: 84,
			windowDays: 28,
			halfLifeDays: 14,
			activeDayMinMinutes: 10,
			windowStartDate: "2026-11-29",
			windowEndDate: "2026-12-26",
			effectiveAsOfDate: "2026-12-26",
			plannedDaysCount: 20,
			activeDaysInWindowCount: 17,
			excludedDaysCount: 4,
			totalLifetimeActiveDays: 17,
			ruleApplied: "weighted",
			frozenByPassExpiry: false,
		},
		peer: {
			participationScore: 75,
			performanceScore: 72,
			contributionScore: 70,
			compositeScore: 73.3,
			peerPoints: 11,
			maxPeerPoints: 15,
			totalCompletedPeerInterviewsCount: 2,
			availableInCurrentPhase: false,
		},
		mentor: {
			status: "pending",
			mentorScore: null,
			mentorPoints: null,
			maxMentorPoints: 40,
			assessmentLevel: null,
			qualifyingInterviewsCount: 0,
			requiredInterviewsCount: 3,
			validUntil: null,
			availableInCurrentPhase: false,
		},
		gates: {
			mockInterviewUnlocked: false,
			verifiedJobsUnlocked: false,
			verifiedJobsEverUnlocked: false,
			mockInterviewGate: {
				unlocked: false,
				preMentorScoreUnrounded: 46,
				requiredPreMentorScore: 51,
				scoreThresholdMet: false,
				requireAllCheckpoints: true,
				requiredCheckpointsTotal: 3,
				requiredCheckpointsPassed: 2,
				missingCheckpointTopicIds: ["topic-3"],
				checkpointsMet: false,
				hasActivePaidPass: true,
				missingRequirements: [
					"Pre-Mentor Score must be at least 51/60.",
					"Pass all required Chapter Checkpoints (2/3 passed).",
				],
				moduleAvailableInCurrentPhase: false,
				moduleAvailabilityNote: "Upcoming",
			},
			readinessPassportGate: {
				eligibleForApproval: false,
				requiresHumanApproval: true,
				qualifyingInterviewsCount: 0,
				requiredInterviewsCount: 3,
				hasValidMentorScore: false,
				missingRequirements: [
					"Complete at least 3 qualifying professional Mock Interviews (0/3 completed).",
				],
			},
			verifiedJobsGate: {
				unlocked: false,
				everUnlocked: false,
				mode: "initial",
				readinessScoreUnrounded: 46,
				applicableThreshold: 95,
				initialThreshold: 95,
				continuedThreshold: 90,
				scoreThresholdMet: false,
				qualifyingInterviewsCount: 0,
				requiredInterviewsCount: 3,
				hasValidMentorScore: false,
				activeSubscriptionRequired: false,
				missingRequirements: ["Reach 95/100 Readiness Score."],
			},
		},
		dailyHistory: [],
		passState: {
			accessTier: "paid_pass",
			status: "active",
			hasActivePaidPass: true,
			isPassExpired: false,
			passStartedAt: "2026-10-01T00:00:00.000Z",
			passExpiresAt: "2027-03-01T00:00:00.000Z",
			decaySuspended: false,
		},
		xpAndEngagement: {
			xpTotal: 640,
			practiceCredits: 10,
			currentStreak: 6,
			longestStreak: 9,
		},
		...overrides,
	};
}

function makeMissionCatalog(
	overrides: Partial<MissionCatalogItem> = {},
): MissionCatalogItem {
	return {
		id: "mission-3",
		title: "Precision vs. recall",
		briefHeadline: "Evaluate imbalanced classifiers",
		missionType: "standard",
		difficulty: "intermediate",
		skillNodeId: "skill-1",
		skillName: "Machine Learning",
		skillSlug: "machine-learning",
		chapterNodeId: "chap-1",
		chapterName: "Model evaluation",
		conceptNodeId: "conc-1",
		conceptName: "Precision-Recall Tradeoff",
		estimatedMinutes: 15,
		challengeCount: 5,
		maxXp: 60,
		passThreshold: 70,
		restrictsAssistanceDuringAttempt: false,
		status: "in_progress",
		lockedReason: null,
		bestScore: null,
		latestScore: null,
		attemptsCount: 1,
		activeAttemptId: "attempt-1",
		lastAttemptedAt: "2026-12-26T09:00:00.000Z",
		packVersion: "1.0.0",
		sortOrder: 1,
		...overrides,
	};
}

function makeCareerQuestOverview(
	overrides: Partial<CareerQuestOverviewResponse> = {},
): CareerQuestOverviewResponse {
	return {
		accessState: {
			accessTier: "paid_pass",
			enrollmentStatus: "active",
			hasActivePaidPass: true,
			isPassExpired: false,
			canStartOrEdit: true,
			readOnlyReason: null,
			passExpiresAt: "2027-03-01T00:00:00.000Z",
		},
		careerTrack: {
			id: "track-1",
			name: "Machine Learning Engineer",
			slug: "machine-learning-engineer",
			category: "AI",
			activePackId: "pack-1",
			activePackVersion: "1.0.0",
		},
		learnerState: "in_progress",
		overallProgress: {
			completedMissions: 4,
			totalMissions: 12,
			completedChapters: 1,
			totalChapters: 4,
			requiredCheckpointsPassed: 2,
			requiredCheckpointsTotal: 3,
			overallMastery: 76,
			consistencyScore: 84,
			preMentorScore: 46,
			preMentorMaxPoints: 60,
			readinessScore: 46,
			readinessMaxPoints: 100,
			unlockRequirements: {
				mockInterviewUnlocked: false,
				mockInterviewMinPreMentorScore: 51,
				mockInterviewRequireAllCheckpoints: true,
				verifiedJobsUnlocked: false,
				verifiedJobsInitialReadinessScore: 95,
				verifiedJobsContinuedReadinessScore: 90,
			},
		},
		continueMission: makeMissionCatalog(),
		recommendedMission: makeMissionCatalog(),
		todaysPractice: {
			calendarDate: "2026-12-26",
			dayType: "planned",
			focusedMinutes: 25,
			isActiveDay: true,
			tasks: [],
		},
		dailyQuest: {
			dateDhaka: "2026-12-26",
			batchId: "batch-1",
			mission: null,
			completedToday: false,
			passedToday: false,
			xpAwardedToday: 0,
			dailyQuestXpPotential: 30,
			activeAttemptId: null,
			latestAttemptId: null,
			shareCardAvailable: false,
		},
		reviewQueueSummary: {
			dueCount: 0,
			upcomingCount: 1,
			completedCount: 2,
			weakConceptsCount: 1,
			topDueItems: [],
		},
		skills: [],
		careerRoad: {
			xpTotal: 640,
			dailyXpEarned: 40,
			dailyXpCap: 300,
			dailyXpRemaining: 260,
			currentLevel: 2,
			currentLevelTitle: "Builder",
			nextLevel: 3,
			nextLevelTitle: "Practitioner",
			nextLevelXpRequired: 1000,
			xpToNextLevel: 360,
			progressPercentInLevel: 64,
			milestones: [],
		},
		streak: {
			currentStreak: 6,
			longestStreak: 9,
			activeToday: true,
			sevenDayActivity: [],
		},
		achievements: {
			earnedCount: 2,
			totalCatalogCount: 10,
			recentEarned: [],
		},
		...overrides,
	};
}

describe("Learner Dashboard Selectors", () => {
	it("formats Asia/Dhaka dates and scores without rounding across thresholds", () => {
		assert.equal(formatDashboardHeaderDate("2026-12-26"), "Saturday, 26 Dec");
		assert.equal(formatScoreValue(46), "46");
		assert.equal(formatScoreValue(50.99), "50.99");
		assert.equal(formatScoreValue(42.5), "42.5");
		assert.equal(formatPointsGap(51 - 50.994), "0.01");
		assert.equal(formatPointsGap(51 - 46), "5");
	});

	it("gates optional module fetches by stage and tier to prevent 403/empty requests", () => {
		assert.equal(shouldFetchReadinessForStage("select_track"), false);
		assert.equal(shouldFetchReadinessForStage("diagnostic_ready"), false);
		assert.equal(shouldFetchReadinessForStage("diagnosed"), true);
		assert.equal(shouldFetchReadinessForStage("paid_active"), true);
		assert.equal(shouldFetchSprintForStage("diagnosed"), false);
		assert.equal(shouldFetchSprintForStage("paid_new"), true);
		assert.equal(shouldFetchSprintForStage("paid_expired"), true);
		assert.equal(
			shouldFetchCareerQuestForJourney(makeJourney("diagnosed")),
			false,
		);
		assert.equal(
			shouldFetchCareerQuestForJourney(makeJourney("paid_active")),
			true,
		);
	});

	it("renders active paid learner hero with real in-progress attempt challenge count", () => {
		const journey = makeJourney("paid_active");
		const sprint = makeSprint();
		const careerQuest = makeCareerQuestOverview();
		const attempt: MissionAttempt = {
			id: "attempt-1",
			missionId: "mission-3",
			attemptNumber: 1,
			status: "in_progress",
			currentStage: "challenge",
			currentQuestionIndex: 2,
			version: 3,
			isIndependent: true,
			isScoringEligible: true,
			isEquivalentRetry: false,
			parentAttemptId: null,
			usedHint: false,
			usedWorkedExample: false,
			usedReview: false,
			usedSimplerPractice: false,
			assistanceEvents: [],
			responses: {},
			evaluatedChallengeIds: ["c1", "c2"],
			score: null,
			passed: false,
			xpAwarded: 0,
			xpCapNote: null,
			packId: "pack-1",
			packVersion: "1.0.0",
			contentVersion: "1.0.0",
			startedAt: "2026-12-26T09:00:00.000Z",
			submittedAt: null,
			lastSavedAt: "2026-12-26T09:10:00.000Z",
			evaluation: null,
		};

		const welcome = resolveWelcomeModel({
			journey,
			sprint,
			todayDhakaDate: "2026-12-26",
		});
		assert.equal(welcome.firstName, "Mahdi");
		assert.equal(welcome.subtitle, "14 of 18 activities completed this week.");
		assert.equal(welcome.dateLabel, "Saturday, 26 Dec");

		const hero = resolveHeroBannerModel({
			journey,
			sprint,
			careerQuest,
			activeAttempt: attempt,
		});
		assert.equal(hero.eyebrow, "CONTINUE LEARNING");
		assert.equal(hero.title, "Precision vs. recall");
		assert.equal(hero.metadataLine, "Model evaluation · Challenge 3 of 5");
		assert.equal(hero.ctaLabel, "Continue mission");
		assert.ok(
			hero.ctaHref.includes("/learner/career-quest/missions/mission-3"),
		);
		assert.ok(hero.ctaHref.includes("sprintTaskId=t-3"));

		const today = resolveTodayActivitiesModel({ journey, sprint, careerQuest });
		assert.equal(today.heading, "Today's activities");
		assert.equal(today.summaryLabel, "2 of 4 done");
		assert.equal(today.items.length, 4);
		assert.equal(today.items[0]?.status, "completed");
		assert.equal(today.items[2]?.status, "in_progress");
		assert.equal(today.items[3]?.status, "scheduled");
		assert.equal(today.items[3]?.statusLabel, "8:00 PM");
		assert.equal(today.items[3]?.subtitle, "Room 01");
	});

	it("handles Readiness Overview in 45–15–40 Pre-Mentor, 60–0–40 Pre-Mentor, and Complete 100 modes", () => {
		// 1. 45-15-40 Pre-Mentor (46/60)
		const preMentor45 = resolveReadinessOverviewModel(makeReadiness());
		assert.equal(preMentor45.isCompleteReadiness, false);
		assert.equal(preMentor45.centerScoreDisplay, "46/60");
		assert.equal(preMentor45.centerSubLabel, "Pre-mentor");
		assert.equal(preMentor45.components[0]?.displayValue, "35/45");
		assert.equal(preMentor45.components[1]?.displayValue, "11/15");
		assert.equal(preMentor45.components[2]?.displayValue, "Pending");
		assert.equal(
			preMentor45.nearestUnlock.targetTitle,
			"Professional interviews",
		);
		assert.equal(
			preMentor45.nearestUnlock.remainingSummary,
			"5 more points and 1 checkpoint to go.",
		);

		// 2. 60-0-40 Pre-Peer config with unrounded 50.994 (never rounds to 51!)
		const readiness60 = makeReadiness({
			config: {
				...makeReadiness().config,
				mode: "pre_peer_60_0_40",
				label: "Pre-Peer (60 / 0 / 40)",
				practiceWeight: 60,
				peerWeight: 0,
				mentorWeight: 40,
			},
			scores: {
				...makeReadiness().scores,
				practicePointsUnrounded: 50.994,
				practicePoints: 50.99,
				practiceMaxPoints: 60,
				peerPointsUnrounded: 0,
				peerPoints: 0,
				peerMaxPoints: 0,
				preMentorScoreUnrounded: 50.994,
				preMentorScore: 50.99,
				preMentorMaxPoints: 60,
			},
			gates: {
				...makeReadiness().gates,
				mockInterviewGate: {
					...makeReadiness().gates.mockInterviewGate,
					preMentorScoreUnrounded: 50.994,
					scoreThresholdMet: false,
					checkpointsMet: true,
					requiredCheckpointsPassed: 3,
				},
			},
		});
		const preMentor60 = resolveReadinessOverviewModel(readiness60);
		assert.equal(preMentor60.centerScoreDisplay, "50.99/60");
		assert.equal(preMentor60.components[0]?.displayValue, "50.99/60");
		assert.equal(preMentor60.components[1]?.isUnavailable, true);
		assert.equal(
			preMentor60.nearestUnlock.remainingSummary,
			"0.01 more points to go.",
		);

		// 3. Complete Readiness out of 100 (after >= 3 qualifying mentor interviews)
		const complete = makeReadiness({
			scores: {
				practicePointsUnrounded: 42.19,
				practicePoints: 42.19,
				practiceMaxPoints: 45,
				peerPointsUnrounded: 13.8,
				peerPoints: 13.8,
				peerMaxPoints: 15,
				preMentorScoreUnrounded: 55.99,
				preMentorScore: 55.99,
				preMentorMaxPoints: 60,
				mentorScoreUnrounded: 95,
				mentorScore: 95,
				mentorPointsUnrounded: 38,
				mentorPoints: 38,
				mentorMaxPoints: 40,
				readinessScoreUnrounded: 93.99,
				readinessScore: 93.99,
				readinessMaxPoints: 100,
				isCompleteReadinessScore: true,
			},
			mentor: {
				status: "final",
				mentorScore: 95,
				mentorPoints: 38,
				maxMentorPoints: 40,
				assessmentLevel: "job_ready",
				qualifyingInterviewsCount: 3,
				requiredInterviewsCount: 3,
				validUntil: "2027-06-01T00:00:00.000Z",
				availableInCurrentPhase: false,
			},
			gates: {
				mockInterviewUnlocked: true,
				verifiedJobsUnlocked: false,
				verifiedJobsEverUnlocked: false,
				mockInterviewGate: {
					...makeReadiness().gates.mockInterviewGate,
					unlocked: true,
					scoreThresholdMet: true,
					checkpointsMet: true,
				},
				readinessPassportGate: {
					eligibleForApproval: true,
					requiresHumanApproval: true,
					qualifyingInterviewsCount: 3,
					requiredInterviewsCount: 3,
					hasValidMentorScore: true,
					missingRequirements: [],
				},
				verifiedJobsGate: {
					unlocked: false,
					everUnlocked: false,
					mode: "initial",
					readinessScoreUnrounded: 93.9875,
					applicableThreshold: 95,
					initialThreshold: 95,
					continuedThreshold: 90,
					scoreThresholdMet: false,
					qualifyingInterviewsCount: 3,
					requiredInterviewsCount: 3,
					hasValidMentorScore: true,
					activeSubscriptionRequired: false,
					missingRequirements: ["Reach 95/100 Readiness Score."],
				},
			},
		});
		const fullModel = resolveReadinessOverviewModel(complete);
		assert.equal(fullModel.isCompleteReadiness, true);
		assert.equal(fullModel.centerScoreDisplay, "93.99/100");
		assert.equal(fullModel.centerSubLabel, "Readiness");
		assert.equal(fullModel.components[2]?.displayValue, "38/40");
		assert.equal(fullModel.nearestUnlock.targetTitle, "Verified Jobs");
		assert.ok(fullModel.nearestUnlock.remainingSummary.includes("95/100"));
	});

	it("classifies Weekly Activity Mon–Sun days accurately for completed, today, rest, pause, and future", () => {
		const weekly = resolveWeeklyActivityModel(makeSprint());
		assert.equal(weekly.days.length, 7);
		assert.equal(weekly.currentStreak, 6);
		assert.equal(weekly.hasRestDays, true);
		assert.equal(weekly.hasPausedDays, true);

		assert.equal(weekly.days[0]?.shortDay, "Mon");
		assert.equal(weekly.days[0]?.kind, "completed");
		assert.equal(weekly.days[0]?.completedCount, 2);

		assert.equal(weekly.days[2]?.shortDay, "Wed");
		assert.equal(weekly.days[2]?.kind, "rest");
		assert.equal(weekly.days[2]?.statusLabel, "Rest day");

		assert.equal(weekly.days[3]?.shortDay, "Thu");
		assert.equal(weekly.days[3]?.kind, "paused");
		assert.equal(weekly.days[3]?.statusLabel, "Exam pause");

		assert.equal(weekly.days[5]?.shortDay, "Sat");
		assert.equal(weekly.days[5]?.isToday, true);
		assert.equal(weekly.days[5]?.kind, "today");

		assert.equal(weekly.days[6]?.shortDay, "Sun");
		assert.equal(weekly.days[6]?.isFuture, true);
		assert.equal(weekly.days[6]?.kind, "future");
	});

	it("adapts cleanly across onboarding, diagnostic, diagnosed free, paid_new, rest day, active pause, completed day, and expired states", () => {
		// Onboarding
		const onboardingHero = resolveHeroBannerModel({
			journey: makeJourney("profile"),
			sprint: null,
			careerQuest: null,
			activeAttempt: null,
		});
		assert.equal(onboardingHero.ctaHref, LEARNER_ROUTES.onboardingProfile);

		// Diagnostic in progress
		const diagHero = resolveHeroBannerModel({
			journey: makeJourney("diagnostic_in_progress"),
			sprint: null,
			careerQuest: null,
			activeAttempt: null,
		});
		assert.equal(diagHero.ctaHref, LEARNER_ROUTES.assessment);
		assert.equal(diagHero.metadataLine, "6 of 12 questions answered");

		// Diagnosed free tier
		const diagnosedJourney = makeJourney("diagnosed");
		const diagnosedHero = resolveHeroBannerModel({
			journey: diagnosedJourney,
			sprint: null,
			careerQuest: null,
			activeAttempt: null,
		});
		assert.equal(diagnosedHero.ctaHref, LEARNER_ROUTES.subscription);
		assert.equal(diagnosedHero.secondaryCta?.href, LEARNER_ROUTES.report);

		// First Sprint Setup (paid_new)
		const paidNewHero = resolveHeroBannerModel({
			journey: makeJourney("paid_new"),
			sprint: null,
			careerQuest: null,
			activeAttempt: null,
		});
		assert.equal(paidNewHero.eyebrow, "FIRST SPRINT SETUP");
		assert.equal(paidNewHero.ctaHref, LEARNER_ROUTES.sprint);

		// Active pause today
		const pausedSprint = makeSprint({
			pauseOverview: {
				activePause: {
					id: "pause-1",
					reasonType: "examination",
					reasonLabel: "Examination pause",
					startDate: "2026-12-25",
					endDate: "2026-12-27",
					resumeDate: "2026-12-28",
					calendarDays: 3,
					preparationDays: 2,
					lifecycleState: "active",
					requiresApproval: false,
					reviewRequestId: null,
					note: null,
					resolutionNote: null,
					canResumeEarly: true,
					canCancel: false,
					resumedAt: null,
					createdAt: "2026-12-24T00:00:00.000Z",
				},
				scheduledPauses: [],
				pendingApprovalPauses: [],
				recentPauses: [],
			},
			days: makeSprint().days.map((d) =>
				d.calendarDate === "2026-12-26"
					? {
							...d,
							dayType: "exam_pause",
							pauseStatus: "self_declared",
							dayVisualState: "paused",
							plannedTasks: [],
							completedTasksCount: 0,
							totalTasksCount: 0,
						}
					: d,
			),
		});
		const pausedHero = resolveHeroBannerModel({
			journey: makeJourney("paid_active"),
			sprint: pausedSprint,
			careerQuest: makeCareerQuestOverview(),
			activeAttempt: null,
		});
		assert.equal(pausedHero.variant, "paused");
		assert.equal(pausedHero.ctaHref, LEARNER_ROUTES.sprintPauses);

		// Rest day today
		const restSprint = makeSprint({
			days: makeSprint().days.map((d) =>
				d.calendarDate === "2026-12-26"
					? {
							...d,
							dayType: "rest",
							dayVisualState: "rest",
							plannedTasks: [],
							completedTasksCount: 0,
							totalTasksCount: 0,
						}
					: d,
			),
		});
		const restHero = resolveHeroBannerModel({
			journey: makeJourney("paid_active"),
			sprint: restSprint,
			careerQuest: makeCareerQuestOverview(),
			activeAttempt: null,
		});
		assert.equal(restHero.variant, "rest");

		// All daily activities completed + due reviews
		const doneTodaySprint = makeSprint({
			days: makeSprint().days.map((d) =>
				d.calendarDate === "2026-12-26"
					? {
							...d,
							dayVisualState: "completed",
							completedTasksCount: 2,
							totalTasksCount: 2,
							plannedTasks: d.plannedTasks.slice(0, 2),
						}
					: d,
			),
		});
		const doneHero = resolveHeroBannerModel({
			journey: makeJourney("paid_active"),
			sprint: doneTodaySprint,
			careerQuest: makeCareerQuestOverview({
				continueMission: null,
				reviewQueueSummary: {
					dueCount: 2,
					upcomingCount: 0,
					completedCount: 1,
					weakConceptsCount: 2,
					topDueItems: [],
				},
			}),
			activeAttempt: null,
		});
		assert.equal(doneHero.variant, "completed");
		assert.equal(doneHero.eyebrow, "DAILY TARGET COMPLETE");
		assert.equal(doneHero.ctaHref, LEARNER_ROUTES.careerQuestReview);

		// Expired pass
		const expiredJourney = makeJourney("paid_expired");
		const expiredHero = resolveHeroBannerModel({
			journey: expiredJourney,
			sprint: null,
			careerQuest: null,
			activeAttempt: null,
		});
		assert.equal(expiredHero.variant, "expired");
		assert.equal(expiredHero.ctaHref, LEARNER_ROUTES.subscription);
		const expiredToday = resolveTodayActivitiesModel({
			journey: expiredJourney,
			sprint: null,
			careerQuest: null,
		});
		assert.equal(expiredToday.heading, "Preserved records");
	});
});

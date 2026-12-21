export type UserRole = "learner" | "mentor" | "platform_admin" | "recruiter";
export type UserStatus = "pending_invite" | "active" | "suspended" | "deleted";

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  mustChangePassword?: boolean;
  emailVerifiedAt?: string | null;
  mentorProfile?: {
    screeningStatus: string;
    calibrationStatus: string;
    calibrationScore?: number;
    expertiseTrackIds: string[];
    credentialsSummary?: string;
  } | null;
}

export interface ApiErrorDetail {
  path?: string;
  message: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data?: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
  };
  error?: {
    code: string;
    details?: ApiErrorDetail[];
  };
}

export interface SkillNode {
  id: string;
  nodeType: "skill" | "topic" | "concept";
  parentId: string | null;
  slug: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isMustHave: boolean;
  isCheckpointRequired: boolean;
  weight: number;
}

export interface CareerTrackSummary {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  isActive: boolean;
  skillNodesCount?: number;
  skillNodes?: SkillNode[];
}

export interface PassPlanResponse {
  threeMonthPass: {
    durationDays: number;
    pricePoisha: number;
    currency: string;
    maxProInterviewsTotal: number;
    maxProInterviewsPerWeek: number;
    interviewDurationMinutes: number;
    refundCutoffCompletedProInterviews: number;
  };
}

export interface LoginResult {
  user: AuthUser;
  accessToken?: string;
}

export type PreferredPace = "relaxed" | "standard" | "intensive";

export interface IntakeProfile {
  targetRole?: string;
  weeklyStudyDays: number;
  preferredPace: PreferredPace;
  selfReportedSkills: string[];
  goals?: string;
}

export interface CvAsset {
  cloudinaryPublicId: string;
  url: string;
  fileName: string;
  uploadedAt: string;
  expiresAt: string;
}

export interface SkillMapEntry {
  status:
    | "not_assessed"
    | "needs_improvement"
    | "developing"
    | "proficient"
    | "mastered";
  masteryScore: number;
  bestScore: number;
  freshnessFactor: number;
  lastPracticedAt?: string;
  checkpointPassed: boolean;
}

export interface Enrollment {
  id: string;
  userId: string;
  careerTrackId: string;
  batchId: string | null;
  accessTier: "free" | "paid_pass";
  passStartedAt: string | null;
  passExpiresAt: string | null;
  status: "active" | "expired" | "completed";
  intakeProfile: IntakeProfile;
  preMentorScore: string;
  mentorScore: string | null;
  readinessScore: string;
  mockInterviewUnlocked: boolean;
  verifiedJobsUnlocked: boolean;
  xpTotal: number;
  practiceCredits: number;
  currentStreak: number;
  longestStreak: number;
  skillMap: Record<string, SkillMapEntry>;
  cvAsset?: CvAsset | null;
}

export interface DiagnosticChallenge {
  id: string;
  challengeType: string;
  prompt: string;
  options?: string[];
  maxPoints: number;
}

export interface DiagnosticAttempt {
  id: string;
  status: "in_progress" | "submitted" | "evaluated";
  currentStage: "brief" | "challenge" | "review";
  responses: Record<string, string>;
  score: string | null;
  startedAt: string;
  submittedAt: string | null;
}

export interface DiagnosticStatusResponse {
  status: "not_started" | "in_progress" | "evaluated";
  cvAsset: CvAsset | null;
  attempt: DiagnosticAttempt | null;
  mission?: {
    id: string;
    title: string;
    content: {
      missionBrief: string;
      challenges: DiagnosticChallenge[];
    };
  } | null;
}

export interface DiagnosticReportResponse {
  attemptId: string;
  score: number;
  strength: string;
  improvementPoint: string;
  referenceExplanation: string;
  recommendedAction?: string;
  skillGapReport: {
    strengths: string[];
    weakConcepts: string[];
    missingKnowledge: string[];
    communicationNotes: string[];
    recommendedPriorities: string[];
    skillSeedScores: Record<string, number>;
  };
}

export interface ReadinessBreakdownResponse {
  enrollmentId: string;
  readinessScore: number;
  preMentorScore: number;
  mentorScore: number | null;
  gates: {
    mockInterviewUnlocked: boolean;
    verifiedJobsUnlocked: boolean;
    mockInterviewMinPreMentorScore?: number;
    verifiedJobsInitialReadinessScore?: number;
  };
  components?: {
    practiceScore: number;
    peerScore: number;
    mentorScore: number | null;
  };
}

export interface AiUsageResponse {
  dailyUsed: number;
  dailyLimit: number;
  hourlyUsed: number;
  hourlyLimit: number;
}

export interface PlannedTaskItem {
  taskId: string;
  taskType:
    | "quest_mission"
    | "chapter_checkpoint"
    | "daily_quest"
    | "targeted_review"
    | "peer_interview"
    | "mentor_interview";
  title: string;
  referenceId?: string;
  completed?: boolean;
  estimatedMinutes?: number;
}

export interface SprintDayView {
  id: string | null;
  calendarDate: string;
  dayOfWeek: number;
  dayName: string;
  sprintWeekNumber: number;
  dayType:
    | "study"
    | "rest"
    | "exam_pause"
    | "holiday_pause"
    | "extended_pause";
  pauseStatus: "none" | "self_declared" | "pending_admin" | "approved" | "rejected";
  plannedTasks: PlannedTaskItem[];
  completedTasksCount: number;
  totalTasksCount: number;
  focusedMinutes: number;
  isActiveDay: boolean;
  persisted: boolean;
}

export interface PauseQuotaSummary {
  config: {
    version: number;
    limits: {
      maxSelfDeclaredRestDaysPerWeek: number;
      maxSelfDeclaredExamPauseDaysPerPass: number;
      maxSelfDeclaredHolidayPauseDaysPerPass: number;
      requireAdminApprovalAboveDays: number;
    };
  };
  passWindow: {
    passStartDate: string | null;
    passExpiryDate: string | null;
    hasActivePaidPass: boolean;
    pausesExtendPassExpiry: false;
  };
  currentWeek: {
    weekStartDate: string;
    weekEndDate: string;
    selfDeclaredRestDaysUsed: number;
    selfDeclaredRestDaysRemaining: number;
  };
  currentPass: {
    selfDeclaredExamPauseDaysUsed: number;
    selfDeclaredExamPauseDaysRemaining: number;
    selfDeclaredHolidayPauseDaysUsed: number;
    selfDeclaredHolidayPauseDaysRemaining: number;
    approvedExtendedPauseDaysUsed: number;
    pendingExtendedPauseDaysCount: number;
  };
  upcomingAndActivePauses: Array<{
    calendarDate: string;
    dayType: SprintDayView["dayType"];
    pauseStatus: SprintDayView["pauseStatus"];
  }>;
}

export interface SprintWeekResponse {
  enrollmentId: string;
  careerTrackId: string;
  timezone: "Asia/Dhaka";
  week: {
    sprintWeekNumber: number;
    weekStartDate: string;
    weekEndDate: string;
    isCurrentWeek: boolean;
  };
  schedulePreferences: {
    weeklyStudyDays: number;
    preferredPace: PreferredPace;
    targetRole: string | null;
    goals: string | null;
  };
  accessState: {
    accessTier: "free" | "paid_pass";
    status: "active" | "expired" | "completed";
    hasActivePaidPass: boolean;
    passExpiresAt: string | null;
    mockInterviewUnlocked: boolean;
  };
  streak: {
    currentStreak: number;
    longestStreak: number;
    activeToday: boolean;
  };
  activeDayMinMinutes: number;
  metrics: {
    totalDays: number;
    plannedDaysCount: number;
    activeDaysCount: number;
    totalFocusedMinutes: number;
    totalTasksCount: number;
    completedTasksCount: number;
    taskCompletionRatePercent: number;
  };
  days: SprintDayView[];
  pauseQuotas: PauseQuotaSummary;
}

export interface ExtendedPauseRequest {
  id: string;
  status: "open" | "in_review" | "approved" | "changes_requested" | "rejected" | "resolved";
  reason: string;
  resolutionNote?: string | null;
  createdAt: string;
  payload?: {
    startDate?: string;
    endDate?: string;
    pauseCategory?: string;
  };
}

export interface ProgressSkillMapResponse {
  enrollmentId: string;
  careerTrackId: string;
  skillMap: Record<string, SkillMapEntry>;
  xpTotal?: number;
}

export interface QuestMissionItem {
  id: string;
  missionType: "standard" | "chapter_checkpoint" | "daily_quest" | "review";
  difficulty: "beginner" | "intermediate" | "advanced";
  title: string;
  skillNodeName: string;
  contentVersion: string;
  maxXp: number;
  questDate?: string;
  content: {
    missionBrief: string;
    discoverStage?: {
      definition: string;
      keyPrinciples: string[];
      terminology: string[];
      example?: string;
      commonMisconceptions: string[];
      whenUsed?: string;
    };
    challenges: Array<{
      id: string;
      challengeType: string;
      prompt: string;
      options?: string[];
      hint?: string;
      workedExample?: string;
      retryVariantPrompt?: string;
      maxPoints: number;
    }>;
  };
}

export type LedgerEventType =
  | "diagnostic"
  | "quest_mission"
  | "chapter_checkpoint"
  | "daily_quest"
  | "active_day"
  | "peer_scorecard"
  | "mentor_scorecard"
  | "scorecard_correction"
  | "freshness_decay"
  | "freshness_restore";

export interface ScoreLedgerItem {
  id: string;
  eventType: LedgerEventType;
  normalizedScore: string;
  pointsDelta: string;
  skillNodeId: string | null;
  correctsEntryId: string | null;
  createdAt: string;
  evidence?: {
    summary?: string;
    packVersion?: string;
  };
}

export type PaymentProvider = "sslcommerz" | "bkash" | "nagad" | "card" | "sandbox";

export interface PaymentRecord {
  id: string;
  enrollmentId: string;
  provider: PaymentProvider;
  paymentType: string;
  status: string;
  amountPoisha: number;
  currency: string;
  createdAt: string;
}

export interface EnrollmentSubscriptionStatus {
  enrollmentId: string;
  accessTier: "free" | "paid_pass";
  passStartedAt: string | null;
  passExpiresAt: string | null;
  completedProInterviewsCount?: number;
  refundEligible?: boolean;
  scoresPreservedAfterExpiry?: boolean;
}





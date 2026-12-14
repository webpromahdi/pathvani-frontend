import type { CareerTrackSummary } from "@/types/career-track"
import type { DiagnosticStatusSummary } from "@/types/diagnostic"
import type { Enrollment } from "@/types/enrollment"

export interface LearnerPersonalInfo {
  phone?: string
  city?: string
}

export interface Learner {
  id: string
  fullName: string
  email: string
  emailVerified: boolean
  provider: "password" | "google"
  personal: LearnerPersonalInfo
}

export type LearnerStage =
  | "select_track"
  | "profile"
  | "cv"
  | "diagnostic_ready"
  | "diagnostic_in_progress"
  | "diagnosed"
  | "paid_active"

export interface SprintTaskPreview {
  id: string
  title: string
  kind: "quest_mission" | "review" | "daily_quest" | "checkpoint"
  skill: string
  estimatedMinutes: number
  completed: boolean
}

export interface UpcomingActivityPreview {
  id: string
  title: string
  detail: string
  when: string
}

/** Paid-learner progress evidence. Present only when mock scoring evidence exists. */
export interface LearnerProgress {
  sprintWeek: number
  xp: number
  currentStreakDays: number
  preMentorScore: { value: number; max: 60; evidence: string } | null
  /** Final Readiness Score stays null until required professional assessments are completed. */
  readinessScore: null
  todaysSprint: SprintTaskPreview[]
  upcoming: UpcomingActivityPreview[]
}

export interface LearnerJourney {
  learner: Learner
  stage: LearnerStage
  enrollment: Enrollment | null
  careerTrack: CareerTrackSummary | null
  diagnostic: DiagnosticStatusSummary
  progress: LearnerProgress | null
}

export type LearnerScenario = "new" | "onboarding" | "assessing" | "diagnosed_free" | "paid"

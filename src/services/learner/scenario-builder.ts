import { careerTracks } from "@/data/mocks/career-tracks"
import { diagnosticAssessments } from "@/data/mocks/diagnostics/assessments"
import { draftScenarioAnsweredCount, sampleResponses } from "@/data/mocks/diagnostics/sample-responses"
import { PASS_DURATION_DAYS } from "@/data/mocks/learner-scenarios"
import { cvUploadConfig } from "@/lib/learner-config"
import { generateSkillGapReport } from "@/services/learner/report-generator"
import type { ResponseMap } from "@/types/assessment"
import type { DiagnosticAttempt, SkillGapReport } from "@/types/diagnostic"
import type { CvUploadMetadata, Enrollment, IntakeProfile } from "@/types/enrollment"
import type { LearnerProgress, LearnerScenario } from "@/types/learner"
import type { LearnerRecord } from "@/services/learner/learner-store"

const DAY = 24 * 60 * 60 * 1000
const daysAgo = (days: number) => new Date(Date.now() - days * DAY).toISOString()

const sampleIntake: IntakeProfile = {
  educationLevel: "bachelors",
  institution: "Sample University",
  fieldOfStudy: "Computer Science and Engineering",
  currentStatus: "recent_graduate",
  technicalSkills: ["Git", "Problem solving"],
  previousTraining: "Completed an online web development course.",
  experience: "Built two personal projects as part of coursework.",
  weeklyHours: "10_15",
  preferredSchedule: "weekday_evenings",
  preparationPreferences: ["Hands-on coding practice", "Interview-style questions"],
}

export function cvExpiry(uploadedAt: string) {
  return cvUploadConfig.retentionDays === null
    ? null
    : new Date(new Date(uploadedAt).getTime() + cvUploadConfig.retentionDays * DAY).toISOString()
}

function sampleCv(uploadedAt: string): CvUploadMetadata {
  return {
    fileName: "sample-cv.pdf",
    fileSize: 248_000,
    mimeType: "application/pdf",
    uploadedAt,
    expiresAt: cvExpiry(uploadedAt),
  }
}

export function createEnrollment(learnerId: string, careerTrackSlug: string, at: string): Enrollment {
  return {
    id: `enr_${learnerId}_${careerTrackSlug}`,
    learnerId,
    careerTrackSlug,
    accessTier: "free",
    status: "active",
    enrolledAt: at,
    onboarding: { careerTrackSelectedAt: at, profileCompletedAt: null, cvUploadedAt: null },
    intakeProfile: null,
    intakeDraft: null,
    cv: null,
    passStartedAt: null,
    passExpiresAt: null,
  }
}

function sampleResponseMap(slug: string, limit?: number): ResponseMap {
  const entries = Object.entries(sampleResponses[slug] ?? {}).slice(0, limit)
  const at = daysAgo(1)
  return Object.fromEntries(
    entries.map(([questionId, value]) => [
      questionId,
      value.optionId
        ? { questionId, type: "single_choice" as const, optionId: value.optionId, updatedAt: at }
        : { questionId, type: "text" as const, text: value.text ?? "", updatedAt: at },
    ]),
  )
}

function buildProgress(report: SkillGapReport): LearnerProgress {
  const [first, second, third] = report.priorities
  const skillOf = (id?: string) => report.skills.find((skill) => skill.skillId === id)?.skillName ?? "Core skills"
  return {
    sprintWeek: 2,
    xp: 420,
    currentStreakDays: 4,
    preMentorScore: {
      value: 34,
      max: 60,
      evidence: "Estimated from 6 independent Quest Missions and 9 active days. Peer interview evidence is still pending.",
    },
    readinessScore: null,
    todaysSprint: [
      { id: "t1", title: `Quest Mission: ${first?.title ?? "Core concepts"}`, kind: "quest_mission", skill: skillOf(first?.skillId), estimatedMinutes: 25, completed: true },
      { id: "t2", title: `Targeted review: ${second?.title ?? "Recent mistakes"}`, kind: "review", skill: skillOf(second?.skillId), estimatedMinutes: 15, completed: false },
      { id: "t3", title: "Daily Quest", kind: "daily_quest", skill: "Mixed", estimatedMinutes: 10, completed: false },
      { id: "t4", title: `Quest Mission: ${third?.title ?? "Applied practice"}`, kind: "quest_mission", skill: skillOf(third?.skillId), estimatedMinutes: 30, completed: false },
    ],
    upcoming: [
      { id: "u1", title: "Chapter Checkpoint", detail: `${skillOf(first?.skillId)} fundamentals`, when: "Thursday" },
      { id: "u2", title: "Peer Mock Interview", detail: "Available after your first Squad assignment", when: "Week 3" },
    ],
  }
}

/** Builds an internally consistent learner record for a scenario. Never mixes contradictory states. */
export function buildScenarioRecord(scenario: LearnerScenario, learnerId: string, careerTrackSlug: string): LearnerRecord {
  const record: LearnerRecord = {
    personal: {},
    enrollment: null,
    attempt: null,
    report: null,
    progress: null,
    devFlags: { failNextSubmission: false },
  }
  if (scenario === "new") return record

  const enrollment = createEnrollment(learnerId, careerTrackSlug, daysAgo(12))
  record.enrollment = enrollment
  if (scenario === "onboarding") {
    enrollment.intakeDraft = {
      educationLevel: sampleIntake.educationLevel,
      fieldOfStudy: sampleIntake.fieldOfStudy,
      currentStatus: sampleIntake.currentStatus,
    }
    return record
  }

  enrollment.intakeProfile = sampleIntake
  enrollment.onboarding.profileCompletedAt = daysAgo(12)
  enrollment.cv = sampleCv(daysAgo(11))
  enrollment.onboarding.cvUploadedAt = daysAgo(11)

  const assessment = diagnosticAssessments.find((item) => item.careerTrackSlug === careerTrackSlug)
  const track = careerTracks.find((item) => item.slug === careerTrackSlug)
  if (!assessment || !track) return record

  const attempt: DiagnosticAttempt = {
    id: `att_${learnerId}`,
    enrollmentId: enrollment.id,
    assessmentId: assessment.id,
    assessmentVersion: assessment.version,
    status: "draft",
    responses: sampleResponseMap(careerTrackSlug, scenario === "assessing" ? draftScenarioAnsweredCount : undefined),
    currentIndex: scenario === "assessing" ? draftScenarioAnsweredCount : 0,
    startedAt: daysAgo(10),
    lastSavedAt: daysAgo(1),
    submittedAt: null,
  }
  record.attempt = attempt
  if (scenario === "assessing") return record

  const completedAt = daysAgo(10)
  attempt.status = "submitted"
  attempt.submittedAt = completedAt
  attempt.currentIndex = assessment.questions.length - 1
  record.report = generateSkillGapReport(track, assessment, attempt, completedAt)
  if (scenario === "diagnosed_free") return record

  enrollment.accessTier = "paid_pass"
  enrollment.passStartedAt = daysAgo(9)
  enrollment.passExpiresAt = new Date(Date.now() + (PASS_DURATION_DAYS - 9) * DAY).toISOString()
  record.progress = buildProgress(record.report)
  return record
}

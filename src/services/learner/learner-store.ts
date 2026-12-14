import { seededLearnerScenarios } from "@/data/mocks/learner-scenarios"
import { mockPersistence } from "@/lib/storage"
import { authService } from "@/services/auth-service"
import { apiFail } from "@/services/api-client"
import { buildScenarioRecord } from "@/services/learner/scenario-builder"
import type { DiagnosticAttempt, SkillGapReport } from "@/types/diagnostic"
import type { Enrollment } from "@/types/enrollment"
import type { LearnerPersonalInfo, LearnerProgress } from "@/types/learner"

/*
 * MOCK ONLY. Per-learner records keyed by account id so demo accounts never share data.
 * The learner id always comes from the active session, mirroring server-side derivation.
 */

export interface LearnerRecord {
  personal: LearnerPersonalInfo
  enrollment: Enrollment | null
  attempt: DiagnosticAttempt | null
  report: SkillGapReport | null
  progress: LearnerProgress | null
  devFlags: { failNextSubmission: boolean }
}

const keyFor = (learnerId: string) => `pathvani.mock.v1.learner.${learnerId}`

export function emptyLearnerRecord(): LearnerRecord {
  return { personal: {}, enrollment: null, attempt: null, report: null, progress: null, devFlags: { failNextSubmission: false } }
}

export function requireLearnerSession() {
  const session = authService.getSession()
  if (!session) apiFail("UNAUTHENTICATED", "Your session has ended. Log in again.")
  if (session.user.role !== "learner") apiFail("FORBIDDEN", "This area is available to learner accounts only.")
  return session.user
}

export const learnerStore = {
  read(learnerId: string): LearnerRecord {
    const stored = mockPersistence.get<LearnerRecord>(keyFor(learnerId))
    if (stored) return stored
    const seed = seededLearnerScenarios[learnerId]
    const record = seed ? buildScenarioRecord(seed.scenario, learnerId, seed.careerTrackSlug) : emptyLearnerRecord()
    mockPersistence.set(keyFor(learnerId), record)
    return record
  },
  write(learnerId: string, record: LearnerRecord) {
    mockPersistence.set(keyFor(learnerId), record)
    return record
  },
  update(learnerId: string, change: (record: LearnerRecord) => LearnerRecord) {
    return this.write(learnerId, change(this.read(learnerId)))
  },
}

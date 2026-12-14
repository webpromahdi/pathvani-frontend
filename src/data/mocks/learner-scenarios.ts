import type { LearnerScenario } from "@/types/learner"

/** Seeded journey state for demo learner accounts. Each account keeps its own isolated record. */
export const seededLearnerScenarios: Record<string, { scenario: LearnerScenario; careerTrackSlug: string }> = {
  usr_learner: { scenario: "new", careerTrackSlug: "frontend-developer" },
  usr_learner_onboarding: { scenario: "onboarding", careerTrackSlug: "backend-developer" },
  usr_learner_assessing: { scenario: "assessing", careerTrackSlug: "backend-developer" },
  usr_learner_diagnosed: { scenario: "diagnosed_free", careerTrackSlug: "frontend-developer" },
  usr_learner_paid: { scenario: "paid", careerTrackSlug: "frontend-developer" },
}

export const scenarioDescriptions: Record<LearnerScenario, { label: string; description: string }> = {
  new: { label: "Newly registered", description: "No Career Track selected yet." },
  onboarding: { label: "Onboarding in progress", description: "Career Track selected; profile partly filled." },
  assessing: { label: "Assessment in progress", description: "Onboarding complete; diagnostic draft saved." },
  diagnosed_free: { label: "Diagnosed · Free plan", description: "Diagnostic submitted; Skill-Gap Report available." },
  paid: { label: "3-Month Pass preview", description: "Diagnosed learner with an active pass and practice evidence." },
}

export const PASS_DURATION_DAYS = 90

import { diagnosticRubrics, type QuestionRubric } from "@/data/mocks/diagnostics/rubrics"
import { notAssessedSkills, skillRelevance } from "@/data/mocks/diagnostics/skill-guidance"
import type { CareerTrack } from "@/types/career-track"
import type { AssessmentResponse } from "@/types/assessment"
import type {
  ConceptAssessment,
  DiagnosticAssessment,
  DiagnosticAttempt,
  PreparationRecommendation,
  ProficiencyLevel,
  SkillAssessment,
  SkillGapReport,
} from "@/types/diagnostic"

/*
 * MOCK EVALUATION. Deterministic rules that stand in for the AI Gateway's
 * Skill-Gap Report. The same answers always produce the same report.
 * The diagnostic never awards "mastered": mastery requires practice evidence.
 */

interface QuestionOutcome {
  questionId: string
  skillId: string
  topic: string
  concept: string
  advice: string
  answered: boolean
  score: number
  kind: QuestionRubric["kind"]
  missingIdeas: string[]
  words: number
  minWords: number
  hasExample: boolean
}

const EXAMPLE_PATTERN = /(for example|e\.g\.|such as|for instance|like a|\(\)|=>|\[|\{)/i

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length

export function levelFromScore(score: number): Exclude<ProficiencyLevel, "not_assessed" | "mastered"> {
  if (score >= 0.7) return "proficient"
  if (score >= 0.4) return "developing"
  return "needs_improvement"
}

function evaluate(questionId: string, skillId: string, topic: string, minWords: number, response?: AssessmentResponse): QuestionOutcome {
  const rubric = diagnosticRubrics[questionId]
  const base = {
    questionId,
    skillId,
    topic,
    concept: rubric.concept,
    advice: rubric.advice,
    kind: rubric.kind,
    minWords,
    missingIdeas: [] as string[],
    words: 0,
    hasExample: false,
  }

  if (rubric.kind === "choice") {
    const answered = response?.type === "single_choice"
    const correct = answered && response.optionId === rubric.correctOptionId
    return { ...base, answered, score: correct ? 1 : 0 }
  }

  const text = response?.type === "text" ? response.text.trim() : ""
  if (!text) return { ...base, answered: false, score: 0, missingIdeas: rubric.keyIdeas.map((idea) => idea.label) }

  const lower = text.toLowerCase()
  const matched = rubric.keyIdeas.filter((idea) => idea.terms.some((term) => lower.includes(term)))
  const words = countWords(text)
  const coverage = matched.length / rubric.keyIdeas.length
  const lengthFactor = words >= minWords ? 1 : words >= minWords / 2 ? 0.85 : 0.65
  return {
    ...base,
    answered: true,
    score: Math.min(1, coverage * 1.1) * lengthFactor,
    missingIdeas: rubric.keyIdeas.filter((idea) => !matched.includes(idea)).map((idea) => idea.label),
    words,
    hasExample: EXAMPLE_PATTERN.test(text),
  }
}

function conceptNote(outcome: QuestionOutcome): string {
  if (!outcome.answered) return "No response submitted, so this concept was not assessed."
  if (outcome.kind === "choice") {
    return outcome.score === 1 ? "Answered correctly." : "The selected answer was incorrect."
  }
  if (outcome.missingIdeas.length === 0) return "Covered the key ideas clearly."
  return `Did not address ${outcome.missingIdeas.slice(0, 2).join(" or ")}.`
}

function buildRecommendation(outcome: QuestionOutcome, skillName: string): PreparationRecommendation {
  const whatToImprove =
    outcome.kind === "choice"
      ? `Your ${outcome.topic} answer suggests more practice is needed on ${outcome.concept.toLowerCase()}.`
      : `Your explanation of ${outcome.concept.toLowerCase()} did not cover ${outcome.missingIdeas.slice(0, 2).join(" or ") || "the reasoning behind it"}.`
  return {
    id: `rec-${outcome.questionId}`,
    skillId: outcome.skillId,
    title: `${outcome.concept} (${skillName})`,
    whatToImprove,
    whyItMatters: skillRelevance[outcome.skillId] ?? "This skill is expected in technical interviews for this role.",
    practiceNext: outcome.advice,
  }
}

export function generateSkillGapReport(
  track: CareerTrack,
  assessment: DiagnosticAssessment,
  attempt: DiagnosticAttempt,
  completedAt: string,
): SkillGapReport {
  const outcomes = assessment.questions.map((question) =>
    evaluate(
      question.id,
      question.skillId,
      question.topic,
      question.response.type === "text" ? (question.response.minWords ?? 20) : 0,
      attempt.responses[question.id],
    ),
  )
  const skillName = (id: string) => track.curriculum.find((group) => group.id === id)?.skill ?? id

  const skills: SkillAssessment[] = assessment.skillCategories.map((category) => {
    const own = outcomes.filter((outcome) => outcome.skillId === category.id)
    const answered = own.filter((outcome) => outcome.answered)
    const concepts: ConceptAssessment[] = own.map((outcome) => ({
      concept: outcome.concept,
      topic: outcome.topic,
      proficiency: outcome.answered ? levelFromScore(outcome.score) : "not_assessed",
      note: conceptNote(outcome),
    }))
    if (answered.length === 0) {
      return {
        skillId: category.id,
        skillName: skillName(category.id),
        estimate: null,
        proficiency: "not_assessed",
        strengths: [],
        improvementAreas: ["No responses were submitted for this skill."],
        concepts,
      }
    }
    const average = answered.reduce((sum, outcome) => sum + outcome.score, 0) / answered.length
    return {
      skillId: category.id,
      skillName: skillName(category.id),
      estimate: Math.round(average * 100),
      proficiency: levelFromScore(average),
      strengths: answered.filter((o) => o.score >= 0.7).map((o) => `Sound understanding of ${o.concept.toLowerCase()}.`),
      improvementAreas: own.filter((o) => !o.answered || o.score < 0.7).map((o) => `${o.concept}: ${o.advice}`),
      concepts,
    }
  })

  const excluded = notAssessedSkills[track.slug]
  const excludedGroup = excluded ? track.curriculum.find((group) => group.id === excluded.skillId) : undefined
  if (excluded && excludedGroup) {
    skills.push({
      skillId: excludedGroup.id,
      skillName: excludedGroup.skill,
      estimate: null,
      proficiency: "not_assessed",
      strengths: [],
      improvementAreas: [excluded.note],
      concepts: excludedGroup.topics.map((topic) => ({
        concept: topic.title,
        topic: topic.title,
        proficiency: "not_assessed",
        note: "Assessed during preparation.",
      })),
    })
  }

  const answered = outcomes.filter((outcome) => outcome.answered)
  const written = answered.filter((outcome) => outcome.kind === "text")
  const strengths = answered
    .filter((outcome) => outcome.score >= 0.7)
    .slice(0, 4)
    .map((outcome) => `${skillName(outcome.skillId)}: ${conceptNote(outcome) === "Answered correctly." ? "correctly identified" : "clearly explained"} ${outcome.concept.toLowerCase()}.`)
  const weakConcepts = answered
    .filter((outcome) => outcome.score < 0.4)
    .map((outcome) => `${outcome.concept} (${outcome.topic})`)
  const missingKnowledge = [
    ...written
      .filter((outcome) => outcome.missingIdeas.length > 0)
      .map((outcome) => `${outcome.concept}: ${outcome.missingIdeas.slice(0, 2).join("; ")}.`),
    ...outcomes.filter((outcome) => !outcome.answered).map((outcome) => `${outcome.concept}: no response submitted.`),
  ].slice(0, 5)

  const communication: string[] = []
  if (written.length === 0) {
    communication.push("No written responses were submitted, so written communication could not be assessed.")
  } else {
    const averageWords = Math.round(written.reduce((sum, outcome) => sum + outcome.words, 0) / written.length)
    communication.push(
      averageWords < 25
        ? `Written explanations averaged ${averageWords} words. Expanding answers with the reasoning behind each conclusion would make your understanding easier for an interviewer to follow.`
        : `Written explanations were developed, averaging ${averageWords} words per answer.`,
    )
    if (written.some((outcome) => outcome.words < outcome.minWords / 2)) {
      communication.push("Some answers stated a conclusion without explaining how you reached it. Try a claim, reasoning, example structure.")
    }
    if (written.filter((outcome) => outcome.hasExample).length < Math.ceil(written.length / 2)) {
      communication.push("Few answers included a concrete example. Anchoring an explanation in a specific case strengthens technical communication.")
    }
  }

  const recommendations = answered
    .filter((outcome) => outcome.score < 0.7)
    .sort((a, b) => a.score - b.score)
    .slice(0, 4)
    .map((outcome) => buildRecommendation(outcome, skillName(outcome.skillId)))
  if (recommendations.length < 3 && excludedGroup) {
    recommendations.push({
      id: `rec-baseline-${excludedGroup.id}`,
      skillId: excludedGroup.id,
      title: `Establish a baseline in ${excludedGroup.skill}`,
      whatToImprove: `${excludedGroup.skill} was not covered by the diagnostic, so your level is still unknown.`,
      whyItMatters: skillRelevance[excludedGroup.id] ?? "",
      practiceNext: `Start with introductory ${excludedGroup.skill.toLowerCase()} practice so this skill can be assessed.`,
    })
  }
  for (const outcome of outcomes.filter((o) => !o.answered)) {
    if (recommendations.length >= 3) break
    recommendations.push(buildRecommendation(outcome, skillName(outcome.skillId)))
  }

  const assessed = skills.filter((skill) => skill.estimate !== null).sort((a, b) => (b.estimate ?? 0) - (a.estimate ?? 0))
  const strongest = assessed[0]
  const weakest = assessed[assessed.length - 1]
  const summary =
    strongest && weakest && strongest !== weakest
      ? `Your diagnostic suggests ${strongest.skillName} is your strongest area so far, while ${weakest.skillName} needs the most attention. You answered ${answered.length} of ${outcomes.length} questions.`
      : `You answered ${answered.length} of ${outcomes.length} questions. The priorities below show where to focus first.`

  return {
    id: `rep-${attempt.id}`,
    attemptId: attempt.id,
    enrollmentId: attempt.enrollmentId,
    careerTrackSlug: track.slug,
    completedAt,
    generatedAt: completedAt,
    status: "initial_estimate",
    generator: "mock_deterministic",
    summary,
    skills,
    strengths,
    weakConcepts,
    missingKnowledge,
    communication,
    priorities: recommendations.slice(0, 5),
  }
}

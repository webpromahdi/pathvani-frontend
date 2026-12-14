"use client"

import { useQuery } from "@tanstack/react-query"
import { useSession } from "@/features/auth/hooks/use-session"
import { unwrap } from "@/services/api-client"
import { diagnosticService } from "@/services/learner/diagnostic-service"
import { learnerService } from "@/services/learner/learner-service"

/** Query keys are scoped by learner id so cached data never leaks between mock accounts. */
export const learnerKeys = {
  all: (learnerId: string) => ["learner", learnerId] as const,
  journey: (learnerId: string) => ["learner", learnerId, "journey"] as const,
  diagnostic: (learnerId: string) => ["learner", learnerId, "diagnostic"] as const,
  report: (learnerId: string) => ["learner", learnerId, "report"] as const,
}

export function useLearnerId() {
  return useSession().user?.id ?? "anonymous"
}

export function useLearnerJourney() {
  const learnerId = useLearnerId()
  return useQuery({
    queryKey: learnerKeys.journey(learnerId),
    queryFn: () => unwrap(learnerService.getJourney()),
    staleTime: 30_000,
  })
}

export function useDiagnosticSession(enabled = true) {
  const learnerId = useLearnerId()
  return useQuery({
    queryKey: learnerKeys.diagnostic(learnerId),
    queryFn: () => unwrap(diagnosticService.getSession()),
    enabled,
    staleTime: Infinity,
  })
}

export function useSkillGapReport(enabled = true) {
  const learnerId = useLearnerId()
  return useQuery({
    queryKey: learnerKeys.report(learnerId),
    queryFn: () => unwrap(diagnosticService.getReport()),
    enabled,
    retry: false,
  })
}

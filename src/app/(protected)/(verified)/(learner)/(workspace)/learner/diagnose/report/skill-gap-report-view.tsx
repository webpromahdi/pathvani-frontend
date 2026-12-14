"use client"

import type { ReactNode } from "react"
import { ArrowRightIcon, CalendarIcon, InfoIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import ClientRedirect from "@/components/shared/ClientRedirect"
import { ErrorState, LoadingState } from "@/components/shared/QueryState"
import WorkspacePageHeader from "@/components/shared/workspace/WorkspacePageHeader"
import PrototypeNote from "@/features/auth/components/PrototypeNote"
import PriorityList from "@/features/diagnose/components/PriorityList"
import SkillBreakdown from "@/features/diagnose/components/SkillBreakdown"
import SkillSummaryChart from "@/features/diagnose/components/SkillSummaryChart"
import StrengthsAndGaps from "@/features/diagnose/components/StrengthsAndGaps"
import { useLearnerJourney, useSkillGapReport } from "@/features/learner/hooks/use-learner-queries"
import { LEARNER_ROUTES, ROUTES } from "@/lib/routes"

function ReportSection({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-24 flex-col gap-6 border-t pt-10">
      <div className="flex flex-col gap-1">
        <p className="font-mono text-xs text-highlight-strong">{eyebrow}</p>
        <h2 id={`${id}-title`} className="text-2xl font-semibold text-foreground">
          {title}
        </h2>
      </div>
      {children}
    </section>
  )
}

export default function SkillGapReportView() {
  const journey = useLearnerJourney()
  const submitted = journey.data?.diagnostic.status === "submitted"
  const report = useSkillGapReport(submitted)

  if (journey.isPending || (submitted && report.isPending)) return <LoadingState label="Loading your report" />
  if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />
  if (!submitted) return <ClientRedirect to={LEARNER_ROUTES.diagnose} />
  if (report.isError || !report.data) return <ErrorState onRetry={() => report.refetch()} />

  const data = report.data
  const paid = journey.data.stage === "paid_active"
  const completed = new Date(data.completedAt).toLocaleDateString([], { dateStyle: "long" })

  return (
    <article className="flex flex-col gap-12">
      <div className="flex flex-col gap-6">
        <WorkspacePageHeader
          eyebrow={journey.data.careerTrack?.title ?? "Diagnose"}
          title="Skill-Gap Report"
          description={data.summary}
          actions={
            <Button asChild variant="outline" size="xl">
              <AppLink href={LEARNER_ROUTES.home}>Return to Dashboard</AppLink>
            </Button>
          }
        />
        <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <div className="flex items-center gap-2">
            <CalendarIcon className="size-4 text-muted-foreground" aria-hidden="true" />
            <dt className="text-muted-foreground">Completed</dt>
            <dd className="font-medium text-foreground">{completed}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="text-muted-foreground">Status</dt>
            <dd className="border border-primary/30 bg-secondary px-2 py-0.5 text-xs font-medium text-primary">Initial diagnostic estimate</dd>
          </div>
        </dl>
        <p className="flex gap-2.5 border-l-2 border-primary bg-surface px-4 py-3 text-sm/relaxed text-foreground">
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          This report is a diagnostic estimate from one assessment. It is not professional verification and does not
          represent a Readiness Score.
        </p>
        <PrototypeNote>
          <p>
            Prototype: this report is produced by deterministic sample rules from your answers, standing in for the AI
            Gateway. It is not a live AI evaluation.
          </p>
        </PrototypeNote>
      </div>

      <ReportSection id="summary" eyebrow="01" title="Initial assessment summary">
        <SkillSummaryChart skills={data.skills} />
      </ReportSection>

      <ReportSection id="skills" eyebrow="02" title="Skill breakdown">
        <SkillBreakdown skills={data.skills} />
      </ReportSection>

      <ReportSection id="strengths" eyebrow="03" title="Strengths and gaps">
        <StrengthsAndGaps report={data} />
      </ReportSection>

      <ReportSection id="priorities" eyebrow="04" title="Recommended preparation priorities">
        <PriorityList priorities={data.priorities} />
      </ReportSection>

      <section aria-labelledby="next-title" className="flex flex-col gap-6 bg-primary px-6 py-10 text-primary-foreground sm:px-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex max-w-xl flex-col gap-2">
          <h2 id="next-title" className="text-2xl font-semibold">
            {paid ? "Your preparation is underway" : "Turn these priorities into a plan"}
          </h2>
          <p className="text-[15px]/relaxed text-white/80">
            {paid
              ? "Your 3-Month Pass uses this report to shape your weekly Sprints."
              : "The 3-Month Pass turns this report into weekly Sprints, practice missions and interview preparation. It's a one-time payment with no automatic renewal."}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          {paid ? null : (
            <Button asChild size="xl" className="bg-white text-primary hover:bg-white/90">
              <AppLink href={ROUTES.pricing}>
                Explore 3-Month Pass
                <ArrowRightIcon data-icon="inline-end" />
              </AppLink>
            </Button>
          )}
          <Button asChild variant="outline" size="xl" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white">
            <AppLink href={LEARNER_ROUTES.home}>Return to Dashboard</AppLink>
          </Button>
        </div>
      </section>
    </article>
  )
}

"use client"

import type { ReactNode } from "react"
import { ArrowRightIcon } from "lucide-react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import Eyebrow from "@/components/shared/Eyebrow"
import NotFoundView from "@/components/shared/NotFoundView"
import { ErrorState, LoadingState } from "@/components/shared/QueryState"
import { useDiagnosticHref } from "@/features/auth/hooks/use-diagnostic-href"
import CurriculumAccordion from "@/features/career-tracks/components/CurriculumAccordion"
import SkillTags from "@/features/career-tracks/components/SkillTags"
import TrackIcon from "@/features/career-tracks/components/TrackIcon"
import { useCareerTrack } from "@/features/career-tracks/hooks/use-career-tracks"
import { getErrorCode } from "@/features/auth/lib/errors"
import { useDocumentTitle } from "@/hooks/use-document-title"
import { ROUTES } from "@/lib/routes"

const preparationSteps = [
  { title: "Create a free account", description: "Register as a learner. No payment details are required." },
  { title: "Take the diagnostic", description: "Answer a focused assessment built around this Career Track's expected skills." },
  { title: "Review your Skill-Gap Report", description: "Get an AI-generated report and an initial Skill Map showing what to prepare first." },
  { title: "Prepare with the 3-Month Pass", description: "Follow weekly Sprints, practice interviews and work toward professional verification." },
]

function DetailSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6 border-t pt-10 first:border-t-0 first:pt-0">
      <h2 id={id} className="text-2xl font-semibold text-foreground sm:text-[28px]">
        {title}
      </h2>
      {children}
    </section>
  )
}

export default function CareerTrackDetailView({ slug }: { slug: string }) {
  const track = useCareerTrack(slug)
  const diagnosticHref = useDiagnosticHref()
  useDocumentTitle(track.data?.title ?? "Career Track")

  if (track.isPending) return <LoadingState label="Loading Career Track" className="py-40" />
  if (track.isError) {
    if (getErrorCode(track.error) === "not_found") {
      return (
        <NotFoundView
          title="Career Track not found"
          description="This Career Track doesn't exist or is no longer available."
          actionLabel="All Career Tracks"
          actionHref={ROUTES.careerTracks}
        />
      )
    }
    return <ErrorState onRetry={() => track.refetch()} className="py-40" />
  }

  const data = track.data

  return (
    <>
      <section className="border-b bg-surface">
        <div className="container-site flex flex-col gap-10 py-10 sm:py-14 lg:py-16">
          <Breadcrumb>
            <BreadcrumbList className="text-sm">
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <AppLink href={ROUTES.home}>Home</AppLink>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <AppLink href={ROUTES.careerTracks}>Career Tracks</AppLink>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{data.title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-10">
            <TrackIcon icon={data.icon} size="lg" />
            <div className="flex max-w-3xl flex-col gap-5">
              <Eyebrow>Career Track · {data.level}</Eyebrow>
              <h1 className="text-section font-semibold text-balance text-foreground">{data.title}</h1>
              <p className="text-lg/relaxed text-pretty text-muted-foreground">{data.overview}</p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Button asChild size="xl">
                  <AppLink href={diagnosticHref}>
                    Start Free Diagnostic
                    <ArrowRightIcon data-icon="inline-end" />
                  </AppLink>
                </Button>
                <Button asChild variant="outline" size="xl">
                  <AppLink href={ROUTES.pricing}>View Pricing</AppLink>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-site grid gap-12 py-14 sm:py-16 lg:grid-cols-12 lg:gap-16 lg:py-20">
        <div className="flex min-w-0 flex-col gap-12 lg:col-span-8">
          <DetailSection id="responsibilities" title="Role responsibilities">
            <ol className="flex flex-col">
              {data.responsibilities.map((item, index) => (
                <li key={item} className="flex gap-5 border-b py-4 first:pt-0 last:border-b-0">
                  <span className="pt-0.5 font-mono text-xs text-highlight-strong">{String(index + 1).padStart(2, "0")}</span>
                  <span className="text-base/relaxed text-foreground">{item}</span>
                </li>
              ))}
            </ol>
          </DetailSection>

          <DetailSection id="skills" title="Expected technical skills">
            <dl className="grid gap-px border bg-border sm:grid-cols-2">
              {data.technicalSkills.map((skill) => (
                <div key={skill.name} className="flex flex-col gap-1.5 bg-background p-5">
                  <dt className="text-base font-semibold text-foreground">{skill.name}</dt>
                  <dd className="text-sm/relaxed text-muted-foreground">{skill.detail}</dd>
                </div>
              ))}
            </dl>
          </DetailSection>

          <DetailSection id="curriculum" title="Curriculum">
            <p className="-mt-2 max-w-2xl text-[15px]/relaxed text-muted-foreground">
              Grouped by skill. Your Sprint plan prioritizes the topics your diagnostic identifies as gaps.
            </p>
            <CurriculumAccordion groups={data.curriculum} />
          </DetailSection>

          <DetailSection id="process" title="How diagnosis and preparation work">
            <ol className="grid gap-8 sm:grid-cols-2">
              {preparationSteps.map((step, index) => (
                <li key={step.title} className="flex flex-col gap-3 border-t-2 border-primary/15 pt-5 first:border-primary">
                  <span className="font-mono text-xs text-highlight-strong">Step {String(index + 1).padStart(2, "0")}</span>
                  <h3 className="text-base font-semibold text-foreground">{step.title}</h3>
                  <p className="text-[15px]/relaxed text-muted-foreground">{step.description}</p>
                </li>
              ))}
            </ol>
          </DetailSection>
        </div>

        <aside aria-label="Track summary" className="lg:col-span-4">
          <div className="flex flex-col gap-6 border bg-background p-6 lg:sticky lg:top-24 sm:p-8">
            <div className="flex flex-col gap-2">
              <p className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">Track summary</p>
              <p className="text-xl font-semibold text-foreground">{data.title}</p>
            </div>
            <dl className="flex flex-col divide-y border-y text-sm">
              {[
                ["Level", data.level],
                ["Skill groups", String(data.curriculum.length)],
                ["Diagnostic", "Free"],
                ["Preparation", "3-Month Pass"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            <SkillTags skills={data.skills} />
            <Button asChild size="xl" className="w-full">
              <AppLink href={diagnosticHref}>Start Free Diagnostic</AppLink>
            </Button>
            <p className="text-xs/relaxed text-muted-foreground">
              You&apos;ll confirm your Career Track during onboarding after creating your account.
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}

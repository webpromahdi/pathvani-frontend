"use client"

import { ArrowRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import { ErrorState, LoadingState } from "@/components/shared/QueryState"
import SectionHeading from "@/components/shared/SectionHeading"
import { useDiagnosticHref } from "@/features/auth/hooks/use-diagnostic-href"
import TrackDirectory from "@/features/career-tracks/components/TrackDirectory"
import { useCareerTracks } from "@/features/career-tracks/hooks/use-career-tracks"

export default function CareerTracksView() {
  const tracks = useCareerTracks()
  const diagnosticHref = useDiagnosticHref()

  return (
    <>
      <section className="border-b bg-surface">
        <div className="container-site py-16 sm:py-20 lg:py-24">
          <SectionHeading
            as="h1"
            eyebrow="Career Tracks"
            title="Choose the role you're preparing for"
            description="Each Career Track defines the responsibilities, technical skills and curriculum that your diagnostic and preparation plan are built around."
          />
        </div>
      </section>

      <section aria-label="Available Career Tracks" className="container-site py-12 sm:py-16">
        {tracks.isPending ? <LoadingState label="Loading Career Tracks" /> : null}
        {tracks.isError ? <ErrorState onRetry={() => tracks.refetch()} /> : null}
        {tracks.data ? <TrackDirectory tracks={tracks.data} /> : null}
        <p className="mt-6 text-sm text-muted-foreground">Additional Career Tracks will be added over time.</p>
      </section>

      <section className="container-site pb-20 sm:pb-24">
        <div className="flex flex-col gap-6 border-l-2 border-primary bg-surface p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">Not sure which track fits you?</h2>
            <p className="max-w-xl text-[15px]/relaxed text-muted-foreground">
              Create a free account and choose your track during onboarding. Your diagnostic shows where you stand.
            </p>
          </div>
          <Button asChild size="xl" className="w-full sm:w-fit">
            <AppLink href={diagnosticHref}>
              Start Free Diagnostic
              <ArrowRightIcon data-icon="inline-end" />
            </AppLink>
          </Button>
        </div>
      </section>
    </>
  )
}

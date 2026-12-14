import { ArrowRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import Eyebrow from "@/components/shared/Eyebrow"
import { ROUTES } from "@/lib/routes"

export default function StartJourneySection() {
  return (
    <section aria-labelledby="start-title" className="border-t py-16 sm:py-20">
      <div className="container-site grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
        <div className="flex max-w-2xl flex-col gap-4">
          <Eyebrow>Begin free</Eyebrow>
          <h2 id="start-title" className="text-section font-semibold text-balance">
            Start your career journey
          </h2>
          <p className="text-lg/relaxed text-muted-foreground">
            Begin with a free diagnostic assessment to see where you stand. Upgrade to the 3-Month Pass whenever
            you&apos;re ready for structured preparation.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="xl">
            <AppLink href={ROUTES.careerTracks}>
              Explore Career Tracks
              <ArrowRightIcon data-icon="inline-end" />
            </AppLink>
          </Button>
          <Button asChild variant="outline" size="xl">
            <AppLink href={ROUTES.pricing}>View Pricing</AppLink>
          </Button>
        </div>
      </div>
    </section>
  )
}

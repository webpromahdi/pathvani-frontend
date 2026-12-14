import { ArrowRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import { ROUTES } from "@/lib/routes"
import type { CareerTrackSummary } from "@/types/career-track"
import SkillTags from "./SkillTags"
import TrackIcon from "./TrackIcon"

export default function TrackDirectory({ tracks }: { tracks: CareerTrackSummary[] }) {
  return (
    <ul className="divide-y border-y">
      {tracks.map((track) => (
        <li key={track.slug} className="group relative">
          <article className="grid gap-6 py-8 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:py-10">
            <TrackIcon icon={track.icon} size="lg" />
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  <AppLink href={ROUTES.careerTrack(track.slug)} className="after:absolute after:inset-0 focus-visible:outline-none">
                    {track.title}
                  </AppLink>
                </h2>
                <span className="font-mono text-xs text-muted-foreground uppercase">{track.level}</span>
              </div>
              <p className="max-w-2xl text-[15px]/relaxed text-muted-foreground">{track.shortDescription}</p>
              <SkillTags skills={track.skills} className="pt-1" />
            </div>
            <Button
              asChild
              variant="outline"
              size="xl"
              className="relative z-10 w-full group-hover:border-primary group-hover:text-primary sm:col-start-2 sm:w-fit lg:col-start-auto"
            >
              <AppLink href={ROUTES.careerTrack(track.slug)} tabIndex={-1} aria-hidden="true">
                View Track
                <ArrowRightIcon data-icon="inline-end" />
              </AppLink>
            </Button>
          </article>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100 group-has-[:focus-visible]:opacity-100" />
        </li>
      ))}
    </ul>
  )
}

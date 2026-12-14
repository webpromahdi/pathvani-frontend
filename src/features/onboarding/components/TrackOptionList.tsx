"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Button } from "@/components/ui/button"
import SkillTags from "@/features/career-tracks/components/SkillTags"
import TrackIcon from "@/features/career-tracks/components/TrackIcon"
import { cn } from "@/lib/utils"
import type { CareerTrackSummary } from "@/types/career-track"

type TrackOptionListProps = {
  tracks: CareerTrackSummary[]
  value: string | null
  onChange: (slug: string) => void
  onViewDetails: (slug: string) => void
  disabled?: boolean
}

export default function TrackOptionList({ tracks, value, onChange, onViewDetails, disabled }: TrackOptionListProps) {
  return (
    <RadioGroup
      value={value ?? ""}
      onValueChange={onChange}
      disabled={disabled}
      aria-label="Career Track"
      className="gap-4"
    >
      {tracks.map((track) => {
        const selected = value === track.slug
        const id = `track-${track.slug}`
        return (
          <div
            key={track.slug}
            className={cn(
              "relative grid gap-5 border p-5 transition-colors sm:grid-cols-[auto_minmax(0,1fr)] sm:p-6",
              selected ? "border-primary bg-secondary/60 ring-1 ring-primary" : "hover:border-primary/40",
              disabled && !selected && "opacity-60",
            )}
          >
            <TrackIcon icon={track.icon} />
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex items-start justify-between gap-4">
                <label htmlFor={id} className="cursor-pointer text-lg font-semibold text-foreground after:absolute after:inset-0">
                  {track.title}
                </label>
                <RadioGroupItem id={id} value={track.slug} className="mt-1 size-5" />
              </div>
              <p className="text-[15px]/relaxed text-muted-foreground">{track.shortDescription}</p>
              <SkillTags skills={track.skills} />
              <Button
                type="button"
                variant="link"
                className="relative z-10 h-auto w-fit p-0 text-[13px] font-medium"
                onClick={() => onViewDetails(track.slug)}
              >
                View role details
              </Button>
            </div>
          </div>
        )
      })}
    </RadioGroup>
  )
}

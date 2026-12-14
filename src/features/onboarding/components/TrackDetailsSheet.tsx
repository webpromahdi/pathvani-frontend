"use client"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ErrorState, LoadingState } from "@/components/shared/QueryState"
import { useCareerTrack } from "@/features/career-tracks/hooks/use-career-tracks"

type TrackDetailsSheetProps = {
  slug: string | null
  onOpenChange: (open: boolean) => void
  onSelect: (slug: string) => void
  selectDisabled?: boolean
}

/** Role details shown in place so learners can compare tracks without leaving onboarding. */
export default function TrackDetailsSheet({ slug, onOpenChange, onSelect, selectDisabled }: TrackDetailsSheetProps) {
  const track = useCareerTrack(slug ?? "")

  return (
    <Sheet open={slug !== null} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 text-sm sm:max-w-lg">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-lg font-semibold">{track.data?.title ?? "Role details"}</SheetTitle>
          <SheetDescription className="text-sm">{track.data?.shortDescription ?? "Loading role details"}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          {track.isPending ? <LoadingState className="py-16" /> : null}
          {track.isError ? <ErrorState className="py-16" onRetry={() => track.refetch()} /> : null}
          {track.data ? (
            <div className="flex flex-col gap-8">
              <p className="text-[15px]/relaxed text-muted-foreground">{track.data.overview}</p>
              <section className="flex flex-col gap-3">
                <h3 className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">Responsibilities</h3>
                <ul className="flex flex-col divide-y border-y">
                  {track.data.responsibilities.map((item) => (
                    <li key={item} className="py-2.5 text-sm text-foreground">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
              <section className="flex flex-col gap-3">
                <h3 className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">Skills you will prepare</h3>
                <dl className="flex flex-col gap-3">
                  {track.data.curriculum.map((group) => (
                    <div key={group.id}>
                      <dt className="text-sm font-medium text-foreground">{group.skill}</dt>
                      <dd className="text-sm text-muted-foreground">{group.topics.map((topic) => topic.title).join(" · ")}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          ) : null}
        </div>
        <SheetFooter className="border-t px-6 py-4">
          <Button
            size="xl"
            className="w-full"
            disabled={!track.data || selectDisabled}
            onClick={() => {
              if (slug) onSelect(slug)
              onOpenChange(false)
            }}
          >
            Select {track.data?.title ?? "this track"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

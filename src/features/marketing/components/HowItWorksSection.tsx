import { BadgeCheckIcon, BriefcaseIcon, DumbbellIcon, FileCheckIcon, ScanSearchIcon, type LucideIcon } from "lucide-react"
import SectionHeading from "@/components/shared/SectionHeading"
import type { JourneyStage } from "@/types/content"
import { cn } from "@/lib/utils"

const icons: Record<JourneyStage["icon"], LucideIcon> = {
  "scan-search": ScanSearchIcon,
  dumbbell: DumbbellIcon,
  "badge-check": BadgeCheckIcon,
  "file-check": FileCheckIcon,
  briefcase: BriefcaseIcon,
}

export default function HowItWorksSection({ stages }: { stages: JourneyStage[] }) {
  return (
    <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-20 border-t py-20 sm:py-24 lg:py-32">
      <div className="container-site">
        <SectionHeading
          id="how-it-works-title"
          eyebrow="How it works"
          title="Your path to job readiness"
          description="Five connected stages take you from understanding your skills to proving them to employers."
          align="center"
        />
        <ol className="mt-16 grid grid-cols-1 md:mt-20 md:grid-cols-5 md:gap-x-6 lg:gap-x-10">
          {stages.map((stage, index) => {
            const Icon = icons[stage.icon]
            const isLast = index === stages.length - 1
            return (
              <li key={stage.id} className="relative flex gap-5 pb-10 last:pb-0 md:flex-col md:gap-6 md:pb-0">
                {!isLast ? (
                  <>
                    <span aria-hidden="true" className="absolute top-12 bottom-0 left-6 w-px bg-border md:hidden" />
                    <span
                      aria-hidden="true"
                      className="absolute top-6 left-12 hidden h-px bg-border md:block md:-right-6 lg:-right-10"
                    />
                  </>
                ) : null}
                <span
                  className={cn(
                    "relative flex size-12 shrink-0 items-center justify-center border bg-background text-primary",
                    index === 0 && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-2 pt-1 md:pt-0">
                  <span className="font-mono text-xs font-medium text-highlight-strong">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-lg font-semibold text-foreground">{stage.title}</h3>
                  <p className="max-w-sm text-[15px]/relaxed text-muted-foreground">{stage.description}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

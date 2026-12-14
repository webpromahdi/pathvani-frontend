import { CodeXmlIcon, LayoutTemplateIcon, ServerIcon, type LucideIcon } from "lucide-react"
import type { CareerTrackIcon } from "@/types/career-track"
import { cn } from "@/lib/utils"

const icons: Record<CareerTrackIcon, LucideIcon> = {
  layout: LayoutTemplateIcon,
  server: ServerIcon,
}

export default function TrackIcon({ icon, size = "md", className }: { icon: CareerTrackIcon; size?: "md" | "lg"; className?: string }) {
  const Icon = icons[icon] ?? CodeXmlIcon
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 items-center justify-center border border-primary/15 bg-secondary text-primary",
        size === "lg" ? "size-16" : "size-12",
        className,
      )}
    >
      <Icon className={size === "lg" ? "size-7" : "size-5"} />
      <span className="absolute -top-px -right-px size-2 bg-highlight" />
    </span>
  )
}

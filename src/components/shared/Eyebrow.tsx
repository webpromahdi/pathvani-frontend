import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export default function Eyebrow({
  children,
  className,
  inverse = false,
}: {
  children: ReactNode
  className?: string
  inverse?: boolean
}) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.12em] uppercase",
        inverse ? "text-white/80" : "text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 bg-highlight" />
      {children}
    </p>
  )
}

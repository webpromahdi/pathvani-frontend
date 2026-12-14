import type { CSSProperties } from "react"
import { ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type ImagePlaceholderProps = {
  label?: string
  /** CSS aspect-ratio value, e.g. "16 / 9". Use className for responsive ratios. */
  aspectRatio?: string
  width?: number | string
  height?: number | string
  variant?: "neutral" | "brand" | "inverse"
  className?: string
}

const variants = {
  neutral: {
    root: "border-border bg-surface",
    line: "stroke-[color:var(--border)]",
    chip: "border-border bg-background text-muted-foreground",
  },
  brand: {
    root: "border-border bg-surface-strong bg-grid",
    line: "stroke-[color:color-mix(in_oklab,var(--brand-purple)_14%,transparent)]",
    chip: "border-border bg-background text-primary",
  },
  inverse: {
    root: "border-white/15 bg-white/[0.04]",
    line: "stroke-white/15",
    chip: "border-white/20 bg-primary text-white/85",
  },
}

/** Neutral stand-in for every image position. The prototype uses no photography or illustration. */
export default function ImagePlaceholder({
  label = "Visual placeholder",
  aspectRatio,
  width,
  height,
  variant = "neutral",
  className,
}: ImagePlaceholderProps) {
  const styles = variants[variant]
  const style: CSSProperties = { aspectRatio, width, height }

  return (
    <div
      role="img"
      aria-label={label}
      style={style}
      className={cn("relative w-full overflow-hidden border", styles.root, className)}
    >
      <svg
        className="absolute inset-0 size-full"
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <line x1="0" y1="0" x2="100" y2="100" className={styles.line} vectorEffect="non-scaling-stroke" />
        <line x1="100" y1="0" x2="0" y2="100" className={styles.line} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <span
          className={cn(
            "inline-flex max-w-full items-center gap-2 border px-3 py-1.5 font-mono text-[11px] tracking-wide uppercase",
            styles.chip,
          )}
        >
          <ImageIcon className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{label}</span>
        </span>
      </div>
    </div>
  )
}

import { cn } from "@/lib/utils"

export function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

/** Geometric initials block used in place of profile photos. */
export default function InitialsAvatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 items-center justify-center bg-primary font-mono font-semibold text-primary-foreground",
        size === "sm" && "size-7 text-[11px]",
        size === "md" && "size-9 text-xs",
        size === "lg" && "size-16 text-lg",
        className,
      )}
    >
      {getInitials(name)}
      {size === "lg" ? <span className="absolute right-0 bottom-0 size-2.5 bg-highlight" /> : null}
    </span>
  )
}

import type { LucideIcon } from "lucide-react"

/** `upcoming` marks modules not built yet; `access` marks genuine learner eligibility rules. */
export interface WorkspaceNavItem {
  id: string
  label: string
  icon: LucideIcon
  href?: string
  status: "available" | "upcoming"
  access?: "paid_pass" | "eligibility"
  /** Additional path prefixes that mark this item active. */
  match?: string[]
  exact?: boolean
}

export interface WorkspaceNavGroup {
  id: string
  label: string
  items: WorkspaceNavItem[]
}

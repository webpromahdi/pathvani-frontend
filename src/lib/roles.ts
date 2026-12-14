import type { UserRole } from "@/types/auth"

export const ROLE_LABELS: Record<UserRole, string> = {
  learner: "Learner",
  mentor: "Mentor",
  platform_admin: "Platform Admin",
  recruiter: "Recruiter",
}

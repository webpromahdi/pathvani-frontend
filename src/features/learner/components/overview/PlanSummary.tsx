import AppLink from "@/components/shared/AppLink"
import { LEARNER_ROUTES, ROUTES } from "@/lib/routes"
import type { LearnerJourney } from "@/types/learner"

export default function PlanSummary({ journey }: { journey: LearnerJourney }) {
  const paid = journey.enrollment?.accessTier === "paid_pass"
  const expires = journey.enrollment?.passExpiresAt
  return (
    <dl className="flex flex-col divide-y border-y text-sm">
      <div className="flex items-center justify-between gap-4 py-3">
        <dt className="text-muted-foreground">Career Track</dt>
        <dd>
          <AppLink href={LEARNER_ROUTES.careerTrack} className="font-medium text-primary underline-offset-4 hover:underline">
            {journey.careerTrack?.title}
          </AppLink>
        </dd>
      </div>
      <div className="flex items-center justify-between gap-4 py-3">
        <dt className="text-muted-foreground">Plan</dt>
        <dd className="font-medium text-foreground">{paid ? "3-Month Pass" : "Free · Diagnose"}</dd>
      </div>
      {paid && expires ? (
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="text-muted-foreground">Pass ends</dt>
          <dd className="font-mono text-foreground">{new Date(expires).toLocaleDateString([], { dateStyle: "medium" })}</dd>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="text-muted-foreground">Includes</dt>
          <dd className="text-right text-foreground">
            1 diagnostic and Skill-Gap Report ·{" "}
            <AppLink href={ROUTES.pricing} className="text-primary underline-offset-4 hover:underline">
              Compare plans
            </AppLink>
          </dd>
        </div>
      )}
    </dl>
  )
}

import type { PreparationRecommendation } from "@/types/diagnostic"

export default function PriorityList({ priorities }: { priorities: PreparationRecommendation[] }) {
  return (
    <ol className="flex flex-col">
      {priorities.map((priority, index) => (
        <li key={priority.id} className="grid gap-4 border-t py-6 first:border-t-0 first:pt-0 sm:grid-cols-[3rem_minmax(0,1fr)]">
          <span className="font-mono text-2xl font-semibold text-primary">{String(index + 1).padStart(2, "0")}</span>
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-foreground">{priority.title}</h3>
            <dl className="grid gap-4 md:grid-cols-3">
              {[
                ["What to improve", priority.whatToImprove],
                ["Why it matters", priority.whyItMatters],
                ["Practice next", priority.practiceNext],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-col gap-1">
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">{label}</dt>
                  <dd className="text-sm/relaxed text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </li>
      ))}
    </ol>
  )
}

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { CurriculumGroup } from "@/types/career-track"
import type { ReactNode } from "react"

type SkillHierarchyProps = {
  groups: CurriculumGroup[]
  /** Optional contextual content per skill, e.g. a link to diagnostic evidence. */
  renderSkillMeta?: (group: CurriculumGroup) => ReactNode
}

/** Career Track → Skill → Topic → Concept, rendered as expandable skills with nested topic lists. */
export default function SkillHierarchy({ groups, renderSkillMeta }: SkillHierarchyProps) {
  return (
    <Accordion type="multiple" className="border-y">
      {groups.map((group, index) => (
        <AccordionItem key={group.id} value={group.id}>
          <AccordionTrigger className="items-center gap-4 py-5 hover:no-underline">
            <span className="flex min-w-0 flex-1 items-start gap-4">
              <span className="pt-0.5 font-mono text-xs text-highlight-strong">{String(index + 1).padStart(2, "0")}</span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-base font-semibold text-foreground">{group.skill}</span>
                <span className="text-sm font-normal text-muted-foreground">{group.summary}</span>
              </span>
            </span>
            <span className="hidden shrink-0 font-mono text-xs font-normal text-muted-foreground sm:inline">
              {group.topics.length} topics
            </span>
          </AccordionTrigger>
          <AccordionContent className="flex flex-col gap-4 pb-6 sm:pl-9">
            {renderSkillMeta ? renderSkillMeta(group) : null}
            <ol className="flex flex-col divide-y border">
              {group.topics.map((topic) => (
                <li key={topic.title} className="grid gap-2 p-4 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-6">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-foreground">{topic.title}</span>
                    <span className="text-[13px] text-muted-foreground">{topic.description}</span>
                  </div>
                  <ul aria-label={`${topic.title} concepts`} className="flex flex-wrap content-start gap-x-4 gap-y-1.5">
                    {topic.concepts.map((concept) => (
                      <li key={concept} className="flex items-center gap-2 text-[13px] text-foreground">
                        <span aria-hidden="true" className="size-1 bg-primary" />
                        {concept}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

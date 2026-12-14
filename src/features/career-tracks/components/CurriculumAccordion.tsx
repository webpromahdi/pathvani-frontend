import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { CurriculumGroup } from "@/types/career-track"

export default function CurriculumAccordion({ groups }: { groups: CurriculumGroup[] }) {
  return (
    <Accordion type="multiple" defaultValue={groups[0] ? [groups[0].id] : []} className="border-y">
      {groups.map((group, index) => (
        <AccordionItem key={group.id} value={group.id}>
          <AccordionTrigger className="items-center gap-4 py-5 hover:no-underline">
            <span className="flex min-w-0 items-start gap-4">
              <span className="pt-0.5 font-mono text-xs text-highlight-strong">{String(index + 1).padStart(2, "0")}</span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-base font-semibold text-foreground">{group.skill}</span>
                <span className="text-sm font-normal text-muted-foreground">{group.summary}</span>
              </span>
            </span>
            <span className="ml-auto hidden shrink-0 font-mono text-xs font-normal text-muted-foreground sm:inline">
              {group.topics.length} topics
            </span>
          </AccordionTrigger>
          <AccordionContent className="pb-6 sm:pl-9">
            <ul className="divide-y border bg-surface">
              {group.topics.map((topic) => (
                <li key={topic.title} className="grid gap-1 px-4 py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
                  <span className="text-sm font-medium text-foreground">{topic.title}</span>
                  <span className="text-sm text-muted-foreground">{topic.description}</span>
                </li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { SkillAssessment } from "@/types/diagnostic"
import ProficiencyBadge from "./ProficiencyBadge"

function DetailList({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">{title}</h4>
      {items.length > 0 ? (
        <ul className="flex list-disc flex-col gap-1.5 pl-4 text-sm/relaxed text-foreground marker:text-primary">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  )
}

export default function SkillBreakdown({ skills }: { skills: SkillAssessment[] }) {
  return (
    <Accordion type="multiple" className="border-y">
      {skills.map((skill) => (
        <AccordionItem key={skill.skillId} value={skill.skillId} id={`skill-${skill.skillId}`} className="scroll-mt-24">
          <AccordionTrigger className="items-center gap-4 py-4 hover:no-underline">
            <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
              <span className="text-base font-semibold text-foreground">{skill.skillName}</span>
              <span className="font-mono text-xs font-normal text-muted-foreground">
                {skill.estimate === null ? "No estimate" : `${skill.estimate} / 100 estimate`}
              </span>
            </span>
            <ProficiencyBadge level={skill.proficiency} />
          </AccordionTrigger>
          <AccordionContent className="flex flex-col gap-6 pb-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <DetailList title="Strengths" items={skill.strengths} empty="No clear strengths identified yet." />
              <DetailList title="Improvement areas" items={skill.improvementAreas} empty="No specific gaps identified." />
            </div>
            <div className="min-w-0 overflow-x-auto">
              <table className="w-full min-w-[34rem] border text-left text-sm">
                <caption className="sr-only">Concept-level results for {skill.skillName}</caption>
                <thead className="bg-surface text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Concept</th>
                    <th scope="col" className="px-3 py-2 font-medium">Topic</th>
                    <th scope="col" className="px-3 py-2 font-medium">Status</th>
                    <th scope="col" className="px-3 py-2 font-medium">Observation</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {skill.concepts.map((concept) => (
                    <tr key={`${concept.topic}-${concept.concept}`}>
                      <td className="px-3 py-2.5 font-medium text-foreground">{concept.concept}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{concept.topic}</td>
                      <td className="px-3 py-2.5">
                        <ProficiencyBadge level={concept.proficiency} />
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">{concept.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

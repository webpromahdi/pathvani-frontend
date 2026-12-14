import AppLink from "@/components/shared/AppLink"
import FaqAccordion from "@/components/shared/FaqAccordion"
import SectionHeading from "@/components/shared/SectionHeading"
import { ROUTES } from "@/lib/routes"
import type { FaqItem } from "@/types/content"

export default function FaqSection({ items }: { items: FaqItem[] }) {
  return (
    <section aria-labelledby="faq-title" className="border-t py-20 sm:py-24 lg:py-32">
      <div className="container-site grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
          <SectionHeading
            id="faq-title"
            eyebrow="FAQ"
            title="Frequently asked questions"
            description="Everything you need to know about how Pathvani works and what to expect."
          />
          <AppLink
            href={ROUTES.pricing}
            className="w-fit text-sm font-medium text-primary underline underline-offset-4 hover:no-underline"
          >
            Read pricing questions
          </AppLink>
        </div>
        <FaqAccordion items={items} className="lg:col-span-7 lg:col-start-6" />
      </div>
    </section>
  )
}

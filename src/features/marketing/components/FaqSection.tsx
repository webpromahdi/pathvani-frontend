import AppLink from "@/components/shared/AppLink";
import FaqAccordion from "@/components/shared/FaqAccordion";
import SectionHeading from "@/components/shared/SectionHeading";
import { ROUTES } from "@/config/routes";
import type { FaqItem } from "@/types/content";

export default function FaqSection({ items }: { items: FaqItem[] }) {
	return (
		<section
			id="faq"
			aria-labelledby="faq-title"
			className="scroll-mt-20 border-t bg-background py-16 sm:py-20 lg:py-24"
		>
			<div className="container-site grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
				<div className="flex flex-col gap-5 lg:col-span-4">
					<SectionHeading
						id="faq-title"
						eyebrow="FAQ"
						title="Frequently asked questions"
						description="Quick answers to help you get started with Pathvani."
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
	);
}

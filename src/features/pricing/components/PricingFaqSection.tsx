import FaqAccordion from "@/components/shared/FaqAccordion";
import SectionHeading from "@/components/shared/SectionHeading";
import type { FaqItem } from "@/types/content";

type PricingFaqSectionProps = {
	items: FaqItem[];
};

export default function PricingFaqSection({ items }: PricingFaqSectionProps) {
	if (items.length === 0) return null;

	return (
		<section
			id="pricing-faq"
			aria-labelledby="pricing-faq-title"
			className="border-t bg-background py-16 sm:py-20 lg:py-24"
		>
			<div className="container-site grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
				<div className="lg:col-span-4">
					<SectionHeading
						id="pricing-faq-title"
						eyebrow="FAQ"
						title="Pricing questions"
						description="Quick answers about payment, eligibility, and access."
					/>
				</div>
				<FaqAccordion items={items} className="lg:col-span-7 lg:col-start-6" />
			</div>
		</section>
	);
}

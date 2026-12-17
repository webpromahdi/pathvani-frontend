import { CheckIcon } from "lucide-react";
import Eyebrow from "@/components/shared/Eyebrow";

const HERO_TRUST_ITEMS = ["One-time payment", "No auto-renewal"] as const;

type PricingHeroProps = {
	durationDays?: number;
};

export default function PricingHero({ durationDays }: PricingHeroProps) {
	return (
		<section
			aria-labelledby="pricing-hero-title"
			className="border-b bg-surface"
		>
			<div className="container-site flex flex-col items-center py-12 text-center sm:py-16 lg:py-20">
				<Eyebrow>Pricing</Eyebrow>
				<h1
					id="pricing-hero-title"
					className="mt-4 max-w-4xl text-section font-bold text-balance text-foreground sm:mt-5"
				>
					Start free.{" "}
					<span className="text-primary">Upgrade when you&apos;re ready.</span>
				</h1>
				<p className="mt-4 max-w-2xl text-base/relaxed text-pretty text-muted-foreground sm:text-lg/relaxed">
					{durationDays
						? `Check your skills for free, then build a focused ${durationDays}-day preparation plan.`
						: "Check your skills for free, then build a focused preparation plan."}
				</p>
				<ul
					aria-label="Billing highlights"
					className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-foreground sm:gap-x-8 sm:text-sm"
				>
					{HERO_TRUST_ITEMS.map((item) => (
						<li key={item} className="inline-flex items-center gap-2">
							<CheckIcon
								aria-hidden="true"
								className="size-4 shrink-0 text-primary"
							/>
							<span>{item}</span>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

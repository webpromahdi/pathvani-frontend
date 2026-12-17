import { ArrowRightIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

type PricingSupportCtaProps = {
	diagnosticHref: string;
};

export default function PricingSupportCta({
	diagnosticHref,
}: PricingSupportCtaProps) {
	return (
		<section
			aria-labelledby="pricing-support-title"
			className="bg-background pb-16 sm:pb-20 lg:pb-24"
		>
			<div className="container-site">
				<div className="border border-border bg-surface px-6 py-8 sm:px-10 sm:py-9 lg:px-12 lg:py-10">
					<div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-8">
						<div className="flex max-w-xl flex-col gap-1.5">
							<h2
								id="pricing-support-title"
								className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
							>
								Still have questions?
							</h2>
							<p className="text-sm/relaxed text-muted-foreground sm:text-base/relaxed">
								Get help choosing a plan.
							</p>
						</div>
						<div className="flex flex-col gap-3 sm:shrink-0 sm:flex-row sm:items-center">
							<Button
								asChild
								variant="outline"
								size="xl"
								className="w-full bg-background px-6 sm:w-auto"
							>
								<AppLink href={ROUTES.contact}>Contact Us</AppLink>
							</Button>
							<Button asChild size="xl" className="w-full px-6 sm:w-auto">
								<AppLink href={diagnosticHref}>
									Start Free Skill Test
									<ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
								</AppLink>
							</Button>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}

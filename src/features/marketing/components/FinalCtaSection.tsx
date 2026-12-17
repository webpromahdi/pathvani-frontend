import { ArrowRightIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";

export default function FinalCtaSection({
	diagnosticHref,
}: {
	diagnosticHref: string;
}) {
	return (
		<section
			aria-labelledby="final-cta-title"
			className="pb-16 sm:pb-20 lg:pb-24"
		>
			<div className="container-site">
				<div className="relative overflow-hidden border border-brand-purple bg-brand-purple px-6 py-10 text-brand-white sm:px-10 sm:py-12 lg:px-14 lg:py-12 dark:border-primary/30">
					<span
						aria-hidden="true"
						className="absolute top-0 left-0 h-1 w-24 bg-highlight"
					/>
					<div
						aria-hidden="true"
						className="absolute inset-y-0 right-0 hidden w-1/3 border-l border-white/10 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:48px_48px] lg:block"
					/>
					<div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
						<div className="flex max-w-2xl flex-col gap-2.5">
							<h2
								id="final-cta-title"
								className="text-section font-semibold text-balance"
							>
								Ready to find out where you stand?
							</h2>
							<p className="text-base/relaxed text-white/80 sm:text-lg/relaxed">
								Take a free Skill Test and get a personalized Skill-Gap Report
								in minutes.
							</p>
						</div>
						<Button
							asChild
							size="xl"
							className="w-full shrink-0 bg-brand-white px-6 text-brand-purple hover:bg-brand-white/90 focus-visible:ring-brand-white sm:w-auto"
						>
							<AppLink href={diagnosticHref}>
								Start Free Skill Test
								<ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
							</AppLink>
						</Button>
					</div>
				</div>
			</div>
		</section>
	);
}

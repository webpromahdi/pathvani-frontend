import {
	BriefcaseIcon,
	Code2Icon,
	LayersIcon,
	type LucideIcon,
	SearchIcon,
	ShieldCheckIcon,
} from "lucide-react";
import SectionHeading from "@/components/shared/SectionHeading";
import type { JourneyStage } from "@/types/content";

const icons: Record<JourneyStage["icon"], LucideIcon> = {
	search: SearchIcon,
	layers: LayersIcon,
	code: Code2Icon,
	"shield-check": ShieldCheckIcon,
	briefcase: BriefcaseIcon,
};

export default function HowItWorksSection({
	stages,
}: {
	stages: JourneyStage[];
}) {
	return (
		<section
			id="how-it-works"
			aria-labelledby="how-it-works-title"
			className="scroll-mt-20 border-t py-16 sm:py-20 lg:py-24"
		>
			<div className="container-site">
				<SectionHeading
					id="how-it-works-title"
					title="Your path to job readiness"
					align="center"
				/>
				<ol className="mt-12 grid grid-cols-1 md:mt-16 md:grid-cols-5 md:gap-x-6 lg:gap-x-10">
					{stages.map((stage, index) => {
						const Icon = icons[stage.icon];
						const isLast = index === stages.length - 1;
						return (
							<li
								key={stage.id}
								className="relative flex gap-5 pb-10 last:pb-0 md:flex-col md:gap-6 md:pb-0"
							>
								{!isLast ? (
									<>
										<span
											aria-hidden="true"
											className="absolute top-12 bottom-0 left-6 w-px bg-border md:hidden"
										/>
										<span
											aria-hidden="true"
											className="absolute top-6 left-12 hidden h-px bg-border md:block md:-right-6 lg:-right-10"
										/>
									</>
								) : null}
								<span className="relative flex size-12 shrink-0 items-center justify-center border border-border bg-background text-primary">
									<Icon className="size-5" aria-hidden="true" />
								</span>
								<div className="flex flex-col gap-1.5 pt-0.5 md:pt-0">
									<span className="font-mono text-xs font-semibold text-highlight-strong">
										{String(index + 1).padStart(2, "0")}
									</span>
									<h3 className="text-base font-bold text-foreground sm:text-lg">
										{stage.title}
									</h3>
									<p className="max-w-sm text-sm/relaxed text-muted-foreground">
										{stage.description}
									</p>
								</div>
							</li>
						);
					})}
				</ol>
			</div>
		</section>
	);
}

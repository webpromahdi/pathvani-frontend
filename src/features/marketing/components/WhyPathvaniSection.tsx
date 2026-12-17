import {
	CalendarRangeIcon,
	LaptopIcon,
	type LucideIcon,
	ShieldCheckIcon,
} from "lucide-react";
import Image from "next/image";
import Eyebrow from "@/components/shared/Eyebrow";

type Benefit = {
	title: string;
	description: string;
	icon: "calendar-range" | "laptop" | "shield-check";
};

const icons: Record<Benefit["icon"], LucideIcon> = {
	"calendar-range": CalendarRangeIcon,
	laptop: LaptopIcon,
	"shield-check": ShieldCheckIcon,
};

export default function WhyPathvaniSection({
	benefits,
}: {
	benefits: readonly Benefit[];
}) {
	return (
		<section
			id="features"
			aria-labelledby="why-title"
			className="scroll-mt-20 border-t bg-surface py-16 sm:py-20 lg:py-24"
		>
			<div className="container-site grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
				<div className="relative aspect-[4/3] w-full overflow-hidden border border-border/80 bg-background lg:col-span-6">
					<Image
						src="/why-pathvani.png"
						alt="Learner discussing career preparation with an industry mentor"
						fill
						sizes="(max-width: 1024px) 100vw, 50vw"
						className="object-cover object-[center_35%]"
					/>
				</div>

				<div className="flex flex-col lg:col-span-6">
					<Eyebrow>Why Pathvani</Eyebrow>
					<h2
						id="why-title"
						className="mt-3 scroll-mt-24 text-section font-semibold text-balance text-foreground"
					>
						More than learning. Real preparation.
					</h2>
					<ul className="mt-8 divide-y divide-border border-t border-border">
						{benefits.map((benefit) => {
							const Icon = icons[benefit.icon];
							return (
								<li key={benefit.title} className="flex items-start gap-4 py-5">
									<span className="flex size-10 shrink-0 items-center justify-center border border-border bg-background text-primary">
										<Icon className="size-5" aria-hidden="true" />
									</span>
									<div className="flex flex-col gap-1">
										<h3 className="text-base font-semibold text-foreground">
											{benefit.title}
										</h3>
										<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]/relaxed">
											{benefit.description}
										</p>
									</div>
								</li>
							);
						})}
					</ul>
				</div>
			</div>
		</section>
	);
}

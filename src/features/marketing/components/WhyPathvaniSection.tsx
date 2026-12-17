import {
	type LucideIcon,
	ShieldCheckIcon,
	SparklesIcon,
	UsersIcon,
} from "lucide-react";
import Image from "next/image";
import SectionHeading from "@/components/shared/SectionHeading";

type Benefit = {
	title: string;
	description: string;
	icon: "sparkles" | "users" | "shield-check";
};

const icons: Record<Benefit["icon"], LucideIcon> = {
	sparkles: SparklesIcon,
	users: UsersIcon,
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
			className="scroll-mt-20 border-t bg-surface py-20 sm:py-24 lg:py-32"
		>
			<div className="container-site grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
				<div className="relative aspect-[4/3] w-full overflow-hidden border bg-background lg:aspect-[4/5]">
					<Image
						src="/why-pathvani.png"
						alt="Learner discussing career preparation with an industry mentor"
						fill
						sizes="(max-width: 1024px) 100vw, 50vw"
						className="object-cover object-center"
					/>
				</div>
				<div className="flex flex-col gap-10">
					<SectionHeading
						id="why-title"
						eyebrow="Why Pathvani"
						title="More than learning. Real preparation."
						description="Courses teach concepts. Pathvani prepares you for the moment that matters: demonstrating your skills to the people who hire."
					/>
					<ul className="divide-y border-y">
						{benefits.map((benefit) => {
							const Icon = icons[benefit.icon];
							return (
								<li key={benefit.title} className="flex gap-4 py-5">
									<span className="flex size-10 shrink-0 items-center justify-center bg-secondary text-primary">
										<Icon className="size-5" aria-hidden="true" />
									</span>
									<div className="flex flex-col gap-1">
										<h3 className="text-base font-semibold text-foreground">
											{benefit.title}
										</h3>
										<p className="text-[15px]/relaxed text-muted-foreground">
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

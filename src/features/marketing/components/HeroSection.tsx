import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

export default function HeroSection({
	diagnosticHref,
}: {
	diagnosticHref: string;
}) {
	return (
		<section aria-labelledby="hero-title" className="relative overflow-hidden">
			<div
				aria-hidden="true"
				className="absolute inset-x-0 top-0 h-[640px] bg-grid [mask-image:linear-gradient(to_bottom,black,transparent)]"
			/>
			<div className="container-site relative flex flex-col items-center pt-16 pb-20 text-center sm:pt-24 lg:pt-28 lg:pb-28">
				<Eyebrow>AI-powered career preparation</Eyebrow>
				<h1
					id="hero-title"
					className="mt-6 max-w-5xl text-display font-bold text-balance text-foreground sm:mt-8"
				>
					<span className="block">Train with AI.</span>
					<span className="block">Get verified by experts.</span>
					<span className="block text-primary">
						Prove you&apos;re job-ready.
					</span>
				</h1>
				<p className="mt-6 max-w-2xl text-lg/relaxed text-pretty text-muted-foreground sm:mt-8 sm:text-xl/relaxed">
					Prepare for your technology career with personalized AI-powered
					practice, human interviews and professionally assessed skills.
				</p>
				<div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
					<Button asChild size="xl" className="px-6">
						<AppLink href={diagnosticHref}>
							Start Free Skill Test
							<ArrowRightIcon data-icon="inline-end" />
						</AppLink>
					</Button>
					<Button asChild variant="outline" size="xl" className="px-6">
						<AppLink href={ROUTES.howItWorks}>How It Works</AppLink>
					</Button>
				</div>

				<div className="relative mt-16 w-full max-w-6xl sm:mt-20">
					<span
						aria-hidden="true"
						className="absolute -top-px -left-px z-10 h-0.5 w-20 bg-highlight"
					/>
					<div className="relative overflow-hidden border bg-background">
						<Image
							src="/Pathvani-dashboard-workspace.png"
							alt="Pathvani learner workspace dashboard showing today's sprint, skill progress and career track"
							width={1672}
							height={941}
							preload
							fetchPriority="high"
							sizes="(max-width: 1280px) 100vw, 1152px"
							className="h-auto w-full object-cover"
						/>
					</div>
				</div>
			</div>
		</section>
	);
}

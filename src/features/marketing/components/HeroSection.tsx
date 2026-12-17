import { ArrowRightIcon, CheckIcon } from "lucide-react";
import Image from "next/image";
import AppLink from "@/components/shared/AppLink";
import Eyebrow from "@/components/shared/Eyebrow";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

const HERO_TRUST_ITEMS = [
	"Free assessment",
	"Skill-gap report",
	"No payment required",
] as const;

export default function HeroSection({
	diagnosticHref,
}: {
	diagnosticHref: string;
}) {
	return (
		<section aria-labelledby="hero-title" className="relative overflow-hidden">
			<div
				aria-hidden="true"
				className="absolute inset-x-0 top-0 h-[560px] bg-grid [mask-image:linear-gradient(to_bottom,black,transparent)]"
			/>
			<div className="container-site relative flex flex-col items-center pt-12 pb-16 text-center sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
				<Eyebrow>AI-powered career preparation</Eyebrow>
				<h1
					id="hero-title"
					className="mt-5 max-w-4xl text-display font-bold text-balance text-foreground sm:mt-6"
				>
					<span className="block">Train with AI.</span>
					<span className="block">Get verified by experts.</span>
					<span className="block text-primary">
						Prove you&apos;re job-ready.
					</span>
				</h1>
				<p className="mt-5 max-w-2xl text-base/relaxed text-pretty text-muted-foreground sm:mt-6 sm:text-lg/relaxed">
					Discover your skill gaps and build a weekly plan for technical
					interviews.
				</p>
				<div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
					<Button asChild size="xl" className="px-6">
						<AppLink href={diagnosticHref}>
							Start Free Skill Test
							<ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
						</AppLink>
					</Button>
					<Button asChild variant="outline" size="xl" className="px-6">
						<AppLink href={ROUTES.careerTracks}>Explore Career Tracks</AppLink>
					</Button>
				</div>

				<ul
					aria-label="Included with free access"
					className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground sm:gap-x-8 sm:text-sm"
				>
					{HERO_TRUST_ITEMS.map((item) => (
						<li key={item} className="inline-flex items-center gap-1.5">
							<CheckIcon
								aria-hidden="true"
								className="size-4 shrink-0 text-primary"
							/>
							<span>{item}</span>
						</li>
					))}
				</ul>

				<div className="mt-10 w-full max-w-5xl sm:mt-12 lg:mt-14">
					<div className="relative aspect-video w-full overflow-hidden border border-border/80 bg-background">
						<Image
							src="/Pathvani-dashboard-workspace.png"
							alt="Pathvani learner workspace dashboard showing today's sprint, skill progress and career track"
							width={1672}
							height={941}
							preload
							fetchPriority="high"
							sizes="(max-width: 640px) calc(100vw - 2.5rem), (max-width: 1024px) calc(100vw - 4rem), 1024px"
							className="h-full w-full object-cover object-center"
						/>
					</div>
				</div>
			</div>
		</section>
	);
}

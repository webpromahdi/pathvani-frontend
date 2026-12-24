"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import type { NextPreparationActionDto } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";

interface ResultsNextStepSectionProps {
	action: NextPreparationActionDto | null;
}

export default function ResultsNextStepSection({
	action,
}: ResultsNextStepSectionProps) {
	return (
		<section
			aria-labelledby={action ? "results-next-step-heading" : undefined}
			className="mt-5 flex flex-col gap-4"
		>
			{action ? (
				<div className="flex flex-col items-start justify-between gap-4 border border-border bg-surface px-5 py-4.5 sm:flex-row sm:items-center sm:px-6 sm:py-5">
					<div className="min-w-0">
						<h2
							id="results-next-step-heading"
							className="text-base font-bold tracking-tight text-foreground"
						>
							{action.heading}
						</h2>
						<p className="mt-1 text-[13.5px]/relaxed text-muted-foreground">
							{action.description}
						</p>
					</div>

					<Button
						asChild
						size="lg"
						className="min-h-[43px] w-full shrink-0 gap-3 px-5 font-bold sm:w-auto"
					>
						<AppLink href={action.ctaHref}>
							<span>{action.ctaLabel}</span>
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
				</div>
			) : null}

			<footer className="flex flex-wrap items-center justify-between gap-3">
				<AppLink
					href={LEARNER_ROUTES.careerTrack}
					className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition-colors hover:underline hover:underline-offset-4"
				>
					<ArrowLeftIcon className="size-3.5 shrink-0" aria-hidden="true" />
					<span>My Career Track</span>
				</AppLink>

				<span className="text-xs text-muted-foreground">
					Initial estimate · No mentor review yet
				</span>
			</footer>
		</section>
	);
}

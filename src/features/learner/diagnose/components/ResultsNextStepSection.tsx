"use client";

import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import type { NextPreparationActionDto } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import type { DiagnosticSheetPanel } from "@/features/learner/diagnose/lib/results-presentation";

interface ResultsNextStepSectionProps {
	action: NextPreparationActionDto | null;
	answeredCount: number;
	totalQuestions: number;
	onOpenSheet: (panel: DiagnosticSheetPanel) => void;
}

export default function ResultsNextStepSection({
	action,
	answeredCount,
	totalQuestions,
	onOpenSheet,
}: ResultsNextStepSectionProps) {
	const isFreeExplore = !action || action.state === "free_learner";
	const bannerHeading = isFreeExplore
		? "Start your preparation"
		: action.heading;
	const bannerCtaLabel = isFreeExplore
		? "Explore 3-Month Pass"
		: action.ctaLabel;
	const bannerCtaHref = action?.ctaHref ?? LEARNER_ROUTES.subscription;

	return (
		<section
			aria-labelledby="results-next-step-heading"
			className="flex flex-col gap-5"
		>
			<div className="relative overflow-hidden bg-brand-purple px-5 py-6 text-brand-white sm:px-7 sm:py-7">
				{/* Top-left magenta brand accent */}
				<span
					aria-hidden="true"
					className="absolute top-0 left-0 h-[5px] w-20 bg-highlight"
				/>

				{/* Subtle right-side geometric grid */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-y-0 right-0 w-2/5 opacity-25"
					style={{
						backgroundImage:
							"linear-gradient(to right, color-mix(in oklab, var(--brand-white) 22%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--brand-white) 22%, transparent) 1px, transparent 1px)",
						backgroundSize: "24px 24px",
					}}
				/>

				<div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
					<div className="min-w-0">
						<h2
							id="results-next-step-heading"
							className="text-[20px] leading-snug font-bold tracking-[-0.025em] text-brand-white sm:text-[22px]"
						>
							{bannerHeading}
						</h2>
						{!isFreeExplore && action?.description ? (
							<p className="mt-1 text-sm/relaxed text-brand-white/80">
								{action.description}
							</p>
						) : null}
					</div>

					<Button
						asChild
						size="lg"
						className="min-h-[42px] w-full shrink-0 gap-2.5 bg-brand-white px-5 font-bold text-brand-purple hover:bg-brand-white/90 sm:w-auto"
					>
						<AppLink href={bannerCtaHref}>
							<span>{bannerCtaLabel}</span>
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
				</div>
			</div>

			<footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
				<AppLink
					href={LEARNER_ROUTES.careerTrack}
					className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-primary transition-colors hover:underline hover:underline-offset-4"
				>
					<ArrowLeftIcon className="size-3.5 shrink-0" aria-hidden="true" />
					<span>My Career Track</span>
				</AppLink>

				<div className="flex flex-wrap items-center gap-x-5 gap-y-2">
					{totalQuestions > 0 ? (
						<button
							type="button"
							onClick={() => onOpenSheet("qs")}
							className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-primary transition-colors hover:underline hover:underline-offset-4"
						>
							<span>
								Question feedback ({answeredCount}/{totalQuestions})
							</span>
							<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
						</button>
					) : null}

					<button
						type="button"
						onClick={() => onOpenSheet("how")}
						className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-primary transition-colors hover:underline hover:underline-offset-4"
					>
						<span>How your results were assessed</span>
						<ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
					</button>
				</div>
			</footer>
		</section>
	);
}

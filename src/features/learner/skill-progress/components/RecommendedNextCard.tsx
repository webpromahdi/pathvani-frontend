"use client";

import {
	ArrowRightIcon,
	ClockIcon,
	Loader2Icon,
	LockIcon,
	TargetIcon,
} from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import type { RecommendedNextItem } from "@/features/learner/skill-progress/types";

interface RecommendedNextCardProps {
	recommendation: RecommendedNextItem;
	canLaunch: boolean;
	isPassExpired?: boolean;
	isLaunching?: boolean;
	isBusy?: boolean;
	onLaunch: (recommendation: RecommendedNextItem) => void;
}

export default function RecommendedNextCard({
	recommendation,
	canLaunch,
	isPassExpired = false,
	isLaunching = false,
	isBusy = false,
	onLaunch,
}: RecommendedNextCardProps) {
	return (
		<section
			aria-labelledby="recommended-next-heading"
			className="border-l-[3px] border-l-primary bg-surface px-5 py-5 dark:border-y dark:border-r dark:border-border/70 sm:px-6 sm:py-6"
		>
			<div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
				<div className="flex min-w-0 flex-col gap-1.5">
					<div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
						<span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
							<TargetIcon className="size-4 shrink-0" aria-hidden="true" />
							<span>Recommended next</span>
						</span>
						<span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
							<ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
							<span>{recommendation.estimatedMinutes} min</span>
						</span>
					</div>

					<h2
						id="recommended-next-heading"
						className="mt-0.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl"
					>
						{recommendation.title}
					</h2>

					<p className="max-w-2xl text-sm/relaxed text-muted-foreground">
						{recommendation.reason}
					</p>
				</div>

				{canLaunch ? (
					<Button
						type="button"
						size="xl"
						disabled={isBusy}
						onClick={() => onLaunch(recommendation)}
						className="w-full shrink-0 sm:w-auto"
					>
						{isLaunching ? (
							<>
								<Loader2Icon
									className="size-4 animate-spin"
									data-icon="inline-start"
									aria-hidden="true"
								/>
								<span>
									{recommendation.requiresGeneration
										? "Preparing activity…"
										: "Opening…"}
								</span>
							</>
						) : (
							<>
								<span>{recommendation.ctaLabel}</span>
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</>
						)}
					</Button>
				) : (
					<Button asChild size="xl" className="w-full shrink-0 sm:w-auto">
						<AppLink href={LEARNER_ROUTES.subscription}>
							<LockIcon data-icon="inline-start" aria-hidden="true" />
							<span>
								{isPassExpired
									? "Renew 3-Month Pass"
									: "Unlock with 3-Month Pass"}
							</span>
						</AppLink>
					</Button>
				)}
			</div>
		</section>
	);
}

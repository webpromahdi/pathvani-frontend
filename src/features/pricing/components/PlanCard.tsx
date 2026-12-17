"use client";

import {
	ArrowRightIcon,
	BarChart3Icon,
	CheckIcon,
	LayersIcon,
} from "lucide-react";
import type { PricingPlan } from "@/api/contracts/pricing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

type PlanCardProps = {
	plan: PricingPlan;
	onSelect: (plan: PricingPlan) => void;
};

export default function PlanCard({ plan, onSelect }: PlanCardProps) {
	const featured = plan.featured;
	const PlanIcon = plan.id === "free" ? BarChart3Icon : LayersIcon;

	return (
		<article
			aria-labelledby={`plan-${plan.id}`}
			className={cn(
				"relative flex h-full flex-col border bg-card p-6 lg:p-8",
				featured ? "border-primary ring-1 ring-primary" : "border-border",
			)}
		>
			<div className="flex min-h-6 items-center justify-between gap-3">
				<p className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
					{plan.label}
				</p>
				{featured ? (
					<Badge className="h-6 px-2.5 font-mono text-[10px] font-semibold tracking-[0.1em] uppercase">
						Recommended
					</Badge>
				) : null}
			</div>

			<div className="mt-4 flex items-start gap-3.5 md:min-h-20 lg:min-h-16">
				<span className="flex size-10 shrink-0 items-center justify-center border border-border bg-secondary text-primary">
					<PlanIcon className="size-5" aria-hidden="true" />
				</span>
				<div className="min-w-0 flex-1">
					<h2
						id={`plan-${plan.id}`}
						className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
					>
						{plan.name}
					</h2>
					<p className="mt-1 text-sm/relaxed text-muted-foreground">
						{plan.description}
					</p>
				</div>
			</div>

			<div className="mt-6 flex flex-col gap-1.5">
				<div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1.5">
					<span className="font-mono text-4xl leading-none font-bold tracking-tight text-foreground lg:text-[2.75rem]">
						{formatCurrency(plan.price, plan.currency)}
					</span>
					{plan.isIllustrative ? (
						<Badge
							variant="outline"
							className="h-6 border-border bg-surface px-2.5 text-[11px] font-medium text-highlight-strong"
						>
							Illustrative price
						</Badge>
					) : null}
				</div>
				<p className="text-sm text-muted-foreground">{plan.billingNote}</p>
			</div>

			<Button
				type="button"
				size="xl"
				variant={featured ? "default" : "outline"}
				className="mt-6 w-full"
				onClick={() => onSelect(plan)}
			>
				{plan.ctaLabel}
				<ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
			</Button>

			<Separator className="my-6" />

			<ul className="flex flex-1 flex-col gap-3">
				{plan.features.map((feature) => (
					<li
						key={feature.text}
						className="flex items-start gap-2.5 text-sm/relaxed text-foreground sm:text-[15px]/relaxed"
					>
						<CheckIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							{feature.text}
							{feature.note ? (
								<span className="ml-1 text-xs text-highlight-strong">
									({feature.note})
								</span>
							) : null}
						</span>
					</li>
				))}
			</ul>
		</article>
	);
}

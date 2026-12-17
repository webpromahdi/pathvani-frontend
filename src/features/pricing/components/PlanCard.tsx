"use client";

import { CheckIcon } from "lucide-react";
import type { PricingPlan } from "@/api/contracts/pricing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

type PlanCardProps = {
	plan: PricingPlan;
	onSelect: (plan: PricingPlan) => void;
};

export default function PlanCard({ plan, onSelect }: PlanCardProps) {
	const featured = plan.featured;
	return (
		<article
			aria-labelledby={`plan-${plan.id}`}
			className={cn(
				"relative flex flex-col border bg-background",
				featured ? "border-primary ring-1 ring-primary" : "border-border",
			)}
		>
			{featured ? (
				<span
					aria-hidden="true"
					className="absolute -top-px left-0 h-1 w-full bg-primary"
				/>
			) : null}
			<div className="flex flex-col gap-6 p-6 sm:p-8">
				<div className="flex items-start justify-between gap-4">
					<div className="flex flex-col gap-1">
						<p className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
							{plan.label}
						</p>
						<h2
							id={`plan-${plan.id}`}
							className="text-2xl font-semibold text-foreground"
						>
							{plan.name}
						</h2>
					</div>
					{featured ? (
						<Badge className="h-6 px-2.5 text-[11px] uppercase">
							Recommended
						</Badge>
					) : null}
				</div>
				<p className="text-[15px]/relaxed text-muted-foreground">
					{plan.description}
				</p>
				<div className="flex flex-col gap-2 border-y py-6">
					<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
						<span className="font-mono text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
							{formatCurrency(plan.price, plan.currency)}
						</span>
						<span className="text-sm text-muted-foreground">
							{plan.currency}
						</span>
						{plan.isIllustrative ? (
							<Badge
								variant="outline"
								className="h-6 border-highlight-strong/40 px-2 text-[11px] text-highlight-strong"
							>
								Illustrative price
							</Badge>
						) : null}
					</div>
					<p className="text-sm text-muted-foreground">{plan.billingNote}</p>
				</div>
				<Button
					size="xl"
					variant={featured ? "default" : "outline"}
					className="w-full"
					onClick={() => onSelect(plan)}
				>
					{plan.ctaLabel}
				</Button>
			</div>
			<div className="flex flex-1 flex-col gap-4 border-t bg-surface p-6 sm:p-8">
				<p className="text-sm font-medium text-foreground">
					{featured ? "Everything in Skill Check, plus:" : "Includes:"}
				</p>
				<ul className="flex flex-col gap-3">
					{plan.features.map((feature) => (
						<li key={feature.text} className="flex gap-3 text-[15px]">
							<CheckIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span className="flex flex-col">
								<span className="text-foreground">{feature.text}</span>
								{feature.note ? (
									<span className="text-[13px] text-highlight-strong">
										{feature.note}
									</span>
								) : null}
							</span>
						</li>
					))}
				</ul>
			</div>
		</article>
	);
}

import {
	ArrowRightIcon,
	BarChart3Icon,
	CheckIcon,
	LayersIcon,
} from "lucide-react";
import type { PricingPlan } from "@/api/contracts/pricing";
import AppLink from "@/components/shared/AppLink";
import { ErrorState } from "@/components/shared/QueryState";
import SectionHeading from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";

type PricingPreviewSectionProps = {
	plans?: PricingPlan[];
	isPending: boolean;
	isError: boolean;
	onRetry: () => void;
	diagnosticHref: string;
};

function selectPreviewFeatures(plan: PricingPlan) {
	if (plan.id === "free") {
		return plan.features.length >= 6
			? plan.features.slice(3, 6)
			: plan.features.slice(0, 3);
	}
	const curated = [plan.features[0], plan.features[3], plan.features[5]].filter(
		(item): item is PricingPlan["features"][number] => Boolean(item),
	);
	return curated.length === 3 ? curated : plan.features.slice(0, 3);
}

export default function PricingPreviewSection({
	plans,
	isPending,
	isError,
	onRetry,
	diagnosticHref,
}: PricingPreviewSectionProps) {
	return (
		<section
			aria-labelledby="pricing-preview-title"
			className="border-t bg-surface/60 py-16 sm:py-20 lg:py-24"
		>
			<div className="container-site">
				<SectionHeading
					id="pricing-preview-title"
					title="Start free. Upgrade when you're ready."
					align="center"
				/>

				{isPending ? (
					<div
						role="status"
						aria-live="polite"
						aria-label="Loading plans"
						className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2 lg:mt-12"
					>
						<Skeleton className="h-64 w-full rounded-none" />
						<Skeleton className="h-64 w-full rounded-none" />
					</div>
				) : null}

				{isError ? (
					<div className="mx-auto mt-10 max-w-4xl">
						<ErrorState onRetry={onRetry} />
					</div>
				) : null}

				{plans && plans.length > 0 ? (
					<div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2 lg:mt-12">
						{plans.map((plan) => {
							const isFree = plan.id === "free";
							const Icon = isFree ? BarChart3Icon : LayersIcon;
							const title = isFree ? "Free Skill Check" : plan.name;
							const previewFeatures = selectPreviewFeatures(plan);

							return (
								<article
									key={plan.id}
									aria-labelledby={`home-plan-${plan.id}`}
									className="flex flex-col justify-between gap-6 border border-border bg-background p-6 sm:p-8"
								>
									<div className="flex items-start gap-4">
										<span className="flex size-10 shrink-0 items-center justify-center border border-border bg-secondary text-primary">
											<Icon className="size-5" aria-hidden="true" />
										</span>
										<div className="flex min-w-0 flex-1 flex-col gap-4">
											<div>
												<h3
													id={`home-plan-${plan.id}`}
													className="text-lg font-bold text-foreground"
												>
													{title}
												</h3>
												<p className="mt-0.5 text-xs text-muted-foreground">
													{plan.billingNote}
												</p>
											</div>

											<ul className="flex flex-col gap-2.5">
												{previewFeatures.map((feature) => (
													<li
														key={feature.text}
														className="flex items-start gap-2.5 text-sm text-foreground"
													>
														<CheckIcon
															aria-hidden="true"
															className="mt-0.5 size-4 shrink-0 text-primary"
														/>
														<span>
															{feature.text}
															{feature.note ? (
																<span className="ml-1 text-xs text-muted-foreground">
																	({feature.note})
																</span>
															) : null}
														</span>
													</li>
												))}
											</ul>
										</div>
									</div>

									<div className="pl-0 sm:pl-14">
										{isFree ? (
											<Button asChild size="xl" className="w-full">
												<AppLink href={diagnosticHref}>
													Start Free
													<ArrowRightIcon
														aria-hidden="true"
														data-icon="inline-end"
													/>
												</AppLink>
											</Button>
										) : (
											<Button
												asChild
												variant="outline"
												size="xl"
												className="w-full"
											>
												<AppLink href={ROUTES.pricing}>
													View Pricing
													<ArrowRightIcon
														aria-hidden="true"
														data-icon="inline-end"
													/>
												</AppLink>
											</Button>
										)}
									</div>
								</article>
							);
						})}
					</div>
				) : null}
			</div>
		</section>
	);
}

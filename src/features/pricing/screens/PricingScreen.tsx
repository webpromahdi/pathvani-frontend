"use client";

import { InfoIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { PricingPlan } from "@/api/contracts/pricing";
import FaqAccordion from "@/components/shared/FaqAccordion";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import SectionHeading from "@/components/shared/SectionHeading";
import { LEARNER_ROUTES, ROUTES } from "@/config/routes";
import { useDiagnosticHref } from "@/features/auth/hooks/use-diagnostic-href";
import { useSession } from "@/features/auth/hooks/use-session";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import PlanCard from "@/features/pricing/components/PlanCard";
import PricingPolicies from "@/features/pricing/components/PricingPolicies";
import { usePricing } from "@/features/pricing/hooks/use-pricing";

export default function PricingView() {
	const router = useRouter();
	const pricing = usePricing();
	const { user } = useSession();
	const isLearner = user?.role === "learner";
	const journey = useLearnerJourney(isLearner);
	const diagnosticHref = useDiagnosticHref();

	const enrollment = journey.data?.enrollment ?? null;
	const activePaid = journey.data?.subscription?.hasActivePaidPass ?? false;
	const expiredPaid = journey.data?.subscription?.isPassExpired ?? false;

	const handleSelect = (plan: PricingPlan) => {
		if (plan.id === "free") {
			router.push(diagnosticHref);
			return;
		}
		if (!user) {
			router.push(`${ROUTES.register}?plan=${plan.id}`);
			return;
		}
		if (user.role !== "learner") {
			toast.info("The 3-Month Pass is available to learner accounts only.");
			return;
		}
		if (activePaid) {
			router.push(LEARNER_ROUTES.account);
			return;
		}
		if (!enrollment) {
			toast.info(
				"Select a Career Track first to continue to the 3-Month Pass.",
			);
			router.push(LEARNER_ROUTES.onboardingTrack);
			return;
		}
		router.push(LEARNER_ROUTES.checkout);
	};

	const resolvePlanForLearner = (plan: PricingPlan): PricingPlan => {
		if (plan.id !== "three-month-pass" || !isLearner) return plan;
		if (activePaid) {
			return { ...plan, ctaLabel: "Manage Pass" };
		}
		if (expiredPaid) {
			return { ...plan, ctaLabel: "Renew Preparation Access" };
		}
		return plan;
	};

	return (
		<>
			<section className="border-b bg-surface">
				<div className="container-site py-16 text-center sm:py-20 lg:py-24">
					<SectionHeading
						as="h1"
						eyebrow="Pricing"
						title="Start free. Upgrade when you're ready."
						description="Start with a free Skill Check, then choose a one-time 3-Month Pass for structured preparation and professional verification."
						align="center"
					/>
				</div>
			</section>

			<section
				aria-label="Plans"
				className="container-site -mt-px py-14 sm:py-16 lg:py-20"
			>
				{pricing.isPending ? <LoadingState label="Loading plans" /> : null}
				{pricing.isError ? (
					<ErrorState onRetry={() => pricing.refetch()} />
				) : null}
				{pricing.data ? (
					<>
						<div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2 lg:gap-8">
							{pricing.data.plans.map((plan) => (
								<PlanCard
									key={plan.id}
									plan={resolvePlanForLearner(plan)}
									onSelect={handleSelect}
								/>
							))}
						</div>
						<p className="mx-auto mt-6 flex max-w-5xl items-start gap-2 text-sm text-muted-foreground">
							<InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							Prices are shown in Bangladeshi Taka (BDT) and are illustrative
							only. Final pricing has not been approved and may change before
							launch.
						</p>
					</>
				) : null}
			</section>

			{pricing.data ? (
				<>
					<section
						aria-labelledby="policies-title"
						className="border-t py-20 sm:py-24"
					>
						<div className="container-site flex flex-col gap-10">
							<SectionHeading
								id="policies-title"
								eyebrow="Important to know"
								title="Clear terms, no surprises"
								description="Some of what Pathvani offers is earned through progress and assessment, never bought."
							/>
							<PricingPolicies policies={pricing.data.policies} />
						</div>
					</section>
					<section
						aria-labelledby="pricing-faq-title"
						className="border-t py-20 sm:py-24"
					>
						<div className="container-site grid gap-10 lg:grid-cols-12 lg:gap-16">
							<div className="lg:col-span-4 lg:self-center">
								<SectionHeading
									id="pricing-faq-title"
									eyebrow="FAQ"
									title="Pricing questions"
									description="Answers about payment, eligibility and access."
								/>
							</div>
							<FaqAccordion
								items={pricing.data.faqs}
								className="lg:col-span-7 lg:col-start-6"
							/>
						</div>
					</section>
				</>
			) : null}
		</>
	);
}

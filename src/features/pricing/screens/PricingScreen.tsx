"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { PricingPlan } from "@/api/contracts/pricing";
import { ErrorState } from "@/components/shared/QueryState";
import SectionHeading from "@/components/shared/SectionHeading";
import { Skeleton } from "@/components/ui/skeleton";
import { LEARNER_ROUTES, ROUTES } from "@/config/routes";
import { useDiagnosticHref } from "@/features/auth/hooks/use-diagnostic-href";
import { useSession } from "@/features/auth/hooks/use-session";
import {
	useActiveEnrollment,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";
import PlanCard from "@/features/pricing/components/PlanCard";
import PlanComparisonTable from "@/features/pricing/components/PlanComparisonTable";
import PricingFaqSection from "@/features/pricing/components/PricingFaqSection";
import PricingHero from "@/features/pricing/components/PricingHero";
import PricingPolicies from "@/features/pricing/components/PricingPolicies";
import PricingSupportCta from "@/features/pricing/components/PricingSupportCta";
import { usePricing } from "@/features/pricing/hooks/use-pricing";

export default function PricingView() {
	const router = useRouter();
	const pricing = usePricing();
	const { user } = useSession();
	const isLearner = user?.role === "learner";
	const journey = useLearnerJourney(isLearner);
	const activeEnrollment = useActiveEnrollment(isLearner);
	const diagnosticHref = useDiagnosticHref();

	const enrollment = activeEnrollment.data ?? journey.data?.enrollment ?? null;
	const activePaid = journey.data?.subscription?.hasActivePaidPass ?? false;
	const expiredPaid = journey.data?.subscription?.isPassExpired ?? false;

	const freePlan = pricing.data?.plans.find((plan) => plan.id === "free");
	const paidPlan = pricing.data?.plans.find(
		(plan) => plan.id === "three-month-pass",
	);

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
			router.push(LEARNER_ROUTES.subscription);
			return;
		}
		if (!enrollment) {
			toast.info(
				"Select a Career Track first to continue to the 3-Month Pass.",
			);
			router.push(LEARNER_ROUTES.onboardingTrack);
			return;
		}
		router.push(LEARNER_ROUTES.subscription);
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
			<PricingHero durationDays={paidPlan?.durationDays} />

			<section
				aria-label="Plans"
				className="bg-background py-12 sm:py-16 lg:py-16"
			>
				<div className="container-site">
					{pricing.isPending ? (
						<div
							role="status"
							aria-live="polite"
							aria-label="Loading plans"
							className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8"
						>
							<Skeleton className="h-[460px] w-full rounded-none" />
							<Skeleton className="h-[460px] w-full rounded-none" />
						</div>
					) : null}

					{pricing.isError ? (
						<ErrorState onRetry={() => pricing.refetch()} />
					) : null}

					{pricing.data ? (
						<div className="mx-auto grid max-w-5xl grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:gap-8">
							{pricing.data.plans.map((plan) => (
								<PlanCard
									key={plan.id}
									plan={resolvePlanForLearner(plan)}
									onSelect={handleSelect}
								/>
							))}
						</div>
					) : null}
				</div>
			</section>

			{pricing.data ? (
				<>
					<PlanComparisonTable
						groups={pricing.data.comparisonGroups}
						footnote={pricing.data.comparisonFootnote}
						freePlanName={freePlan?.name ?? "Skill Check"}
						paidPlanName={paidPlan?.name ?? "3-Month Pass"}
					/>

					<section
						aria-labelledby="policies-title"
						className="border-t bg-surface py-16 sm:py-20 lg:py-24"
					>
						<div className="container-site flex flex-col gap-10">
							<SectionHeading
								id="policies-title"
								eyebrow="Important to know"
								title="Clear terms, no surprises"
							/>
							<PricingPolicies policies={pricing.data.policies} />
						</div>
					</section>

					<PricingFaqSection items={pricing.data.faqs} />
				</>
			) : null}

			<PricingSupportCta diagnosticHref={diagnosticHref} />
		</>
	);
}

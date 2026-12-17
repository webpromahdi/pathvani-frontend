"use client";

import { useDiagnosticHref } from "@/features/auth/hooks/use-diagnostic-href";
import FinalCtaSection from "@/features/marketing/components/FinalCtaSection";
import HeroSection from "@/features/marketing/components/HeroSection";
import PricingPreviewSection from "@/features/marketing/components/PricingPreviewSection";
import { usePricing } from "@/features/pricing/hooks/use-pricing";

export function HomeHeroIsland() {
	const diagnosticHref = useDiagnosticHref();
	return <HeroSection diagnosticHref={diagnosticHref} />;
}

export function HomePricingPreviewIsland() {
	const diagnosticHref = useDiagnosticHref();
	const pricing = usePricing();
	return (
		<PricingPreviewSection
			plans={pricing.data?.plans}
			isPending={pricing.isPending}
			isError={pricing.isError}
			onRetry={() => pricing.refetch()}
			diagnosticHref={diagnosticHref}
		/>
	);
}

export function HomeFinalCtaIsland() {
	const diagnosticHref = useDiagnosticHref();
	return <FinalCtaSection diagnosticHref={diagnosticHref} />;
}

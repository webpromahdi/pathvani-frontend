"use client";

import { useDiagnosticHref } from "@/features/auth/hooks/use-diagnostic-href";
import FinalCtaSection from "@/features/marketing/components/FinalCtaSection";
import HeroSection from "@/features/marketing/components/HeroSection";

export function HomeHeroIsland() {
	const diagnosticHref = useDiagnosticHref();
	return <HeroSection diagnosticHref={diagnosticHref} />;
}

export function HomeFinalCtaIsland() {
	const diagnosticHref = useDiagnosticHref();
	return <FinalCtaSection diagnosticHref={diagnosticHref} />;
}

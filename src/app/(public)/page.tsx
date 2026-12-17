import { homeFaqs, journeyStages, whyPathvaniBenefits } from "@/config/site";
import FaqSection from "@/features/marketing/components/FaqSection";
import {
	HomeFinalCtaIsland,
	HomeHeroIsland,
	HomePricingPreviewIsland,
} from "@/features/marketing/components/HomeDiagnosticIslands";
import HowItWorksSection from "@/features/marketing/components/HowItWorksSection";
import ReadinessProofSection from "@/features/marketing/components/ReadinessProofSection";
import WhyPathvaniSection from "@/features/marketing/components/WhyPathvaniSection";

export default function HomePage() {
	return (
		<>
			<HomeHeroIsland />
			<HowItWorksSection stages={journeyStages} />
			<WhyPathvaniSection benefits={whyPathvaniBenefits} />
			<ReadinessProofSection />
			<HomePricingPreviewIsland />
			<FaqSection items={homeFaqs} />
			<HomeFinalCtaIsland />
		</>
	);
}

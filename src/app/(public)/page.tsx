import { homeFaqs, journeyStages, whyPathvaniBenefits } from "@/data/mocks/site-content"
import FaqSection from "@/features/marketing/components/FaqSection"
import { HomeFinalCtaIsland, HomeHeroIsland } from "@/features/marketing/components/HomeDiagnosticIslands"
import HowItWorksSection from "@/features/marketing/components/HowItWorksSection"
import StartJourneySection from "@/features/marketing/components/StartJourneySection"
import WhyPathvaniSection from "@/features/marketing/components/WhyPathvaniSection"

export default function HomePage() {
  return (
    <>
      <HomeHeroIsland />
      <HowItWorksSection stages={journeyStages} />
      <WhyPathvaniSection benefits={whyPathvaniBenefits} />
      <StartJourneySection />
      <FaqSection items={homeFaqs} />
      <HomeFinalCtaIsland />
    </>
  )
}

import { CtaSection } from "@/components/cta-section"
import { FeaturesSection } from "@/components/features-section"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { HeroSection } from "@/components/hero-section"
import { PricingSection } from "@/components/pricing-section"
import { StatsSection } from "@/components/stats-section"

export default function Page() {
  return (
    <main className="min-h-screen">
      <Header />
      <HeroSection />
      <FeaturesSection />
      <PricingSection />
      <StatsSection />
      <CtaSection />
      <Footer />
    </main>
  )
}

import {
  AchievementsSection,
  CampusesSection,
  FeaturesSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  IntroSection,
  RecruiterSection,
} from "@/components/public";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <IntroSection />
      <CampusesSection />
      <FeaturesSection />
      <HowItWorksSection />
      <RecruiterSection />
      <AchievementsSection />
      <FinalCtaSection />
    </>
  );
}

import type { Metadata } from "next";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { AchievementsGallery, PageHeader } from "@/components/public";

export const metadata: Metadata = {
  title: "Achievements",
  description: `Student achievements across hackathons, competitions, projects, internships, certifications, and placements at ${INSTITUTION_NAME} on ${PLATFORM_NAME}.`,
  alternates: { canonical: "/achievements" },
};

export default function AchievementsPage() {
  return (
    <>
      <PageHeader
        badge="Student Milestones"
        title="Student Achievements"
        description={`Explore approved student milestones across hackathons, technical competitions, projects, internships, certifications, and placements at ${INSTITUTION_NAME}.`}
      />
      <section aria-label="Achievements gallery" className="py-12 sm:py-16">
        <PageContainer>
          <AchievementsGallery />
        </PageContainer>
      </section>
    </>
  );
}

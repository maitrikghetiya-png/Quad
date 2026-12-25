import type { Metadata } from "next";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { OpportunitiesExplorer, PageHeader } from "@/components/public";

export const metadata: Metadata = {
  title: "Opportunities",
  description: `Explore internship, full-time, hackathon, workshop, and competition opportunities at ${INSTITUTION_NAME} on ${PLATFORM_NAME}.`,
  alternates: { canonical: "/opportunities" },
};

export default function OpportunitiesPage() {
  return (
    <>
      <PageHeader
        badge="Public Opportunities Directory"
        title="Opportunities"
        description={`Browse internship, full-time, part-time, hackathon, workshop, and competition opportunities across ${INSTITUTION_NAME} campuses.`}
      />
      <section aria-label="Opportunities explorer" className="py-12 sm:py-16">
        <PageContainer>
          <OpportunitiesExplorer />
        </PageContainer>
      </section>
    </>
  );
}

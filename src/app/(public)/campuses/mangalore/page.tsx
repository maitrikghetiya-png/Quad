import type { Metadata } from "next";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { CampusDetailTemplate } from "@/components/public";

export const metadata: Metadata = {
  title: "Mangalore Campus",
  description: `Mangalore campus public information page for ${INSTITUTION_NAME} on ${PLATFORM_NAME}.`,
  alternates: { canonical: "/campuses/mangalore" },
};

export default function MangaloreCampusPage() {
  return (
    <CampusDetailTemplate
      badge="Planned Rollout · Mangalore"
      title="Quad AI — Mangalore Campus"
      description={`Mangalore is architected into ${PLATFORM_NAME} from day one and will be enabled following successful validation of the Bengaluru pilot.`}
      introHeading="Campus Introduction"
      introSubheading="Architected for Phase 17 expansion"
      introParagraphs={[
        `The Mangalore campus shares the exact same ${PLATFORM_NAME} policy framework, Trust Score rules, and student protections as Bengaluru and Patna.`,
        "Campus-specific schedules, cohorts, and local drives will be activated once the Bengaluru pilot validation is complete.",
      ]}
      cityRegion="Mangalore, Karnataka"
      campusName="Mangalore"
      opportunitiesSummary={`Once activated, Mangalore students will access campus-scoped internships, remote opportunities, QuadX sessions, and final placement drives through ${PLATFORM_NAME}.`}
    />
  );
}

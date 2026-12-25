import type { Metadata } from "next";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { CampusDetailTemplate } from "@/components/public";

export const metadata: Metadata = {
  title: "Bengaluru Campus",
  description: `Bengaluru campus public information page for ${INSTITUTION_NAME} on ${PLATFORM_NAME}.`,
  alternates: { canonical: "/campuses/bengaluru" },
};

export default function BengaluruCampusPage() {
  return (
    <CampusDetailTemplate
      badge="Pilot Campus · Bengaluru"
      title="Quad AI — Bengaluru Campus"
      description={`Bengaluru is the initial pilot campus for ${PLATFORM_NAME}, supporting Day-0 student readiness, internships, QuadX sessions, and final placement drives.`}
      introHeading="Campus Introduction"
      introSubheading="Pilot & validation campus"
      introParagraphs={[
        `Under ${PLATFORM_NAME}'s multi-campus launch strategy, the Bengaluru campus leads initial testing and pilot operations before Patna and Mangalore are enabled.`,
        "All opportunities, attendance tracking, Trust Score records, and placement processes follow the unified Quad AI v2.0 policy and the Bengaluru Campus Schedule.",
      ]}
      cityRegion="Bengaluru, Karnataka"
      campusName="Bengaluru"
      opportunitiesSummary={`Bengaluru students access campus-scoped and remote internship and placement drives, QuadX masterclasses, and hackathons through ${PLATFORM_NAME}.`}
    />
  );
}

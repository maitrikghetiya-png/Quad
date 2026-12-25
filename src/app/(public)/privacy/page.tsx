import type { Metadata } from "next";
import Link from "next/link";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/public";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy",
  description: `Privacy principles and data protection commitments for ${INSTITUTION_NAME} on ${PLATFORM_NAME}.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        badge="Data Protection · DPDPA 2023"
        title="Privacy Notice"
        description={`How ${PLATFORM_NAME} handles student, recruiter, and institutional records under ${INSTITUTION_NAME} Policy v2.0.`}
      />
      <section className="py-12 sm:py-16">
        <PageContainer className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Student & Evidence Privacy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                Students access their own records only. Medical and sensitive
                evidence is verified solely for authenticity and deleted within
                30 days of the final decision.
              </p>
              <p>
                Trust Score sheets, notices, and decisions are retained for 12
                months after graduation or departure, then deleted or
                anonymised.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Company Data Restrictions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                Companies never see a student&apos;s Trust Score, standing,
                deductions, or confidential conduct records — only submitted
                application materials and requested eligibility facts.
              </p>
              <p>
                Read the full{" "}
                <Link
                  href="/policy"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  Policy Centre
                </Link>{" "}
                for complete details.
              </p>
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  );
}

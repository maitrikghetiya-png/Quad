import type { Metadata } from "next";
import Link from "next/link";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/public";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Terms",
  description: `Platform usage terms and policy alignment for ${INSTITUTION_NAME} on ${PLATFORM_NAME}.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <PageHeader
        badge="Platform Terms"
        title="Terms of Use"
        description={`General terms governing access to ${PLATFORM_NAME} for ${INSTITUTION_NAME} students, staff, and partners.`}
      />
      <section className="py-12 sm:py-16">
        <PageContainer className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Policy Governance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                All student opportunities, internships, attendance, and final
                placement workflows are governed by the active{" "}
                <Link
                  href="/policy"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  Quad AI Placement Policy (v2.0)
                </Link>
                .
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Appropriate Use</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                Users must provide accurate information and respect campus-level
                access boundaries. Formal institutional legal terms are subject
                to confirmation by Quad AI leadership.
              </p>
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  );
}

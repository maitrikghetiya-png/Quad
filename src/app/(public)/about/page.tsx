import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, Globe2, GraduationCap, Layers } from "lucide-react";
import { CAMPUS_LIST } from "@/config";
import { INSTITUTION_NAME, PLATFORM_DOMAIN, PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/public";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About",
  description: `Learn about ${PLATFORM_NAME}, the centralized student opportunities and placement management platform for ${INSTITUTION_NAME}.`,
  alternates: { canonical: "/about" },
};

const OBJECTIVES = [
  "Student management",
  "Student profiles and CVs",
  "Internship and job opportunities",
  "Placement management",
  "Company CRM",
  "Applications and interviews",
  "Trust Score accountability",
  "Session attendance",
  "Student support",
  "Conduct and appeals",
  "Analytics and reporting",
  "Multi-campus administration",
];

const STUDENT_BENEFITS = [
  "Single portal for profiles, CVs, verified documents, and opportunity applications.",
  "Transparent Trust Score ledger (0–120) with clear earning rules, grace passes, and recovery paths.",
  "Fair due process: written notices, response windows, and independent appeals.",
  "Protected channels for raising welfare, safety, or process concerns.",
];

const RECRUITER_BENEFITS = [
  "Centralized coordination across Bengaluru, Patna, and Mangalore campuses.",
  "Clear eligibility verification and structured Open, Standard, and Premium drive tiers.",
  "Predictable candidate commitment backed by one-offer and 1.5× upgrade rules.",
  "Consistent scheduling and interview coordination via the Partnerships Team.",
];

const ECOSYSTEM_GROUPS = [
  {
    name: "Public Website",
    scope: "Unauthenticated",
    summary: "Institutional overview, campus profiles, recruiter info, public opportunities, and published policy.",
  },
  {
    name: "Student Portal",
    scope: "Student (Self-Only)",
    summary: "Dashboard, Profile, Documents, CV, Trust Score, Applications, Attendance, Offers, and Policy Centre.",
  },
  {
    name: "Placement Management",
    scope: "Coordinators & Partnerships",
    summary: "Company CRM, Drives, Eligibility, ATS, Shortlisting, Interviews, Offers, and Placement Reports.",
  },
  {
    name: "Student Success",
    scope: "Student Success Team",
    summary: "Attendance tracking, valid-reason claims, notices, recovery plans, and welfare check-ins.",
  },
  {
    name: "Faculty & Academic Admin",
    scope: "Academic Scope",
    summary: "Academic calendars, batch rosters, approved academic records, and authorized cohort reports.",
  },
  {
    name: "Governance & Administration",
    scope: "Restricted / Auditable",
    summary: "Conduct Panel & independent Appeals workflows, multi-campus configuration, policy versions, and audit logs.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        badge={`${INSTITUTION_NAME} · ${PLATFORM_DOMAIN}`}
        title={`About ${PLATFORM_NAME}`}
        description={`A centralized platform for student management, internships, placement opportunities, recruiter relationships, student development, and multi-campus administration.`}
      />

      {/* What is QUAD CSE? & Why the platform exists */}
      <section aria-labelledby="what-why-heading" className="border-b border-border py-12 sm:py-16">
        <PageContainer className="grid gap-6 lg:grid-cols-2">
          <Card variant="default">
            <CardHeader>
              <CardTitle id="what-why-heading">What is {PLATFORM_NAME}?</CardTitle>
              <CardDescription>Unified institutional infrastructure</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                {PLATFORM_NAME} is {INSTITUTION_NAME}&apos;s dedicated platform for managing student
                career readiness, internships, final placements, and partner relationships across
                all campuses under one consistent policy framework.
              </p>
              <p>
                It connects students, Placement Coordinators, Partnerships, Student Success,
                Faculty, and Governance teams through role-scoped, campus-aware workflows.
              </p>
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader>
              <CardTitle>Why the platform exists</CardTitle>
              <CardDescription>Built on partner trust and student fairness</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                Every internship, hackathon seat, and industry session relies on trust with a
                company, speaker, or organiser. When commitments are missed without notice, that
                trust erodes for every student.
              </p>
              <p>
                {PLATFORM_NAME} makes expectations visible from Day 0, rewards reliability, and
                ensures every student has clear notice, support, and a fair recovery path.
              </p>
            </CardContent>
          </Card>
        </PageContainer>
      </section>

      {/* Platform objectives */}
      <section aria-labelledby="objectives-heading" className="border-b border-border bg-muted/20 py-12 sm:py-16">
        <PageContainer className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 id="objectives-heading">Platform objectives</h2>
            <p className="text-muted-foreground">
              Twelve core operational pillars supporting the full student lifecycle.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {OBJECTIVES.map((objective, idx) => (
              <div
                key={objective}
                className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground"
              >
                <span className="font-mono text-xs text-muted-foreground">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span>{objective}</span>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Student & Recruiter benefits */}
      <section aria-labelledby="benefits-heading" className="border-b border-border py-12 sm:py-16">
        <PageContainer className="space-y-6">
          <h2 id="benefits-heading" className="sr-only">
            Student and Recruiter Benefits
          </h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card variant="elevated">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <GraduationCap className="size-4 text-muted-foreground" aria-hidden="true" />
                  <CardTitle>Student benefits</CardTitle>
                </div>
                <CardDescription>Clarity, support, and fair opportunity</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {STUDENT_BENEFITS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card variant="elevated">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Building2 className="size-4 text-muted-foreground" aria-hidden="true" />
                  <CardTitle>Recruiter benefits</CardTitle>
                </div>
                <CardDescription>Structured multi-campus hiring</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {RECRUITER_BENEFITS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </PageContainer>
      </section>

      {/* Multi-campus approach */}
      <section aria-labelledby="multicampus-heading" className="border-b border-border bg-muted/20 py-12 sm:py-16">
        <PageContainer className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <Globe2 className="size-3.5" aria-hidden="true" />
                <span>Multi-Campus Approach</span>
              </div>
              <h2 id="multicampus-heading">One architecture. Phased rollout.</h2>
              <p className="text-muted-foreground">
                {PLATFORM_NAME} is architected for all three campuses from day one. Bengaluru
                serves as the initial pilot campus, followed by Patna and Mangalore after
                validation.
              </p>
            </div>
            <Button variant="outline" nativeButton={false} render={<Link href="/campuses" />}>
              Explore Campuses
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {CAMPUS_LIST.map((campus) => (
              <Card key={campus.code}>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle>{campus.name}</CardTitle>
                  <Badge variant={campus.enabledForPilot ? "default" : "outline"}>
                    {campus.enabledForPilot ? "Pilot Campus" : "Planned"}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <Link
                    href={`/campuses/${campus.code}`}
                    className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
                  >
                    View {campus.name} campus →
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Platform ecosystem */}
      <section aria-labelledby="ecosystem-heading" className="border-b border-border py-12 sm:py-16">
        <PageContainer className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <Layers className="size-3.5" aria-hidden="true" />
              <span>Platform Ecosystem</span>
            </div>
            <h2 id="ecosystem-heading">Role-scoped module architecture</h2>
            <p className="text-muted-foreground">
              Public pages remain strictly separated from authenticated portals under
              least-privilege access control.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ECOSYSTEM_GROUPS.map((group) => (
              <Card key={group.name}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{group.name}</CardTitle>
                    <Badge variant="secondary">{group.scope}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{group.summary}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Contact CTA */}
      <section aria-labelledby="about-cta-heading" className="py-12 sm:py-16">
        <PageContainer>
          <Card variant="muted">
            <CardContent className="flex flex-col items-start justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <h2 id="about-cta-heading">Have questions or looking to partner?</h2>
                <p className="text-sm text-muted-foreground">
                  Reach out to the Partnerships Team or review the published placement policy.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button nativeButton={false} render={<Link href="/contact" />}>
                  <span>Contact Us</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
                <Button variant="outline" nativeButton={false} render={<Link href="/policy" />}>
                  View Policy
                </Button>
              </div>
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award, BookOpen, Building2, Mail } from "lucide-react";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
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
  title: "Placements",
  description: `Placement overview, recruitment process, preparation stages, and verified outcome placeholders for ${INSTITUTION_NAME} on ${PLATFORM_NAME}.`,
  alternates: { canonical: "/placements" },
};

const PLACEMENT_METRIC_SLOTS = [
  "Placement Percentage",
  "Average Package",
  "Highest Package",
  "Recruiter Count",
  "Students Placed",
];

const RECRUITMENT_STAGES = [
  {
    step: "01",
    title: "Registration & Eligibility",
    description:
      "Final-year students register via the Placement Registration Form and meet drive tier, Trust Score, and 80% career prep attendance requirements.",
  },
  {
    step: "02",
    title: "Drive Announcement",
    description:
      "Drives are published as Open, Standard, or Premium with role, fixed & total CTC, location, joining window, and selection rounds.",
  },
  {
    step: "03",
    title: "Shortlisting & Interviews",
    description:
      "Students apply to roles they intend to accept; shortlists and interview schedules are coordinated with companies.",
  },
  {
    step: "04",
    title: "Offer & Joining",
    description:
      "Written offers carry a 48-hour response window. Accepted offers follow the one-offer rule (with a single 1.5× upgrade option).",
  },
];

const PREP_STAGES = [
  {
    stage: "Foundations",
    summary: "QuadX sessions, industry immersions, first CV and LinkedIn profile, campus events.",
  },
  {
    stage: "Internship Readiness",
    summary: "Hackathons, first internship, mock interviews, and project portfolio building.",
  },
  {
    stage: "Domain Depth",
    summary: "Role-focused internships, industry mentorship, and technical competitions.",
  },
  {
    stage: "Final Placements",
    summary: "Interview preparation, shortlist support, and the final placement season.",
  },
];

const FAQS = [
  {
    q: "Does Quad guarantee a placement or internship?",
    a: "Quad supports every student from Day 0 through graduation, but does not guarantee a job or internship to any student.",
  },
  {
    q: "How does the one-offer rule work?",
    a: "Once you accept a final placement offer (Quad drive, PPO, or off-campus), you are placed and must withdraw from other ongoing processes within 24 hours, unless a process qualifies as a 1.5× fixed CTC upgrade.",
  },
  {
    q: "When do PPOs and off-campus offers need to be declared?",
    a: "Both PPOs and off-campus written offers must be declared within 3 working days of receiving them in writing.",
  },
  {
    q: "Where are verified placement statistics published?",
    a: "Official, verified placement statistics will be published on this page once confirmed by Quad AI leadership.",
  },
];

export default function PlacementsPage() {
  return (
    <>
      <PageHeader
        badge="Placement Outcomes & Process"
        title="Placements"
        description={`Placement overview, preparation framework, recruitment process, and verified outcome placeholders for ${INSTITUTION_NAME}.`}
      />

      {/* Placement overview (placeholders only — no invented statistics) */}
      <section
        aria-labelledby="placement-overview"
        className="border-b border-border py-12 sm:py-16"
      >
        <PageContainer className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 id="placement-overview">Placement overview</h2>
            <p className="text-muted-foreground">
              Verified institutional placement statistics will be published here
              once confirmed. No unverified or estimated figures are displayed.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PLACEMENT_METRIC_SLOTS.map((metric) => (
              <Card key={metric} variant="outline" className="border-dashed">
                <CardHeader className="pb-2">
                  <Badge variant="outline" className="w-fit">
                    Pending Verification
                  </Badge>
                  <CardTitle className="pt-1 text-sm">{metric}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-lg font-semibold text-muted-foreground">
                    TBD
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Verified data will be published later.
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Recruitment process */}
      <section
        aria-labelledby="recruitment-process"
        className="border-b border-border bg-muted/20 py-12 sm:py-16"
      >
        <PageContainer className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 id="recruitment-process">Recruitment process</h2>
            <p className="text-muted-foreground">
              Governed by the Quad AI Student Opportunities, Internships &
              Placement Policy (v2.0).
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {RECRUITMENT_STAGES.map((item) => (
              <Card key={item.step}>
                <CardHeader className="space-y-2">
                  <Badge variant="secondary" className="w-fit font-mono">
                    Step {item.step}
                  </Badge>
                  <CardTitle>{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Recruiter information & Placement preparation */}
      <section
        aria-labelledby="prep-and-recruiters"
        className="border-b border-border py-12 sm:py-16"
      >
        <PageContainer className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card variant="default">
            <CardHeader>
              <CardTitle
                id="prep-and-recruiters"
                className="flex items-center gap-2"
              >
                <BookOpen className="size-4 text-muted-foreground" aria-hidden="true" />
                <span>Placement preparation (Day 0 to Graduation)</span>
              </CardTitle>
              <CardDescription>
                Four progressive readiness stages across B.Tech and BBA cohorts
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {PREP_STAGES.map((item) => (
                <div
                  key={item.stage}
                  className="rounded-lg border border-border bg-muted/20 p-3.5"
                >
                  <p className="text-sm font-semibold text-foreground">
                    {item.stage}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.summary}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="size-4 text-muted-foreground" aria-hidden="true" />
                <span>Recruiter information</span>
              </CardTitle>
              <CardDescription>
                Partnering with Quad AI across three campuses
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>
                Recruiting partners work with the Partnerships Team to run Open,
                Standard, and Premium drives across Bengaluru, Patna, and
                Mangalore.
              </p>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/recruiters" />}
              >
                <span>View Recruiter Guide</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>
        </PageContainer>
      </section>

      {/* Student success stories & Placement achievements (placeholders only) */}
      <section
        aria-labelledby="stories-achievements"
        className="border-b border-border bg-muted/20 py-12 sm:py-16"
      >
        <PageContainer className="grid gap-6 lg:grid-cols-2">
          <Card variant="outline" className="border-dashed">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle id="stories-achievements">
                  Student success stories
                </CardTitle>
                <Badge variant="outline">Placeholder</Badge>
              </div>
              <CardDescription>
                Verified student journeys will be published with consent.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              No unverified or fictional student stories are displayed. Verified
              stories will appear here after cohort placement cycles conclude.
            </CardContent>
          </Card>

          <Card variant="outline" className="border-dashed">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Award className="size-4 text-muted-foreground" aria-hidden="true" />
                  <span>Placement achievements</span>
                </CardTitle>
                <Badge variant="outline">Placeholder</Badge>
              </div>
              <CardDescription>
                Verified placement milestones and recognitions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                Verified placement achievements will be published here once
                confirmed.
              </p>
              <Link
                href="/achievements"
                className="inline-block text-xs font-medium text-foreground underline underline-offset-4"
              >
                View Student Achievements →
              </Link>
            </CardContent>
          </Card>
        </PageContainer>
      </section>

      {/* FAQs */}
      <section
        aria-labelledby="placements-faq"
        className="border-b border-border py-12 sm:py-16"
      >
        <PageContainer className="space-y-6">
          <h2 id="placements-faq">Frequently asked questions</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {FAQS.map((faq) => (
              <Card key={faq.q}>
                <CardHeader>
                  <CardTitle className="text-base">{faq.q}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {faq.a}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Recruiter contact CTA */}
      <section aria-labelledby="placements-cta" className="py-12 sm:py-16">
        <PageContainer>
          <Card variant="elevated" className="bg-muted/40">
            <CardContent className="flex flex-col items-start justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <h2 id="placements-cta">Interested in hiring Quad AI students?</h2>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Contact our Partnerships Team at partnerships@quadcse.com.
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button nativeButton={false} render={<Link href="/recruiters#enquiry" />}>
                  <span>Submit Recruiter Enquiry</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
                <Button variant="outline" nativeButton={false} render={<Link href="/policy" />}>
                  Read Policy
                </Button>
              </div>
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  );
}

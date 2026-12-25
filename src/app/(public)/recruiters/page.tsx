import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { CAMPUS_LIST } from "@/config";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { RecruiterEnquiryForm } from "@/components/forms";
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
  title: "Recruiters",
  description: `Partner with ${INSTITUTION_NAME} through ${PLATFORM_NAME} across Bengaluru, Patna, and Mangalore.`,
  alternates: { canonical: "/recruiters" },
};

const HIRING_BENEFITS = [
  {
    title: "Structured Drive Tiers",
    description:
      "Run Open, Standard, or Premium drives with clear eligibility rules and transparent student expectations.",
  },
  {
    title: "Reliable Candidate Commitment",
    description:
      "Students are guided by a clear one-offer rule and structured withdrawal deadlines so processes stay predictable.",
  },
  {
    title: "Single Partnerships Desk",
    description:
      "Coordinate drive announcements, shortlists, interview slots, and offer confirmations through one dedicated team.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Share Requirement",
    description:
      "Provide role details, fixed & total CTC, location, joining window, eligibility criteria, and selection rounds.",
  },
  {
    step: "02",
    title: "Drive Announcement",
    description:
      "The Partnerships Team classifies the drive tier and publishes the official notice to eligible campuses and batches.",
  },
  {
    step: "03",
    title: "Shortlisting & Interviews",
    description:
      "Receive verified applicant packets, conduct assessments/interviews, and coordinate slots through Placement Coordinators.",
  },
  {
    step: "04",
    title: "Written Offer & Joining",
    description:
      "Written offers are relayed to students (48-hour response window) with tracked acceptance and joining confirmation.",
  },
];

const FAQS = [
  {
    q: "Which campuses can recruiters hire from?",
    a: "QUAD CSE supports Bengaluru (initial pilot campus), Patna, and Mangalore. Drives can target one campus, multiple campuses, or remote roles.",
  },
  {
    q: "How does the one-offer and upgrade policy work?",
    a: "Once a final-year student accepts an offer, they are placed and withdraw from other processes within 24 hours — unless eligible for a single 1.5× fixed CTC upgrade within policy cut-off dates.",
  },
  {
    q: "Do companies see student Trust Scores or internal conduct records?",
    a: "No. Companies never see a student's Trust Score, standing, deductions, or confidential records — only submitted application materials and requested eligibility facts (such as CGPA).",
  },
  {
    q: "How can we host a QuadX session, hackathon, or internship drive?",
    a: "Submit the Recruiter Enquiry Form below or email partnerships@quadcse.com with your proposed format and timeline.",
  },
];

export default function RecruitersPage() {
  return (
    <>
      <PageHeader
        badge="Corporate & Hiring Partners"
        title={`Recruit with ${INSTITUTION_NAME}`}
        description={`Connect with prepared student talent across Bengaluru, Patna, and Mangalore through ${PLATFORM_NAME}'s centralized placement and partnerships workflow.`}
      />

      {/* Recruiter introduction & Hiring benefits */}
      <section
        aria-labelledby="recruiter-benefits"
        className="border-b border-border py-12 sm:py-16"
      >
        <PageContainer className="space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 id="recruiter-benefits">Why hire through {PLATFORM_NAME}</h2>
            <p className="text-muted-foreground">
              Every drive is backed by clear institutional policy, verified
              student records, and responsive coordination.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {HIRING_BENEFITS.map((benefit) => (
              <Card key={benefit.title} variant="default">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{benefit.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {benefit.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Multi-campus talent access */}
      <section
        aria-labelledby="talent-access"
        className="border-b border-border bg-muted/20 py-12 sm:py-16"
      >
        <PageContainer className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <Globe2 className="size-3.5" aria-hidden="true" />
              <span>Multi-Campus Talent Access</span>
            </div>
            <h2 id="talent-access">Three campuses, one coordination channel</h2>
            <p className="text-muted-foreground">
              Target campus-specific drives or open remote opportunities across
              our campus network.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {CAMPUS_LIST.map((campus) => (
              <Card key={campus.code}>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle className="flex items-center gap-2">
                    <Building2
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{campus.name}</span>
                  </CardTitle>
                  <Badge variant={campus.enabledForPilot ? "default" : "outline"}>
                    {campus.enabledForPilot ? "Pilot Active" : "Planned"}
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

      {/* Recruitment workflow */}
      <section
        aria-labelledby="recruitment-workflow"
        className="border-b border-border py-12 sm:py-16"
      >
        <PageContainer className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 id="recruitment-workflow">Recruitment workflow</h2>
            <p className="text-muted-foreground">
              A transparent four-stage process from initial requirement to
              student joining.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <Card key={item.step}>
                <CardHeader className="space-y-2">
                  <Badge variant="secondary" className="w-fit font-mono">
                    Stage {item.step}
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

      {/* Recruiter enquiry form */}
      <section
        id="enquiry"
        aria-labelledby="enquiry-heading"
        className="border-b border-border bg-muted/20 py-12 sm:py-16"
      >
        <PageContainer className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            <h2 id="enquiry-heading">Start a hiring conversation</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Complete the enquiry form to validate your hiring details. You can
              also reach our Partnerships Team directly at{" "}
              <a
                href="mailto:partnerships@quadcse.com"
                className="font-medium text-foreground underline underline-offset-4"
              >
                partnerships@quadcse.com
              </a>
              .
            </p>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
                  <span>Policy Alignment</span>
                </CardTitle>
                <CardDescription>
                  Every recruiting partner receives our placement policy summary
                  before a drive is announced.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link
                  href="/policy"
                  className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
                >
                  Read published Placement Policy →
                </Link>
              </CardContent>
            </Card>
          </div>

          <RecruiterEnquiryForm />
        </PageContainer>
      </section>

      {/* Frequently asked questions */}
      <section
        aria-labelledby="recruiter-faq"
        className="border-b border-border py-12 sm:py-16"
      >
        <PageContainer className="space-y-6">
          <h2 id="recruiter-faq">Frequently asked questions</h2>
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

      {/* Contact CTA */}
      <section aria-labelledby="recruiter-cta" className="py-12 sm:py-16">
        <PageContainer>
          <Card variant="elevated" className="bg-muted/40">
            <CardContent className="flex flex-col items-start justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <h2 id="recruiter-cta">Need direct assistance from Partnerships?</h2>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  <span>Email partnerships@quadcse.com or use our contact page.</span>
                </p>
              </div>
              <Button nativeButton={false} render={<Link href="/contact" />}>
                <span>Contact Partnerships</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  );
}

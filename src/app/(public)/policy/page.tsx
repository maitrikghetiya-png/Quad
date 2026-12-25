import type { Metadata } from "next";
import { FileDown, Lock, Scale, ShieldCheck } from "lucide-react";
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
  title: "Policy",
  description: `Official public summary of ${INSTITUTION_NAME} Student Opportunities, Internships & Placement Policy (v2.0) on ${PLATFORM_NAME}.`,
  alternates: { canonical: "/policy" },
};

const POLICY_SECTIONS = [
  {
    id: "opportunities-policy",
    title: "Student Opportunities Policy",
    summary:
      "Governs mandatory sessions (QuadX, industry immersions, career prep), opt-in events (hackathons, competitions), and selection-based opportunities across Bengaluru, Patna, and Mangalore.",
    points: [
      "Mandatory sessions are announced at least 2 working days in advance (24 hours for rescheduled sessions).",
      "Opt-in event withdrawals require 24 hours' notice (48 hours for hackathon or competition team slots).",
      "Up to 3 clean withdrawals per semester carry no deduction; from the 4th onward, each costs −3 points.",
    ],
  },
  {
    id: "placement-policy",
    title: "Placement Policy",
    summary:
      "Defines Open, Standard, and Premium drive tiers, final-year eligibility, the one-offer rule, and the single 1.5× fixed CTC upgrade path.",
    points: [
      "Final-year eligibility requires registration, 80% career prep attendance, no active pause, and meeting drive/company criteria.",
      "Written offers carry a 48-hour response window (or company's shorter deadline); verbal offers are not offers under this policy.",
      "PPOs and off-campus written offers must be declared within 3 working days.",
    ],
  },
  {
    id: "attendance-policy",
    title: "Attendance Policy",
    summary:
      "Tracks session presence via opening check-in (15 minutes before to 20 minutes after start) and closing checks (up to 15 minutes after scheduled end).",
    points: [
      "Records Present, Late entry, Early exit, or Absence using in-room or live session codes — never location tracking or photographs.",
      "Students receive 2 grace passes per semester (each unused pass adds +2 points at semester end).",
      "Valid reasons (medical, family emergency, exam clash, internship hours, travel disruption, etc.) excuse absences without deduction.",
    ],
  },
  {
    id: "trust-score",
    title: "Trust Score Overview",
    summary:
      "A 0–120 accountability score starting at 100 in Year 1, reflecting attendance, commitment, and professional conduct.",
    points: [
      "Standings: Quad Trusted (110–120), Good standing (85–109), Caution (65–84), Restricted (45–64, 30-day pause), Suspended (0–44, 60-day pause).",
      "Premium drives require a Trust Score of 95 or above and no active Premium bar.",
      "Students can earn points via internships, competitions, referrals, engagement, and full-attendance months, or recover half of eligible deductions via make-good tasks.",
    ],
  },
  {
    id: "student-rights",
    title: "Student Rights & Speaking Up",
    summary:
      "Protects honest concerns, safe internship exits, and fair treatment across every campus.",
    points: [
      "Raising an honest concern never causes a deduction, company-linked record, or loss of opportunity.",
      "Safety concerns receive acknowledgement within 1 working day; other concerns within 3 working days.",
      "Protected exits allow immediate departure from unsafe, harassing, or materially altered unpaid/paid internships without penalty.",
    ],
  },
  {
    id: "disputes-appeals",
    title: "Dispute & Appeal Process",
    summary:
      "Ensures due process: no deduction, record, or pause is final until written notice and an opportunity to respond.",
    points: [
      "Attendance entries are updated weekly and may be disputed within 5 working days (Quad errors corrected anytime in the academic year).",
      "Written notices allow 5 working days to respond (extendable by 5 for a valid reason).",
      "Appeals are heard independently by the Appeals Committee (Parts A–C, Item C4) or the Director (Conduct Panel decisions) and can never increase a consequence.",
    ],
  },
  {
    id: "privacy-info",
    title: "Privacy Information",
    summary:
      "Personal data is handled in line with applicable Indian law, including the Digital Personal Data Protection Act, 2023.",
    points: [
      "Companies never see student Trust Scores, standing, deductions, or internal conduct records.",
      "Sensitive medical evidence is viewed solely for verification and deleted within 30 days of the final decision.",
      "Trust Score sheets, notices, and decisions are retained for 12 months after graduation or departure, then deleted or anonymised.",
    ],
  },
];

export default function PolicyPage() {
  return (
    <>
      <PageHeader
        badge="Policy v2.0 · Bengaluru · Patna · Mangalore"
        title="QUAD CSE Policy Centre"
        description={`Approved public summary of the ${INSTITUTION_NAME} Student Opportunities, Internships & Placement Policy (v2.0).`}
      />

      <section aria-label="Policy sections" className="border-b border-border py-12 sm:py-16">
        <PageContainer className="grid gap-6 md:grid-cols-2">
          {POLICY_SECTIONS.map((section) => (
            <Card key={section.id} id={section.id} variant="default">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Scale className="size-4 text-muted-foreground" aria-hidden="true" />
                  <CardTitle>{section.title}</CardTitle>
                </div>
                <CardDescription>{section.summary}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {section.points.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <ShieldCheck
                        className="mt-0.5 size-4 shrink-0 text-foreground"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </PageContainer>
      </section>

      {/* Approved Policy Document Downloads (Placeholder) */}
      <section aria-labelledby="policy-downloads" className="py-12 sm:py-16">
        <PageContainer>
          <Card variant="muted">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle id="policy-downloads" className="flex items-center gap-2">
                  <FileDown className="size-4 text-muted-foreground" aria-hidden="true" />
                  <span>Approved Policy Documents</span>
                </CardTitle>
                <Badge variant="outline">v2.0 · Official PDF Pending Public Hosting</Badge>
              </div>
              <CardDescription>
                Downloadable PDF versions of the approved policy and Campus
                Schedules will be published here once hosted in public storage.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Lock className="size-3.5" aria-hidden="true" />
                <span>
                  Confidential student records, private evidence, and internal
                  staff notes are never exposed publicly.
                </span>
              </div>
              <Button variant="outline" disabled>
                Download Policy PDF (Coming Soon)
              </Button>
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  );
}

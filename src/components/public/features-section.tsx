import {
  Award,
  Briefcase,
  Building2,
  CalendarCheck,
  FileText,
  Scale,
} from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: FileText,
    title: "Student Profiles & CVs",
    description:
      "Verified academic records, structured CVs, and secure document verification.",
  },
  {
    icon: Briefcase,
    title: "Opportunities & Drives",
    description:
      "Open, Standard, and Premium internship and placement drives with transparent eligibility.",
  },
  {
    icon: Award,
    title: "Trust Score System",
    description:
      "0–120 accountability ledger with standing tiers, grace passes, and structured recovery.",
  },
  {
    icon: CalendarCheck,
    title: "Session Attendance",
    description:
      "Opening and closing verification, valid-reason claims, and timely weekly updates.",
  },
  {
    icon: Building2,
    title: "Company CRM & ATS",
    description:
      "Partner relationship tracking, shortlisting pipelines, interviews, and offer workflows.",
  },
  {
    icon: Scale,
    title: "Governance & Appeals",
    description:
      "Written notices, private evidence handling, independent appeals, and full audit trails.",
  },
];

/**
 * Section 4: Platform features grid.
 */
export function FeaturesSection() {
  return (
    <section
      aria-labelledby="features-heading"
      className="border-b border-border py-14 sm:py-16 lg:py-20"
    >
      <PageContainer className="space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Platform Capabilities
          </p>
          <h2 id="features-heading">
            Everything needed for student & placement operations.
          </h2>
          <p className="text-muted-foreground">
            Role-scoped modules designed for students, coordinators,
            partnerships, student success, faculty, and governance.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                variant="default"
                className="transition-transform duration-200 hover:-translate-y-0.5"
              >
                <CardHeader className="flex-row items-center gap-3 space-y-0">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </PageContainer>
    </section>
  );
}

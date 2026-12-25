import Link from "next/link";
import { BookOpen, Compass, Layers, Shield } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const PILLARS = [
  {
    icon: Compass,
    title: "Day-0 to Graduation",
    description:
      "Structured career readiness from foundations and hackathons to domain internships and final placements.",
  },
  {
    icon: Shield,
    title: "Transparent Policy",
    description:
      "Clear rules, written notice, and fair due process across every campus — never arbitrary decisions.",
  },
  {
    icon: Layers,
    title: "Unified Operations",
    description:
      "One system connecting students, Student Success, Faculty, Partnerships, and Governance.",
  },
  {
    icon: BookOpen,
    title: "Privacy First",
    description:
      "Least-privilege access and strict separation between student support, conduct, and recruiter views.",
  },
];

/**
 * Section 2: QUAD CSE introduction.
 */
export function IntroSection() {
  return (
    <section
      aria-labelledby="intro-heading"
      className="border-b border-border py-14 sm:py-16 lg:py-20"
    >
      <PageContainer className="space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            About QUAD CSE
          </p>
          <h2 id="intro-heading">
            Built for accountability, readiness, and fair opportunity.
          </h2>
          <p className="text-muted-foreground">
            Every internship, workshop, and placement drive rests on partner
            trust. QUAD CSE makes expectations clear, rewards consistency, and
            gives every student a structured path forward.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card
                key={pillar.title}
                variant="default"
                className="transition-transform duration-200 hover:-translate-y-0.5"
              >
                <CardHeader className="space-y-2">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <CardTitle>{pillar.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pillar.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div>
          <Link
            href="/about"
            className="text-sm font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
          >
            Learn more about QUAD CSE
          </Link>
        </div>
      </PageContainer>
    </section>
  );
}

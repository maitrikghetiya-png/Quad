import { PageContainer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STEPS = [
  {
    step: "01",
    title: "Onboard & Verify",
    description:
      "Activate your campus account, acknowledge the active placement policy, and build your profile and CV.",
  },
  {
    step: "02",
    title: "Build Readiness",
    description:
      "Attend QuadX and career prep sessions, participate in hackathons, and maintain strong Trust Score standing.",
  },
  {
    step: "03",
    title: "Apply & Interview",
    description:
      "Explore eligible Open, Standard, and Premium drives and track shortlists and interview slots in real time.",
  },
  {
    step: "04",
    title: "Accept & Launch",
    description:
      "Respond to written offers within policy deadlines, complete joining milestones, or upgrade under 1.5× rules.",
  },
];

/**
 * Section 5: How QUAD CSE works.
 */
export function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="border-b border-border bg-muted/20 py-14 sm:py-16 lg:py-20"
    >
      <PageContainer className="space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Student Journey
          </p>
          <h2 id="how-it-works-heading">How QUAD CSE works.</h2>
          <p className="text-muted-foreground">
            A clear, predictable workflow from first-day onboarding through
            internships and final placements.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => (
            <Card key={item.step} variant="default">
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
  );
}

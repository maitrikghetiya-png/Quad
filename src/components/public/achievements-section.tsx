import Link from "next/link";
import { Award, ArrowUpRight } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const ACHIEVEMENT_SLOTS = [
  {
    label: "Achievement Placeholder 01",
    category: "Hackathons & Competitions",
  },
  {
    label: "Achievement Placeholder 02",
    category: "Internships & Research",
  },
  {
    label: "Achievement Placeholder 03",
    category: "Campus & Community Leadership",
  },
];

/**
 * Section 7: Student achievements (placeholder slots only; no invented outcomes).
 */
export function AchievementsSection() {
  return (
    <section
      aria-labelledby="achievements-heading"
      className="border-b border-border bg-muted/20 py-14 sm:py-16 lg:py-20"
    >
      <PageContainer className="space-y-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Student Milestones
            </p>
            <h2 id="achievements-heading">Student achievements.</h2>
            <p className="text-muted-foreground">
              Verified, consent-approved student awards, hackathon wins, and
              internship milestones will be showcased here.
            </p>
          </div>
          <Link
            href="/achievements"
            className="inline-flex items-center gap-1 text-sm font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
          >
            <span>View achievements</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {ACHIEVEMENT_SLOTS.map((slot) => (
            <Card key={slot.label} variant="outline" className="border-dashed">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Award className="size-4 text-muted-foreground" aria-hidden="true" />
                  <Badge variant="outline">Placeholder</Badge>
                </div>
                <CardTitle className="pt-1">{slot.label}</CardTitle>
                <CardDescription>{slot.category}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Awaiting verified institutional records and student publication
                  consent.
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}

import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const RECRUITER_HIGHLIGHTS = [
  "Single coordination point across Bengaluru, Patna, and Mangalore campuses.",
  "Structured drive tiers, clear eligibility verification, and reliable candidate commitment.",
  "Transparent one-offer and 1.5× upgrade policy communicated before every drive.",
];

/**
 * Section 6: Recruiter & hiring partner section (no invented partner names).
 */
export function RecruiterSection() {
  return (
    <section
      aria-labelledby="recruiters-heading"
      className="border-b border-border py-14 sm:py-16 lg:py-20"
    >
      <PageContainer>
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div className="space-y-5">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              For Hiring Partners
            </p>
            <h2 id="recruiters-heading">
              Partner with Quad AI across all three campuses.
            </h2>
            <p className="text-muted-foreground">
              QUAD CSE streamlines campus hiring, shortlisting, and offer
              coordination while respecting strict student and partner data
              boundaries.
            </p>

            <ul className="space-y-2.5">
              {RECRUITER_HIGHLIGHTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm text-foreground"
                >
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                nativeButton={false}
                render={<Link href="/recruiters" />}
              >
                <span>Recruiter Guide</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/contact" />}
              >
                Contact Partnerships
              </Button>
            </div>
          </div>

          <Card variant="muted">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="size-4" aria-hidden="true" />
                  <span>Partner Showcase</span>
                </CardTitle>
                <Badge variant="outline">Placeholder</Badge>
              </div>
              <CardDescription>
                Approved recruiting partners and hiring drives will be displayed
                here once published.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex h-16 items-center justify-center rounded-lg border border-dashed border-border bg-background/60 px-3 text-center text-xs text-muted-foreground"
                  >
                    Partner Slot {index + 1}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </section>
  );
}

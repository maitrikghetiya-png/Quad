import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { CAMPUS_LIST } from "@/config";
import { PageContainer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * Section 3: Three-campus overview driven by centralized CAMPUS_LIST.
 */
export function CampusesSection() {
  return (
    <section
      aria-labelledby="campuses-heading"
      className="border-b border-border bg-muted/20 py-14 sm:py-16 lg:py-20"
    >
      <PageContainer className="space-y-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Multi-Campus Architecture
            </p>
            <h2 id="campuses-heading">One policy across three campuses.</h2>
            <p className="text-muted-foreground">
              Engineered for Bengaluru, Patna, and Mangalore from day one —
              piloting Bengaluru first before enabling Patna and Mangalore.
            </p>
          </div>
          <Link
            href="/campuses"
            className="inline-flex items-center gap-1 text-sm font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
          >
            <span>View campus overview</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {CAMPUS_LIST.map((campus) => (
            <Card
              key={campus.code}
              id={campus.code}
              variant="elevated"
              className="transition-transform duration-200 hover:-translate-y-0.5"
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
                    <CardTitle>{campus.name}</CardTitle>
                  </div>
                  <Badge variant={campus.enabledForPilot ? "default" : "outline"}>
                    {campus.enabledForPilot ? "Pilot Campus" : "Planned Rollout"}
                  </Badge>
                </div>
                <CardDescription>
                  {campus.enabledForPilot
                    ? "Initial validation and pilot launch campus."
                    : "Scheduled for activation following Bengaluru pilot validation."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Campus schedule, cohort metrics, and local coordinator
                  directory will appear here once published.
                </p>
              </CardContent>
              <CardFooter>
                <Link
                  href={`/campuses#${campus.code}`}
                  className="text-xs font-medium text-foreground hover:underline"
                >
                  Campus details →
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}

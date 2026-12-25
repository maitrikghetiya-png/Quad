import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import { CAMPUS_LIST } from "@/config";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/**
 * Hero section with primary headline, Login & Explore Opportunities CTAs, and campus navigation.
 */
export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border bg-gradient-to-b from-muted/50 via-background to-background py-14 sm:py-20 lg:py-24"
    >
      <PageContainer>
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-muted-foreground shadow-xs">
            <ShieldCheck className="size-3.5 text-foreground" aria-hidden="true" />
            <span>
              {INSTITUTION_NAME} · {PLATFORM_NAME}
            </span>
          </div>

          <h1
            id="hero-heading"
            className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]"
          >
            One platform. Three campuses. Every student. Every opportunity.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            The centralized student opportunities, internships, recruiter
            partnerships, and placement management platform for{" "}
            {INSTITUTION_NAME}. Built for transparent eligibility, structured
            readiness, and multi-campus scale.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="w-full sm:w-auto"
              nativeButton={false}
              render={<Link href="/opportunities" />}
            >
              <span>Explore Opportunities</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
              nativeButton={false}
              render={<Link href="/login" />}
            >
              Login to Portal
            </Button>
          </div>

          {/* Campus navigation */}
          <nav
            aria-label="Campus quick navigation"
            className="mt-10 flex flex-wrap items-center justify-center gap-2"
          >
            <span className="mr-1 text-xs font-medium text-muted-foreground">
              Campuses:
            </span>
            {CAMPUS_LIST.map((campus) => (
              <Link
                key={campus.code}
                href={`/campuses#${campus.code}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <MapPin className="size-3 text-muted-foreground" aria-hidden="true" />
                <span>{campus.name}</span>
                <Badge
                  variant={campus.enabledForPilot ? "default" : "secondary"}
                  className="ml-0.5 h-4 px-1.5 text-[10px]"
                >
                  {campus.enabledForPilot ? "Pilot" : "Planned"}
                </Badge>
              </Link>
            ))}
          </nav>
        </div>
      </PageContainer>
    </section>
  );
}

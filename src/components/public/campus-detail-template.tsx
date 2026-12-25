import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  GraduationCap,
  ImageIcon,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/public/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface CampusDetailTemplateProps {
  badge: string;
  title: string;
  description: string;
  introHeading: string;
  introSubheading: string;
  introParagraphs: string[];
  cityRegion: string;
  campusName: string;
  opportunitiesSummary: string;
}

const PHOTO_SLOTS = [
  "Campus Exterior (Placeholder)",
  "Academic & Learning Space (Placeholder)",
  "Placement & Career Session Space (Placeholder)",
];

/**
 * Shared public campus detail layout enforcing identical structure and design tokens across Bengaluru, Patna, and Mangalore.
 */
export function CampusDetailTemplate({
  badge,
  title,
  description,
  introHeading,
  introSubheading,
  introParagraphs,
  cityRegion,
  campusName,
  opportunitiesSummary,
}: CampusDetailTemplateProps) {
  return (
    <>
      <PageHeader
        badge={badge}
        title={title}
        description={description}
        backHref="/campuses"
        backLabel="All Campuses"
      />

      {/* Campus introduction & Official location */}
      <section
        aria-labelledby="campus-overview"
        className="border-b border-border py-12 sm:py-16"
      >
        <PageContainer className="grid gap-6 lg:grid-cols-2">
          <Card variant="default">
            <CardHeader>
              <CardTitle id="campus-overview">{introHeading}</CardTitle>
              <CardDescription>{introSubheading}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              {introParagraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
                <span>Official Location</span>
              </CardTitle>
              <CardDescription>
                Verified city & pending street address
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">City / Region</span>
                <span className="font-medium text-foreground">{cityRegion}</span>
              </div>
              <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3">
                <p className="text-xs font-medium text-foreground">
                  Official Campus Street Address
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Institutional confirmation required — official street address
                  will be published once supplied.
                </p>
              </div>
            </CardContent>
          </Card>
        </PageContainer>
      </section>

      {/* Campus photographs */}
      <section
        aria-labelledby="campus-photos"
        className="border-b border-border bg-muted/20 py-12 sm:py-16"
      >
        <PageContainer className="space-y-6">
          <div className="space-y-1">
            <h2 id="campus-photos">Campus Photographs</h2>
            <p className="text-sm text-muted-foreground">
              Official {campusName} campus photography will appear here once
              supplied.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PHOTO_SLOTS.map((label) => (
              <Card key={label} variant="outline" className="border-dashed pt-0">
                <div className="flex aspect-video flex-col items-center justify-center gap-2 bg-muted/40 px-4 text-center">
                  <ImageIcon
                    className="size-6 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-muted-foreground">
                    {label}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Programmes & Campus facilities */}
      <section
        aria-labelledby="campus-academics"
        className="border-b border-border py-12 sm:py-16"
      >
        <PageContainer className="grid gap-6 lg:grid-cols-2">
          <Card variant="default">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle
                  id="campus-academics"
                  className="flex items-center gap-2"
                >
                  <GraduationCap
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>Programmes</span>
                </CardTitle>
                <Badge variant="outline">Confirmation Required</Badge>
              </div>
              <CardDescription>
                Verified campus-specific programme offerings
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>
                Institutional confirmation required for the official list of
                programmes and cohorts active at the {campusName} campus.
              </p>
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Building2
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>Campus Facilities</span>
                </CardTitle>
                <Badge variant="outline">Placeholder</Badge>
              </div>
              <CardDescription>
                Learning, interview, and student support infrastructure
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>
                Institutional confirmation required — verified {campusName}{" "}
                campus facility details will be listed here once provided.
              </p>
            </CardContent>
          </Card>
        </PageContainer>
      </section>

      {/* Campus opportunities & Contact information */}
      <section
        aria-labelledby="campus-opportunities"
        className="py-12 sm:py-16"
      >
        <PageContainer className="grid gap-6 lg:grid-cols-2">
          <Card variant="elevated">
            <CardHeader>
              <CardTitle
                id="campus-opportunities"
                className="flex items-center gap-2"
              >
                <Briefcase
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>Campus Opportunities</span>
              </CardTitle>
              <CardDescription>
                Internships, QuadX sessions, and placement drives
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>{opportunitiesSummary}</p>
              <div className="flex flex-wrap gap-3">
                <Button
                  nativeButton={false}
                  render={<Link href="/opportunities" />}
                >
                  <span>Explore Opportunities</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/login" />}
                >
                  Student Login
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card variant="elevated">
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>
                {campusName} campus & Partnerships Team ({PLATFORM_NAME})
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center gap-2.5 text-foreground">
                <Mail
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <a
                  href="mailto:partnerships@quadcse.com"
                  className="font-medium underline underline-offset-4 hover:text-muted-foreground"
                >
                  partnerships@quadcse.com
                </a>
                <Badge variant="secondary">Verified Policy Email</Badge>
              </div>
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  Campus phone number: Institutional confirmation required
                </span>
              </div>
              <div className="pt-2">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/contact" />}
                >
                  Go to Contact Page
                </Button>
              </div>
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ImageIcon, MapPin } from "lucide-react";
import { CAMPUS_LIST } from "@/config";
import { INSTITUTION_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/public";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Campuses",
  description: `Explore ${INSTITUTION_NAME} campuses on QUAD CSE: Bengaluru, Patna, and Mangalore.`,
  alternates: { canonical: "/campuses" },
};

export default function CampusesPage() {
  return (
    <>
      <PageHeader
        badge="Three Campuses · One Policy"
        title="Quad AI Campuses"
        description="QUAD CSE supports Bengaluru, Patna, and Mangalore from day one, piloting Bengaluru first and enabling Patna and Mangalore after validation."
      />

      <section aria-label="Campus directory" className="py-12 sm:py-16">
        <PageContainer className="grid gap-6 md:grid-cols-3">
          {CAMPUS_LIST.map((campus) => (
            <Card key={campus.code} id={campus.code} variant="elevated" className="pt-0">
              {/* Official photograph placeholder */}
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 border-b border-border bg-muted/50 px-4 text-center">
                <ImageIcon className="size-6 text-muted-foreground" aria-hidden="true" />
                <span className="text-xs font-medium text-muted-foreground">
                  Official {campus.name} Campus Photograph (Placeholder)
                </span>
              </div>

              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{campus.name}</CardTitle>
                  <Badge variant={campus.enabledForPilot ? "default" : "outline"}>
                    {campus.enabledForPilot ? "Pilot Campus" : "Planned Rollout"}
                  </Badge>
                </div>
                <CardDescription className="flex items-center gap-1.5">
                  <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{campus.name}, India (Full address pending)</span>
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 space-y-4">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {campus.enabledForPilot
                    ? "Initial pilot campus for QUAD CSE testing, student readiness, and placement drive workflows."
                    : "Architected in QUAD CSE from day one; scheduled for activation following Bengaluru pilot validation."}
                </p>

                <div className="space-y-1.5 rounded-lg border border-dashed border-border bg-muted/30 p-3">
                  <p className="text-xs font-medium text-foreground">
                    Programmes
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Institutional confirmation required (campus-specific programme list pending Campus Schedule).
                  </p>
                </div>
              </CardContent>

              <CardFooter>
                <Button
                  variant="outline"
                  className="w-full"
                  nativeButton={false}
                  render={<Link href={`/campuses/${campus.code}`} />}
                >
                  <span>View {campus.name} campus</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </PageContainer>
      </section>
    </>
  );
}

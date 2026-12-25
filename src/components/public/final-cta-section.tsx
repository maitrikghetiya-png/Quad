import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Section 8: Final call-to-action banner.
 */
export function FinalCtaSection() {
  return (
    <section aria-labelledby="final-cta-heading" className="py-14 sm:py-16 lg:py-20">
      <PageContainer>
        <Card variant="elevated" className="bg-muted/40">
          <CardContent className="flex flex-col items-start justify-between gap-6 p-6 sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-2">
              <h2 id="final-cta-heading">
                Ready to access {PLATFORM_NAME}?
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Sign in to view your dashboard, Trust Score, and eligible drives,
                or explore publicly listed opportunities across Quad AI campuses.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/login" />}
              >
                Login
              </Button>
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<Link href="/opportunities" />}
              >
                <span>Explore Opportunities</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </PageContainer>
    </section>
  );
}

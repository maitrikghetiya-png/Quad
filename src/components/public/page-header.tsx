import Link from "next/link";
import { PageContainer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";

interface PageHeaderProps {
  badge?: string;
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
}

/**
 * Reusable institutional page header for public routes.
 */
export function PageHeader({
  badge,
  title,
  description,
  backHref,
  backLabel,
}: PageHeaderProps) {
  return (
    <section className="border-b border-border bg-muted/30 py-10 sm:py-14">
      <PageContainer className="space-y-4">
        {backHref && backLabel && (
          <div>
            <Link
              href={backHref}
              className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
            >
              ← {backLabel}
            </Link>
          </div>
        )}
        {badge && <Badge variant="secondary">{badge}</Badge>}
        <h1 className="max-w-3xl">{title}</h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      </PageContainer>
    </section>
  );
}

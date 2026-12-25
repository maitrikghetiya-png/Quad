import { PageWrapper } from "@/components/layout";
import { Badge } from "@/components/ui/badge";

interface RoutePlaceholderProps {
  title: string;
  section: "Public Website" | "Authentication";
}

/**
 * Minimal route placeholder used to prevent broken links prior to full page implementation.
 */
export function RoutePlaceholder({ title, section }: RoutePlaceholderProps) {
  return (
    <PageWrapper className="space-y-3">
      <Badge variant="outline">{section}</Badge>
      <h1>{title}</h1>
      <p className="text-muted-foreground">
        Route placeholder for {title}. Full page content will be implemented in
        its scheduled build phase.
      </p>
    </PageWrapper>
  );
}

import Link from "next/link";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  showInstitutionBadge?: boolean;
  className?: string;
}

/**
 * Reusable QUAD CSE logo area (placeholder mark until official Quad AI logo is supplied).
 */
export function BrandLogo({
  showInstitutionBadge = true,
  className,
}: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md font-heading text-base font-semibold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground"
        >
          Q
        </span>
        <span>{PLATFORM_NAME}</span>
      </Link>
      {showInstitutionBadge && (
        <Badge variant="secondary" className="hidden sm:inline-flex">
          {INSTITUTION_NAME}
        </Badge>
      )}
    </div>
  );
}

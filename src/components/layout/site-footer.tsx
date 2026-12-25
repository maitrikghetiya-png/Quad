import { CAMPUS_LIST, FOOTER_NAV_GROUPS } from "@/config";
import {
  INSTITUTION_NAME,
  PLATFORM_DOMAIN,
  PLATFORM_TAGLINE,
} from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { BrandLogo, FooterNav } from "@/components/navigation";

/**
 * Global footer composing brand identity, campus badges, and data-driven footer navigation.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_1.8fr] lg:px-8">
        <div className="space-y-3">
          <BrandLogo showInstitutionBadge={false} />
          <p className="text-xs text-muted-foreground">
            {INSTITUTION_NAME} · {PLATFORM_DOMAIN}
          </p>
          <p className="text-xs text-muted-foreground">{PLATFORM_TAGLINE}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {CAMPUS_LIST.map((campus) => (
              <Badge key={campus.code} variant="outline">
                {campus.name}
              </Badge>
            ))}
          </div>
        </div>

        <FooterNav groups={FOOTER_NAV_GROUPS} />
      </div>
    </footer>
  );
}

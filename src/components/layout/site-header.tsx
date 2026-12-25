import {
  AUTH_NAV_ITEMS,
  HEADER_PRIMARY_NAV_ITEMS,
  PUBLIC_NAV_ITEMS,
} from "@/config";
import {
  AuthCta,
  BrandLogo,
  DesktopNav,
  MobileNav,
} from "@/components/navigation";

/**
 * Global header composing data-driven desktop, mobile, and auth navigation.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo />
        <DesktopNav items={HEADER_PRIMARY_NAV_ITEMS} />
        <div className="flex items-center gap-2">
          <AuthCta items={AUTH_NAV_ITEMS} className="hidden sm:flex" />
          <MobileNav items={PUBLIC_NAV_ITEMS} authItems={AUTH_NAV_ITEMS} />
        </div>
      </div>
    </header>
  );
}

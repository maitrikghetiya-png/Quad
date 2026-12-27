import { Suspense, type ReactNode } from "react";
import { BrandLogo } from "@/components/navigation/brand-logo";
import { StudentBreadcrumbs } from "./student-breadcrumbs";
import { StudentPortalHeader } from "./student-portal-header";
import { StudentSidebarNav } from "./student-portal-nav";

interface StudentPortalShellProps {
  children: ReactNode;
  campusLabel: string;
  displayName: string;
  initials: string;
  unreadNotifications: number;
}

/**
 * Responsive Student Portal application shell for desktop, tablet, and mobile.
 * Preserves Quad AI design tokens and keeps private student data out of navigation.
 */
export function StudentPortalShell({
  children,
  campusLabel,
  displayName,
  initials,
  unreadNotifications,
}: StudentPortalShellProps) {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Primary portal sidebar"
        className="hidden w-64 shrink-0 flex-col border-r border-border bg-card/40 lg:flex"
      >
        <div className="flex h-14 items-center border-b border-border px-4">
          <BrandLogo />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <Suspense fallback={null}>
            <StudentSidebarNav />
          </Suspense>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <StudentPortalHeader
          campusLabel={campusLabel}
          displayName={displayName}
          initials={initials}
          unreadNotifications={unreadNotifications}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8">
          <div className="mb-4 sm:hidden">
            <Suspense fallback={null}>
              <StudentBreadcrumbs />
            </Suspense>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

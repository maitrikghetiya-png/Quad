"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { STUDENT_NAV_ITEMS } from "@/config/navigation";

const EXTRA_SEGMENT_LABELS: Record<string, string> = {
  "/student/academics": "Academic Information",
  "/student/notifications": "Notifications",
};

export function StudentBreadcrumbs() {
  const pathname = usePathname();

  const matchedNav = STUDENT_NAV_ITEMS.find((item) =>
    item.href === "/dashboard"
      ? pathname === "/dashboard" || pathname === "/student"
      : pathname.startsWith(item.href)
  );

  const currentLabel =
    matchedNav?.label ?? EXTRA_SEGMENT_LABELS[pathname] ?? "Overview";
  const isOverview =
    pathname === "/dashboard" || pathname === "/student" || currentLabel === "Overview";

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Link
        href="/dashboard"
        className="hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring"
      >
        Student Portal
      </Link>
      {!isOverview && (
        <Fragment>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="font-medium text-foreground" aria-current="page">
            {currentLabel}
          </span>
        </Fragment>
      )}
    </nav>
  );
}

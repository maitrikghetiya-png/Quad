"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  Briefcase,
  CalendarCheck,
  FileText,
  FolderOpen,
  LayoutDashboard,
  MessageSquareWarning,
  Scale,
  Send,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { STUDENT_NAV_ITEMS } from "@/config/navigation";
import { cn } from "@/lib/utils";

const NAV_ICON_MAP: Record<string, typeof LayoutDashboard> = {
  "/dashboard": LayoutDashboard,
  "/student/profile": User,
  "/student/documents": FolderOpen,
  "/student/trust-score": ShieldCheck,
  "/student/opportunities": Briefcase,
  "/student/applications": Send,
  "/student/attendance": CalendarCheck,
  "/student/achievements": Award,
  "/student/offers": FileText,
  "/student/concerns": MessageSquareWarning,
  "/student/policy": Scale,
  "/student/settings": Settings,
};

interface StudentSidebarNavProps {
  onNavigate?: () => void;
}

/**
 * Accessible, data-driven student portal sidebar navigation.
 * Contains zero private student data.
 */
export function StudentSidebarNav({ onNavigate }: StudentSidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Student portal navigation" className="flex flex-col gap-1">
      {STUDENT_NAV_ITEMS.map((item) => {
        const Icon = NAV_ICON_MAP[item.href] ?? LayoutDashboard;
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard" || pathname === "/student"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

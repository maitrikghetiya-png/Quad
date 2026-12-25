"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavGroup } from "@/config";
import { cn } from "@/lib/utils";

interface FooterNavProps {
  groups: NavGroup[];
  className?: string;
}

/**
 * Data-driven footer navigation grouped by section.
 */
export function FooterNav({ groups, className }: FooterNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Footer navigation"
      className={cn("grid grid-cols-2 gap-8 sm:grid-cols-3", className)}
    >
      {groups.map((group) => (
        <div key={group.title} className="space-y-2.5">
          <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
            {group.title}
          </h2>
          <ul className="space-y-1.5">
            {group.items.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "rounded-sm text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      isActive
                        ? "font-medium text-foreground underline underline-offset-4"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, LogOut, MapPin, Menu, Settings, User } from "lucide-react";
import { BrandLogo } from "@/components/navigation/brand-logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { StudentBreadcrumbs } from "./student-breadcrumbs";
import { StudentSidebarNav } from "./student-portal-nav";

interface StudentPortalHeaderProps {
  campusLabel: string;
  displayName: string;
  initials: string;
  unreadNotifications: number;
}

/**
 * Top navigation bar for the Student Portal with mobile drawer, campus indicator,
 * notification indicator, breadcrumbs, and profile menu.
 */
export function StudentPortalHeader({
  campusLabel,
  displayName,
  initials,
  unreadNotifications,
}: StudentPortalHeaderProps) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:px-6">
      <div className="flex items-center gap-3">
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Open student portal navigation"
              />
            }
          >
            <Menu className="size-4" aria-hidden="true" />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-4">
            <SheetHeader className="mb-4 text-left">
              <SheetTitle>
                <BrandLogo />
              </SheetTitle>
            </SheetHeader>
            <StudentSidebarNav onNavigate={() => setDrawerOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="hidden sm:block">
          <Suspense fallback={null}>
            <StudentBreadcrumbs />
          </Suspense>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Badge
          variant="secondary"
          className="gap-1.5 px-2.5 py-1 text-xs font-medium"
          aria-label={`Active campus: ${campusLabel}`}
        >
          <MapPin className="size-3" aria-hidden="true" />
          <span>{campusLabel}</span>
        </Badge>

        <Button
          variant="ghost"
          size="icon"
          nativeButton={false}
          className="relative"
          aria-label={
            unreadNotifications > 0
              ? `Notifications (${unreadNotifications} unread)`
              : "Notifications"
          }
          render={<Link href="/student/notifications" />}
        >
          <Bell className="size-4" aria-hidden="true" />
          {unreadNotifications > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 flex size-2 rounded-full bg-primary"
            />
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                className="flex items-center gap-2 px-2"
                aria-label="Open student profile menu"
              />
            }
          >
            <Avatar className="size-7">
              <AvatarFallback className="text-xs font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <span className="hidden max-w-32 truncate text-xs font-medium md:inline">
              {displayName}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="truncate text-xs">
              {displayName}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/student/profile")}>
              <User className="mr-2 size-4" aria-hidden="true" />
              <span>My Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/student/settings")}>
              <Settings className="mr-2 size-4" aria-hidden="true" />
              <span>Settings</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut}>
              <LogOut className="mr-2 size-4" aria-hidden="true" />
              <span>Sign out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

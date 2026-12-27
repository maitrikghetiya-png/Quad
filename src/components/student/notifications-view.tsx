"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";

export interface StudentNotificationRow {
  id: string;
  category: string;
  title: string;
  body: string;
  actionUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

export function NotificationsView({
  initialNotifications,
}: {
  initialNotifications: StudentNotificationRow[];
}) {
  const [items, setItems] =
    useState<StudentNotificationRow[]>(initialNotifications);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    return items.filter((n) => {
      if (categoryFilter !== "all" && n.category !== categoryFilter) {
        return false;
      }
      if (unreadOnly && n.readAt !== null) {
        return false;
      }
      return true;
    });
  }, [items, categoryFilter, unreadOnly]);

  const unreadCount = items.filter((i) => i.readAt === null).length;

  async function markOneRead(notificationId: string) {
    const res = await fetch("/api/student/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read", notificationId }),
    });
    if (res.ok) {
      const { readAt } = (await res.json()) as { readAt: string };
      setItems((prev) =>
        prev.map((i) => (i.id === notificationId ? { ...i, readAt } : i))
      );
    }
  }

  async function markAllRead() {
    setBusy(true);
    try {
      const res = await fetch("/api/student/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      });
      if (res.ok) {
        const { readAt } = (await res.json()) as { readAt: string };
        setItems((prev) =>
          prev.map((i) => (i.readAt === null ? { ...i, readAt } : i))
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Notification Centre
          </h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount} unread notification(s). Email delivery remains
            disabled until institutional sender configuration and consent are
            verified.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy || unreadCount === 0}
          onClick={markAllRead}
        >
          {busy ? (
            <Loader2 className="mr-1.5 size-4 animate-spin" />
          ) : (
            <CheckCheck className="mr-1.5 size-4" />
          )}
          Mark all as read
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          <Select
            value={categoryFilter}
            onValueChange={(v) => v && setCategoryFilter(v)}
          >
            <SelectTrigger className="w-56" aria-label="Filter by category">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="new_opportunity">New Opportunities</SelectItem>
              <SelectItem value="application_update">
                Application Updates
              </SelectItem>
              <SelectItem value="interview_schedule">
                Interview Schedules
              </SelectItem>
              <SelectItem value="event_reminder">Event Reminders</SelectItem>
              <SelectItem value="attendance_update">
                Attendance Updates
              </SelectItem>
              <SelectItem value="trust_statement">
                Trust Score Statements
              </SelectItem>
              <SelectItem value="policy_announcement">
                Policy Announcements
              </SelectItem>
              <SelectItem value="admin_message">
                Administrative Messages
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant={unreadOnly ? "secondary" : "outline"}
            size="sm"
            onClick={() => setUnreadOnly((u) => !u)}
          >
            {unreadOnly ? "Showing Unread Only" : "Show Unread Only"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="size-4" aria-hidden="true" />
            <span>Inbox</span>
          </CardTitle>
          <CardDescription>
            Timestamps displayed in Asia/Kolkata (IST).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No notifications match your selected filters.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {filtered.map((n) => (
                <li
                  key={n.id}
                  className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.readAt && (
                        <span
                          className="size-2 rounded-full bg-primary"
                          aria-label="Unread"
                        />
                      )}
                      <p className="text-sm font-medium">{n.title}</p>
                      <Badge variant="outline" className="capitalize">
                        {n.category.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatIstDateTime(n.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {n.actionUrl && (
                      <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={n.actionUrl} />}
                      >
                        Open
                      </Button>
                    )}
                    {!n.readAt && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => markOneRead(n.id)}
                      >
                        Mark read
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

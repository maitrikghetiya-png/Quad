import type { Metadata } from "next";
import { Calendar, CheckCircle2, Clock, Megaphone, Ticket } from "lucide-react";
import {
  CHECKIN_CLOSE_MINUTES_AFTER,
  CHECKIN_OPEN_MINUTES_BEFORE,
  CLOSING_CHECK_MAX_MINUTES_AFTER,
  GRACE_PASSES_PER_SEMESTER,
  PLATFORM_NAME,
} from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import { AttendanceDisputeDialog } from "@/components/student/attendance-dispute-dialog";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";
import {
  groupAttendanceByWeek,
  type AttendanceHistoryRow,
} from "@/lib/student/attendance-helpers";
import type { AttendanceStatus } from "@/types";

export const metadata: Metadata = {
  title: "Events & Attendance",
  description: `Campus events, attendance history, and disputes for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentEventsAndAttendancePage() {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select("id, campus_id, campuses(name)")
    .eq("user_id", user.id)
    .maybeSingle();

  const reg = registryRaw as {
    id: string;
    campus_id: string;
    campuses?: { name?: string } | Array<{ name?: string }> | null;
  } | null;

  if (!reg) {
    return (
      <PortalAccessDenied
        title="Student record not yet linked"
        description="Your institutional student record must be provisioned before viewing campus events and attendance."
      />
    );
  }

  const campusObj = Array.isArray(reg.campuses) ? reg.campuses[0] : reg.campuses;
  const campusName = campusObj?.name ?? "Your Campus";

  const [
    { data: eventsRaw },
    { data: schedulesRaw },
    { data: attendanceRaw },
    { data: disputesRaw },
  ] = await Promise.all([
    supabase
      .from("events")
      .select(
        "id, event_type, title, starts_at, ends_at, opening_check_window_minutes, closing_check_window_minutes, is_mandatory, status"
      )
      .eq("campus_id", reg.campus_id)
      .order("starts_at", { ascending: false })
      .limit(20),
    supabase
      .from("campus_schedules")
      .select("id, schedule_type, title, starts_at, ends_at, notes")
      .eq("campus_id", reg.campus_id)
      .order("starts_at", { ascending: false })
      .limit(10),
    supabase
      .from("attendance_records")
      .select(
        "id, event_id, status, opening_checked_at, closing_checked_at, grace_pass_applied, events(title, event_type, starts_at, ends_at)"
      )
      .eq("student_id", reg.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("attendance_disputes")
      .select(
        "id, attendance_record_id, reason_category, status, created_at"
      )
      .eq("student_id", reg.id)
      .order("created_at", { ascending: false }),
  ]);

  const events = (eventsRaw ?? []) as Array<{
    id: string;
    event_type: string;
    title: string;
    starts_at: string;
    ends_at: string;
    opening_check_window_minutes: number | null;
    closing_check_window_minutes: number | null;
    is_mandatory: boolean;
    status: string;
  }>;

  const schedules = (schedulesRaw ?? []) as Array<{
    id: string;
    schedule_type: string;
    title: string;
    starts_at: string;
    ends_at: string;
    notes: string | null;
  }>;

  const disputes = (disputesRaw ?? []) as Array<{
    id: string;
    attendance_record_id: string;
    reason_category: string;
    status: string;
    created_at: string;
  }>;

  const disputeByRecordId = new Map<string, string>();
  for (const d of disputes) {
    if (!disputeByRecordId.has(d.attendance_record_id)) {
      disputeByRecordId.set(d.attendance_record_id, d.status);
    }
  }

  const attendanceHistory: AttendanceHistoryRow[] = (
    (attendanceRaw ?? []) as Array<{
      id: string;
      event_id: string;
      status: AttendanceStatus;
      opening_checked_at: string | null;
      closing_checked_at: string | null;
      grace_pass_applied: boolean;
      events?:
        | { title?: string; event_type?: string; starts_at?: string; ends_at?: string }
        | Array<{ title?: string; event_type?: string; starts_at?: string; ends_at?: string }>
        | null;
    }>
  ).map((r) => {
    const ev = Array.isArray(r.events) ? r.events[0] : r.events;
    return {
      id: r.id,
      eventId: r.event_id,
      eventTitle: ev?.title ?? "Campus Session",
      eventType: ev?.event_type ?? "session",
      startsAt: ev?.starts_at ?? "",
      endsAt: ev?.ends_at ?? "",
      status: r.status,
      openingCheckedAt: r.opening_checked_at,
      closingCheckedAt: r.closing_checked_at,
      gracePassApplied: r.grace_pass_applied,
      disputeStatus: disputeByRecordId.get(r.id) ?? null,
    };
  });

  const weeklySummaries = groupAttendanceByWeek(attendanceHistory);
  const gracePassesUsed = attendanceHistory.filter(
    (a) => a.gracePassApplied
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Events & Attendance
        </h1>
        <p className="text-sm text-muted-foreground">
          Campus sessions, announcements, check-in windows, and attendance
          history for {campusName} (IST).
        </p>
      </div>

      {/* Policy Check Window & Grace Pass Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              <span>Opening Check Window</span>
            </CardDescription>
            <CardTitle className="text-base">
              {CHECKIN_OPEN_MINUTES_BEFORE}m before –{" "}
              {CHECKIN_CLOSE_MINUTES_AFTER}m after start
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Recorded via authorized session check-in (no GPS or photo capture).
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              <span>Closing Check Window</span>
            </CardDescription>
            <CardTitle className="text-base">
              Up to {CLOSING_CHECK_MAX_MINUTES_AFTER}m after session end
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Attendance records are read-only for students; discrepancies can be
            disputed.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Ticket className="size-3.5" aria-hidden="true" />
              <span>Grace Passes</span>
            </CardDescription>
            <CardTitle className="text-base">
              {Math.max(0, GRACE_PASSES_PER_SEMESTER - gracePassesUsed)}{" "}
              Remaining ({gracePassesUsed} Used)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {GRACE_PASSES_PER_SEMESTER} grace passes per semester under approved
            policy.
          </CardContent>
        </Card>
      </div>

      {/* Campus Events & Campus Announcements */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="size-4" aria-hidden="true" />
              <span>Campus Events & Sessions</span>
            </CardTitle>
            <CardDescription>
              Workshops, training, placement prep, hackathons, and career
              events.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No sessions scheduled for {campusName} yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {events.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-medium">{ev.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {ev.event_type.replace("_", " ")} •{" "}
                        {formatIstDateTime(ev.starts_at)}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <Badge variant={ev.is_mandatory ? "default" : "outline"}>
                        {ev.is_mandatory ? "Mandatory" : "Opt-in"}
                      </Badge>
                      <Badge variant="secondary" className="capitalize">
                        {ev.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="size-4" aria-hidden="true" />
              <span>Campus Announcements & Schedules</span>
            </CardTitle>
            <CardDescription>
              Configured schedules for {campusName}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {schedules.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No campus schedule announcements at this time.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {schedules.map((s) => (
                  <li
                    key={s.id}
                    className="space-y-0.5 py-3 text-sm first:pt-0 last:pb-0"
                  >
                    <p className="font-medium">{s.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.schedule_type} • {formatIstDateTime(s.starts_at)}
                    </p>
                    {s.notes && (
                      <p className="text-xs text-muted-foreground">{s.notes}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Attendance Summaries */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Weekly Attendance Summary</CardTitle>
          <CardDescription>
            Grouped by week starting Monday (Asia/Kolkata).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {weeklySummaries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No weekly attendance records yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {weeklySummaries.map((w) => (
                <div
                  key={w.weekStartIso}
                  className="rounded-lg border border-border p-3 text-xs"
                >
                  <p className="font-medium text-foreground">
                    Week of {w.weekStartIso}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Present: {w.present} • Late: {w.lateEntry} • Early Exit:{" "}
                    {w.earlyExit} • Absent: {w.absent}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed Attendance History & Dispute Submission */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Attendance History</CardTitle>
          <CardDescription>
            Attendance records are immutable for students. Submit a dispute if
            a check-in discrepancy occurred.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {attendanceHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No attendance records logged yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Opening Check</TableHead>
                    <TableHead>Closing Check</TableHead>
                    <TableHead>Grace Pass</TableHead>
                    <TableHead className="text-right">Dispute</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceHistory.map((row) => {
                    const hasOpenDispute =
                      row.disputeStatus === "submitted" ||
                      row.disputeStatus === "under_review";
                    return (
                      <TableRow key={row.id}>
                        <TableCell>
                          <p className="font-medium">{row.eventTitle}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatIstDateTime(row.startsAt)}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">
                            {row.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {row.openingCheckedAt
                            ? formatIstDateTime(row.openingCheckedAt)
                            : "Not checked"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {row.closingCheckedAt
                            ? formatIstDateTime(row.closingCheckedAt)
                            : "Not checked"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {row.gracePassApplied ? "Applied" : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {row.disputeStatus && !hasOpenDispute ? (
                            <Badge variant="outline" className="capitalize">
                              {row.disputeStatus}
                            </Badge>
                          ) : (
                            <AttendanceDisputeDialog
                              attendanceRecordId={row.id}
                              eventTitle={row.eventTitle}
                              disabled={hasOpenDispute}
                            />
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export interface AttendanceHistoryRow {
  id: string;
  eventId: string;
  eventTitle: string;
  eventType: string;
  startsAt: string;
  endsAt: string;
  status: "present" | "late_entry" | "early_exit" | "absent";
  openingCheckedAt: string | null;
  closingCheckedAt: string | null;
  gracePassApplied: boolean;
  disputeStatus: string | null;
}

export interface WeeklyAttendanceSummary {
  weekStartIso: string;
  total: number;
  present: number;
  lateEntry: number;
  earlyExit: number;
  absent: number;
}

/**
 * Returns the Monday ISO date (YYYY-MM-DD) in Asia/Kolkata for grouping weekly attendance.
 */
export function getIstWeekStartIso(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "unknown";
  // Shift to IST (+05:30 = 330 min) to determine local calendar weekday
  const istMs = date.getTime() + 330 * 60 * 1000;
  const istDate = new Date(istMs);
  const day = istDate.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  istDate.setUTCDate(istDate.getUTCDate() + diffToMonday);
  return istDate.toISOString().slice(0, 10);
}

export function groupAttendanceByWeek(
  rows: AttendanceHistoryRow[]
): WeeklyAttendanceSummary[] {
  const map = new Map<string, WeeklyAttendanceSummary>();

  for (const row of rows) {
    const weekStartIso = getIstWeekStartIso(row.startsAt);
    const existing = map.get(weekStartIso) ?? {
      weekStartIso,
      total: 0,
      present: 0,
      lateEntry: 0,
      earlyExit: 0,
      absent: 0,
    };

    existing.total += 1;
    if (row.status === "present") existing.present += 1;
    else if (row.status === "late_entry") existing.lateEntry += 1;
    else if (row.status === "early_exit") existing.earlyExit += 1;
    else if (row.status === "absent") existing.absent += 1;

    map.set(weekStartIso, existing);
  }

  return Array.from(map.values()).sort((a, b) =>
    b.weekStartIso.localeCompare(a.weekStartIso)
  );
}

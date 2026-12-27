import type { AttendanceStatus } from "../../types/index.ts";

export interface ApplicationStatusSummary {
  total: number;
  submitted: number;
  shortlisted: number;
  inInterview: number;
  offered: number;
  rejected: number;
  withdrawn: number;
}

export interface AttendanceSummary {
  total: number;
  present: number;
  lateEntry: number;
  earlyExit: number;
  absent: number;
}

export function formatIstDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(date) + " IST"
  );
}

/**
 * Summarizes application statuses from persisted database rows.
 */
export function summarizeApplicationStatuses(
  rows: Array<{ status: string }>
): ApplicationStatusSummary {
  const summary: ApplicationStatusSummary = {
    total: rows.length,
    submitted: 0,
    shortlisted: 0,
    inInterview: 0,
    offered: 0,
    rejected: 0,
    withdrawn: 0,
  };
  for (const row of rows) {
    if (row.status === "submitted") summary.submitted += 1;
    else if (row.status === "shortlisted") summary.shortlisted += 1;
    else if (row.status === "in_interview") summary.inInterview += 1;
    else if (row.status === "offered") summary.offered += 1;
    else if (row.status === "rejected") summary.rejected += 1;
    else if (row.status === "withdrawn") summary.withdrawn += 1;
  }
  return summary;
}

/**
 * Summarizes attendance counts from persisted attendance_records.
 */
export function summarizeAttendanceRecords(
  rows: Array<{ status: AttendanceStatus | string }>
): AttendanceSummary {
  const summary: AttendanceSummary = {
    total: rows.length,
    present: 0,
    lateEntry: 0,
    earlyExit: 0,
    absent: 0,
  };
  for (const row of rows) {
    if (row.status === "present") summary.present += 1;
    else if (row.status === "late_entry") summary.lateEntry += 1;
    else if (row.status === "early_exit") summary.earlyExit += 1;
    else if (row.status === "absent") summary.absent += 1;
  }
  return summary;
}

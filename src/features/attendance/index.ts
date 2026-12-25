import type { AttendanceStatus, CampusCode } from "@/types";

export interface AttendanceRecordSummary {
  id: string;
  studentId: string;
  campus: CampusCode;
  status: AttendanceStatus;
}

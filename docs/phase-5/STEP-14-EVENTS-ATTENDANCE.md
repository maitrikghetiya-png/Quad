# QUAD CSE — Phase 5, Step 14: Student Events & Attendance Modules

**Portal Page:** [`/student/attendance`](../../src/app/(student)/student/attendance/page.tsx)  
**Helpers & Dispute Dialog:** [`attendance-helpers.ts`](../../src/lib/student/attendance-helpers.ts), [`AttendanceDisputeDialog`](../../src/components/student/attendance-dispute-dialog.tsx)  
**Dispute API:** [`POST /api/student/attendance-disputes`](../../src/app/api/student/attendance-disputes/route.ts)  
**Tests:** [`tests/student-attendance.test.ts`](../../tests/student-attendance.test.ts)

---

## 1. Features & Policy Compliance

- **Campus Events & Announcements:** Displays `events` and `campus_schedules` scoped to the student's `campus_id` with IST timestamps (`Asia/Kolkata`).
- **Approved Check Windows:** Displays `CHECKIN_OPEN_MINUTES_BEFORE` (`15m`), `CHECKIN_CLOSE_MINUTES_AFTER` (`20m`), and `CLOSING_CHECK_MAX_MINUTES_AFTER` (`15m`) without GPS or photo verification.
- **Attendance States & Summaries:** Displays weekly summaries (`groupAttendanceByWeek`) and full session history (`present`, `late_entry`, `early_exit`, `absent`), opening/closing check timestamps, and `grace_pass_applied` status against `GRACE_PASSES_PER_SEMESTER` (`2`).
- **Dispute Workflow & Ledger Separation:** Students cannot edit `attendance_records` (enforced by RLS). Submitting a dispute via `POST /api/student/attendance-disputes` creates a `submitted` row in `attendance_disputes` and **never** writes or triggers deductions in `trust_transactions`.

---

## 2. Verification Results

- `npm test` — `42` passed, `0` failed (including `tests/student-attendance.test.ts`).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

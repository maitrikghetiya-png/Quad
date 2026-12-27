# QUAD CSE — Phase 5, Step 17: Notification Centre & Concerns Interface

**Database Migration:** [`supabase/migrations/20261227124600_023_notifications_concerns_rls.sql`](../../supabase/migrations/20261227124600_023_notifications_concerns_rls.sql)  
**Notification Provider:** [`src/lib/notifications/provider.ts`](../../src/lib/notifications/provider.ts)  
**APIs:** [`PATCH /api/student/notifications`](../../src/app/api/student/notifications/route.ts), [`POST /api/student/concerns`](../../src/app/api/student/concerns/route.ts)  
**Portal Pages:** [`/student/notifications`](../../src/app/(student)/student/notifications/page.tsx), [`/student/concerns`](../../src/app/(student)/student/concerns/page.tsx)  
**Tests:** [`tests/student-notifications-concerns.test.ts`](../../tests/student-notifications-concerns.test.ts)

---

## 1. Notification Centre Features

- Supports filtering across all 8 categories (`new_opportunity`, `application_update`, `interview_schedule`, `event_reminder`, `attendance_update`, `trust_statement`, `policy_announcement`, `admin_message`) and unread-only toggle.
- Tracks read/unread state via `PATCH /api/student/notifications` (`mark_read`, `mark_all_read`) enforced by `notifications_select_self` and `notifications_update_self` RLS.
- `dispatchNotificationEmail()` remains disabled (`provider_disabled` / `consent_required`) until provider credentials, sender domain, and explicit user consent are configured.

---

## 2. Concerns, Disputes & Appeals Features

- **General Student Concerns (`welfare_checkins`):** Students submit confidential concerns (`status = 'open'`, `handled_by IS NULL`) via `POST /api/student/concerns` (`welfare_checkins_insert_self` RLS).
- **Attendance Disputes & Profile Corrections:** Surfaced in `/student/concerns` with quick links to `/student/attendance` and `/student/academics`.
- **Formal Notices, Final Decisions & Appeals:** Displays only the student's own notices, finalized (`is_final = true`) `case_decisions`, and `appeals` (`appeals_insert_self` RLS); never exposes confidential Conduct Panel deliberations or `case_evidence`.

---

## 3. Verification Results

- `023_notifications_concerns_rls.sql` applied twice consecutively to `quad_cse_dev` (`ON_ERROR_STOP=1`, exit code `0`).
- `npm test` — `47` passed, `0` failed (including `tests/student-notifications-concerns.test.ts`).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

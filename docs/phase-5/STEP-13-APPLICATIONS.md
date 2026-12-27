# QUAD CSE — Phase 5, Step 13: Student Applications Dashboard

**Database Migration:** [`supabase/migrations/20261227122500_020_application_status_history.sql`](../../supabase/migrations/20261227122500_020_application_status_history.sql)  
**Portal Pages:** [`/student/applications`](../../src/app/(student)/student/applications/page.tsx), [`/student/applications/[id]`](../../src/app/(student)/student/applications/%5Bid%5D/page.tsx)  
**Withdrawal API:** [`PATCH /api/student/applications/[id]`](../../src/app/api/student/applications/%5Bid%5D/route.ts)

---

## 1. Features & Security Guarantees

- **Self-Only Isolation:** Queries filter by `student_id` and are enforced by `applications_select`, `interviews_select`, `offers_select`, and `ash_select` RLS policies.
- **Immutable Status History:** `application_status_history` records every `INSERT` and `UPDATE OF status` via `record_application_status_history()` and blocks mutations via `prevent_ledger_mutation()`.
- **Authorized Status Updates Only:** Students can only withdraw (`status = 'withdrawn'`) via `PATCH /api/student/applications/[id]` and `applications_update` RLS; students cannot alter `shortlisted`, `in_interview`, `offered`, or `rejected` statuses.
- **Zero Recruiter Notes Exposed:** Only public company name, drive role, status timeline, interview rounds, and offer status are projected.

---

## 2. Verification Results

- `020_application_status_history.sql` applied twice consecutively to `quad_cse_dev` (`ON_ERROR_STOP=1`, exit code `0`).
- `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` passed with exit code `0`.

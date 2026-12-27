# QUAD CSE — Phase 5, Step 01: Implementation Plan

**Prerequisite:** Address the backend blockers identified in [`STEP-01-BACKEND-AUDIT.md`](./STEP-01-BACKEND-AUDIT.md) before building Phase 5 UI pages.

---

## Stage 5.0: Backend Hardening & Remote Readiness (Pre-Feature Blocker Fixes)
1. **Remote Supabase Deployment:** Apply `supabase/migrations/001`–`015` and `supabase/seed.sql` to the remote `quad-cse` Supabase project, and verify all 6 private storage buckets (`public = false`).
2. **Migration `016_phase5_student_portal_rls_fixes.sql`:**
   - Add `auth.users` → `public.users` sync trigger on insert.
   - Add `student_profiles_insert_self` RLS policy (`student_id = public.current_student_id()`).
   - Restrict `applications_update` for students so they can only transition `status` to `'withdrawn'` (never `'offered'` or `'shortlisted'`).
   - Add scoped student `INSERT` policies on `appeals` (for own `case_decisions`) and `welfare_checkins` (`student_id = public.current_student_id()`).
   - Add scoped student `UPDATE` policy (or server-validated endpoint) on `offers` (`pending` → `accepted` / `declined` only).
3. **Typed Database Definitions:** Populate `src/types/database.ts` with accurate table types matching migrations `001`–`016` and remove `as never` casts.

---

## Stage 5.1: Student Portal Shell & Core Identity
- Build `(student)` navigation shell (sidebar/topbar, campus badge, sign-out, Asia/Kolkata deadline formatting).
- **Dashboard (`/dashboard`):** Personal Trust Score standing summary, upcoming interviews/events, unread notifications, and profile completion card.
- **Profile, Documents & CV (`/student/profile`, `/student/documents`):** Connect to `/api/profile`, `/api/profile/change-requests`, `/api/storage/upload`, and `/api/storage/signed-url`.

---

## Stage 5.2: Opportunities, Applications, Interviews & Offers
- **Opportunities (`/student/opportunities`):** Campus-filtered published `placement_drives` with eligibility indicators.
- **Applications & Interviews (`/student/applications`):** Submit/withdraw applications and view interview schedules.
- **Offers (`/student/offers`):** View pending/accepted/declined offers, 48-hour IST response deadlines, and signed offer letters.

---

## Stage 5.3: Attendance, Trust Score, Policy Centre, Concerns & Appeals
- **Attendance & Disputes (`/student/attendance`):** Event attendance logs and valid-reason dispute submission.
- **Trust Score (`/student/trust-score`):** Read-only append-only ledger history and monthly/semester statements.
- **Policy Centre (`/student/policy`):** Active global `policy_versions` and `policy_acknowledgements` capture.
- **Concerns & Appeals (`/student/concerns`, `/student/appeals`):** Confidential welfare concern submission and formal conduct appeal submission.

---

## Verification Gate
- Every new API route and RLS policy must include negative isolation tests (`tests/`) and pass `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` before advancing.

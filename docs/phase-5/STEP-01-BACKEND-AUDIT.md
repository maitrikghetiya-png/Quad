# QUAD CSE — Phase 5, Step 01: Phase 4 Backend & Implementation Audit

**Audit Basis:** Direct inspection of `src/`, `supabase/migrations/`, `supabase/seed.sql`, `.env.local` (key presence only), and `quad_cse_dev` (`pg_policies` & `pg_tables`).  
**Status:** Audit complete — **Phase 5 feature implementation has NOT started.**

---

## 1. Area-by-Area Inspection Findings

### 1.1 Supabase Connection & Configuration
- **Observed:** `.env.local` has non-placeholder values for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY`. `@supabase/ssr` and `@supabase/supabase-js` are installed and wired in `src/lib/supabase/{client,server,admin,proxy,env}.ts`.
- **Gap / Blocker:** `supabase` CLI is not installed in the local workspace, and migrations `001`–`015` + `supabase/seed.sql` have been executed only on local PostgreSQL (`quad_cse_dev`), **not yet pushed/verified on the remote `quad-cse` Supabase project**.

### 1.2 Database Migrations & Schema
- **Observed:** 15 ordered migrations (`001`–`015`) create `47` tables in `public`, with `UUID` PKs, UTC `TIMESTAMPTZ`, `set_updated_at()` triggers, and append-only triggers on `trust_transactions`, `audit_logs`, and `student_registry_verifications`.
- **Gap:** [`src/types/database.ts`](../../src/types/database.ts) still contains a generic placeholder `Record<string, { Row: Record<string, unknown>; ... }>` instead of generated/typed definitions for the 47 tables, forcing `as never` casts in API routes.

### 1.3 Authentication & Session Handling
- **Observed:** Email sign-in, sign-out, password reset, PKCE callback (`/auth/callback`), cookie refresh (`src/proxy.ts`), server-side `getUser()` + `email_confirmed_at` checks, and `401`/`429` protections are implemented.
- **Gaps / Blockers:**
  1. `ALLOWED_INSTITUTIONAL_EMAIL_DOMAINS` is unset, so `POST /api/auth/register` intentionally returns `403`.
  2. No `auth.users` → `public.users` sync trigger exists in migrations yet to automatically create a `public.users` row upon first verified signup/invite.
  3. `src/lib/auth/rate-limit.ts` uses an in-memory `Map` (single-instance only; not distributed across serverless workers).

### 1.4 Student Profile & Portal Tables + RLS Gaps (Critical Findings from `pg_policies`)
Inspecting `pg_policies` in `quad_cse_dev` revealed **5 concrete RLS gaps** for Student Portal workflows:
1. **`student_profiles` missing `INSERT` policy:** `PATCH /api/profile` calls `.upsert(...)`, which fails under RLS if a student has no pre-existing `student_profiles` row.
2. **`applications` `UPDATE` policy too permissive:** `applications_update` allows students to `UPDATE` any column on their own row (must be restricted to withdrawal transitions or handled via server-side guard so students cannot self-update `status = 'offered'`).
3. **`offers` missing student `UPDATE` policy:** Students can `SELECT` their own offers, but cannot accept/decline (`pending` → `accepted` / `declined`) under RLS.
4. **`appeals` missing student `INSERT` policy:** Students can `SELECT` their own appeals, but cannot submit new appeals under RLS.
5. **`welfare_checkins` missing student `INSERT` policy:** Students can `SELECT` their own welfare check-ins, but cannot submit new concerns under RLS.

### 1.5 RBAC, Campus Isolation & Audit Logging
- **Observed:** `47 / 47` tables have `ENABLE ROW LEVEL SECURITY`; non-recursive `SECURITY DEFINER` helpers (`SET search_path = public, pg_temp`) enforce campus isolation, student self-only access, assigned Conduct Panel access, independent Appeals adjudication, and Super Admin policy exclusion. `audit_logs` is append-only with DB triggers and `sanitizeAuditMetadata()`.
- **No blockers** in RBAC or Audit core design.

### 1.6 Storage Buckets & Access Policies
- **Observed:** `src/lib/storage/private-storage.ts`, `POST /api/storage/upload`, and `POST /api/storage/signed-url` enforce category allowlists, magic bytes, UUID keys, and 60s–300s signed URLs.
- **Gap / Blocker:** `014_private_storage_buckets.sql` skipped `storage.buckets` locally because local `psql` lacks Supabase's `storage` schema. Remote bucket creation (`public = false`) and end-to-end signed URL generation against remote Supabase Storage remain unverified until deployed.

### 1.7 Existing Student-Facing Pages & Components
- **Observed:** `src/app/(student)/` contains only `layout.tsx` and a placeholder `dashboard/page.tsx`. `src/features/*` contains only minimal type stubs (`StudentSummary`, `PlacementDriveSummary`). No Student Portal shell, Profile/CV UI, Opportunities/Applications UI, Attendance/Disputes UI, Trust Score view, Offers view, Concerns/Appeals UI, or Policy Centre exist yet.

---

## 2. Student Portal Readiness Assessment

| Student Portal Feature | Backend Readiness | Blocking / Pre-Requisite Work |
| :--- | :--- | :--- |
| **Dashboard & Notifications** | Ready (`notifications`, `student_registry`, `trust_accounts`) | Needs `auth.users` → `public.users` sync & remote migrations applied |
| **Profile, Documents & CV** | **Partial** (`/api/profile`, `/api/storage/*`) | Add `student_profiles` `INSERT` RLS policy; verify remote `student-cvs` / `student-certificates` buckets |
| **Opportunities & Applications** | **Partial** (`placement_drives`, `applications`, `interviews`) | Tighten `applications_update` RLS (`status = 'withdrawn'` only for students) |
| **Offers** | **Partial** (`offers`) | Add scoped student `UPDATE` policy/endpoint for `accepted` / `declined` |
| **Events, Attendance & Disputes** | Ready (`events`, `attendance_records`, `attendance_disputes`) | Add student API routes for viewing attendance and submitting disputes |
| **Trust Score & Statements** | Ready (`trust_accounts`, `trust_transactions`, `trust_statements`) | Read-only student API routes + UI |
| **Policy Centre** | Ready (`policy_versions`, `policy_acknowledgements`) | Seed/publish approved policy versions; add acknowledgement API |
| **Concerns & Appeals** | **Partial** (`welfare_checkins`, `appeals`) | Add student `INSERT` RLS policies for `welfare_checkins` and `appeals` |

# QUAD CSE — Phase 4, Step 01: Backend Implementation Plan

**Scope:** Staged backend & database architecture plan for Phase 4, preserving all existing Phase 1–3 public pages, branding, routes, and working components.

---

## Guiding Constraints

1. **Preserve Existing Frontend:** Do not overwrite or break any existing `(public)` routes, `(auth)` UI pages, `src/components/ui/*`, `src/components/public/*`, `src/components/navigation/*`, or `design/*` tokens.
2. **No Secrets in Git:** Never commit `.env.local` or service-role keys; provide `.env.example` with placeholder variable names only.
3. **Multi-Campus from Day One:** Every campus-scoped table includes `campus_id` (`bengaluru`, `patna`, `mangalore`) with Bengaluru active for pilot and Patna/Mangalore ready for Phase 17.
4. **Policy & Privacy Alignment:** Schema, RLS, and storage rules must enforce `docs/USER-ROLES.md`, `docs/PRIVACY-AND-SECURITY.md`, `docs/ATTENDANCE-POLICY.md`, and `docs/PLACEMENT-POLICY.md`.

---

## Staged Implementation Steps

### Stage 4.1: Environment, Supabase SDK & Configuration
- **Install:** `@supabase/supabase-js`, `@supabase/ssr`.
- **Create:**
  - `.env.example` (defining `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`).
  - `src/lib/supabase/client.ts` (browser client).
  - `src/lib/supabase/server.ts` (cookie-aware server client for RSC / Server Actions / Route Handlers).
  - `src/lib/supabase/admin.ts` (server-only service-role client, strictly isolated from client bundles).
- **Modify:**
  - `next.config.ts` (optionally set `turbopack.root` to silence parent lockfile warning).

### Stage 4.2: PostgreSQL Schema & Migrations (`database/`)
Create ordered SQL migrations in `database/migrations/`:
1. `001_core_campuses_and_academics.sql` — `campuses`, `programmes`, `batches`, `campus_schedules`, `policy_versions`, `policy_acknowledgements`.
2. `002_users_roles_and_permissions.sql` — `profiles`, `role_assignments`, `cross_campus_grants`, `students`, `academic_records`.
3. `003_companies_drives_and_placements.sql` — `companies`, `company_contacts`, `drives`, `applications`, `interviews`, `offers`, `off_campus_declarations`.
4. `004_attendance_and_trust_score.sql` — `sessions`, `attendance_records`, `grace_passes`, `attendance_claims`, `trust_score_ledger`, `trust_score_recoveries`, `company_records`.
5. `005_governance_and_audit.sql` — `governance_incidents`, `governance_notices`, `governance_evidence`, `governance_responses`, `governance_hearings`, `governance_decisions`, `governance_appeals`, `governance_audit_trail`, `audit_logs`.
6. `006_public_enquiries_and_notifications.sql` — `public_enquiries` (for Contact & Recruiter Enquiry forms), `notifications`.
- **Seed Data (`database/seeds/`):**
  - `001_campuses.sql` (Bengaluru `pilot`, Patna `planned`, Mangalore `planned`).

### Stage 4.3: Row-Level Security (RLS) & Private Storage
- **Create `database/migrations/007_rls_policies.sql`:**
  - Helper functions: `auth_user_role()`, `has_campus_access(campus_id)`, `is_conduct_panel()`, `is_appeals_authority()`.
  - Self-only student RLS on `students`, `applications`, `attendance_records`, `trust_score_ledger`, `offers`.
  - Campus-scoped staff RLS with explicit `cross_campus_grants` support.
  - Strict separation of Conduct Panel vs. Appeals Committee/Director tables.
  - Anonymous `INSERT`-only policy (or server-side route) for `public_enquiries` without read access.
- **Create `database/migrations/008_storage_buckets.sql`:**
  - Private buckets: `student-documents`, `attendance-evidence` (30-day retention tracking), `governance-evidence`, `approved-policy-pdfs`.
  - Enforce expiring signed URLs via server-side authorization helper `src/lib/storage/signed-urls.ts`.

### Stage 4.4: TypeScript Database Types & Domain Services
- **Create:**
  - `src/types/database.ts` (typed schema definitions matching SQL tables).
  - `src/lib/auth/guards.ts` (server-side role & campus authorization guards).
  - `src/lib/audit/logger.ts` (immutable audit log writer).
- **Modify (Minimal & Non-Breaking):**
  - `src/features/*` — Connect typed repository/service functions without breaking existing public components.
  - `src/app/api/` — Add validated endpoints (e.g., `POST /api/enquiries/contact`, `POST /api/enquiries/recruiter`, `GET /api/health`) and wire `ContactForm` / `RecruiterEnquiryForm` when ready.

---

## Exact Files Summary

| Action | Path | Purpose |
| :--- | :--- | :--- |
| Create | `.env.example` | Required Supabase & site env var keys (no secrets) |
| Create | `src/lib/supabase/client.ts`, `server.ts`, `admin.ts` | Supabase SSR & admin clients |
| Create | `database/migrations/001_*.sql` – `008_*.sql` | Schema, RLS, and private storage buckets |
| Create | `database/seeds/001_campuses.sql` | Initial 3-campus seed (`Bengaluru`, `Patna`, `Mangalore`) |
| Create | `src/types/database.ts` | PostgreSQL TypeScript types |
| Create | `src/lib/auth/guards.ts`, `src/lib/audit/logger.ts`, `src/lib/storage/signed-urls.ts` | Server security, audit, and signed URL utilities |
| Create | `src/app/api/health/route.ts`, `src/app/api/enquiries/*/route.ts` | Backend API endpoints |
| Modify | `package.json`, `next.config.ts` | Add Supabase packages; configure `turbopack.root` |
| Modify (Later) | `src/components/forms/contact-form.tsx`, `recruiter-enquiry-form.tsx` | Connect validated forms to backend API routes |

---

**Status:** Awaiting approval before installing Supabase packages or creating database migrations.

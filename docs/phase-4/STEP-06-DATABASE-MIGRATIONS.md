# QUAD CSE — Phase 4, Step 06: Version-Controlled Supabase Migrations

**Migration Directory:** [`supabase/migrations/`](../../supabase/migrations)  
**Target Topology:** Single central PostgreSQL database serving Bengaluru, Patna, and Mangalore  
**Status:** Implemented and tested locally; ready to apply to the remote `quad-cse` Supabase project.

---

## 1. Migration Inventory (Dependency Order)

| Order | Migration File | Scope |
| :---: | :--- | :--- |
| 1 | [`20261226130501_001_foundation_extensions_and_enums.sql`](../../supabase/migrations/20261226130501_001_foundation_extensions_and_enums.sql) | `pgcrypto` extension, `set_updated_at()` trigger function, `prevent_ledger_mutation()` trigger function, and 7 core PostgreSQL ENUM types (`campus_code`, `campus_rollout_status`, `user_role`, `drive_tier`, `opportunity_category`, `attendance_status`, `trust_standing`). |
| 2 | [`20261226130502_002_campuses_and_academics.sql`](../../supabase/migrations/20261226130502_002_campuses_and_academics.sql) | `campuses`, `programmes`, `batches`, `academic_terms`, `campus_schedules`. |
| 3 | [`20261226130503_003_users_roles_and_permissions.sql`](../../supabase/migrations/20261226130503_003_users_roles_and_permissions.sql) | `users` (1:1 with `auth.users`), `roles`, `permissions`, `role_permissions`, `user_role_assignments`. |
| 4 | [`20261226130504_004_students_and_policies.sql`](../../supabase/migrations/20261226130504_004_students_and_policies.sql) | `student_registry`, `student_profiles`, `student_documents`, `policy_versions`, `policy_acknowledgements`. |
| 5 | [`20261226130505_005_companies_drives_and_placements.sql`](../../supabase/migrations/20261226130505_005_companies_drives_and_placements.sql) | `companies`, `company_contacts`, `placement_drives`, `drive_target_campuses`, `applications`, `interviews`, `offers`. |
| 6 | [`20261226130506_006_events_attendance_and_trust.sql`](../../supabase/migrations/20261226130506_006_events_attendance_and_trust.sql) | `events`, `attendance_records`, `attendance_disputes`, `trust_accounts`, `trust_transactions` (append-only), `trust_statements`. |
| 7 | [`20261226130507_007_governance_welfare_and_recovery.sql`](../../supabase/migrations/20261226130507_007_governance_welfare_and_recovery.sql) | `incidents`, `conduct_cases`, `notices`, `case_responses`, `case_evidence`, `case_decisions`, `appeals` (with independent adjudication trigger), `welfare_checkins`, `recovery_plans`, `pause_periods`. |
| 8 | [`20261226130508_008_imports_notifications_and_audit.sql`](../../supabase/migrations/20261226130508_008_imports_notifications_and_audit.sql) | `import_jobs`, `import_rows`, `import_validation_errors`, `notifications`, `audit_logs` (append-only). |

---

## 2. Database Guarantees & Safety Controls

- **Repeatable & Non-Destructive:** Uses `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, idempotent `DO $$ ... END $$;` enum creation, and `DROP TRIGGER IF EXISTS ...; CREATE TRIGGER ...` without any `DROP TABLE` or destructive `ALTER` statements.
- **UUID Primary Keys & UTC Timestamps:** Every domain table uses `UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `TIMESTAMPTZ` stored in UTC, and `set_updated_at()` triggers on mutable tables.
- **Append-Only Enforcement:** `trust_transactions` and `audit_logs` attach `BEFORE UPDATE OR DELETE` triggers calling `public.prevent_ledger_mutation()`.
- **Independent Appellate Review:** `appeals` attaches `enforce_independent_appeal_adjudication()` to prevent `adjudicated_by` from matching `case_decisions.decided_by`.
- **No Unrestricted Public Access:** `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` is enabled on all **43** tables with zero `anon` or `USING (true)` policies (deny-all default until scoped RLS policies are applied).
- **No Invented Policy Rules or Real Student Data:** No institution-specific deduction amounts, score thresholds, retention durations, or real student records are inserted in these migrations.

---

## 3. Development Database Test Results

Tested against local PostgreSQL (`quad_cse_dev` with a minimal `auth.users(id UUID PRIMARY KEY)` stub simulating Supabase Auth):

1. **Initial Migration Run (`001`–`008` with `ON_ERROR_STOP=1`):** Passed with exit code `0`.
2. **Repeatability Run (`001`–`008` re-applied a second time):** Passed with exit code `0` (all `IF NOT EXISTS` and trigger replacements succeeded cleanly).
3. **Table & RLS Verification:**
   - Query: `SELECT count(*), count(*) FILTER (WHERE rowsecurity) FROM pg_tables WHERE schemaname = 'public';`
   - Result: `43|43` (all 43 tables created and RLS-enabled).
4. **Append-Only Trigger Verification:**
   - Attempted `UPDATE` on `public.audit_logs` inside a rolled-back transaction raised `ERROR: Table audit_logs is append-only; UPDATE operations are prohibited.`

---

## 4. Manual Supabase Dashboard / CLI Actions Required

Because `supabase` CLI is not installed in this local environment, apply the migrations to your remote `quad-cse` Supabase project using one of the following options:

1. **Option A — Supabase CLI (Recommended once installed):**
   - Install Supabase CLI (`brew install supabase/tap/supabase`), run `supabase login`, `supabase link --project-ref <your-project-ref>`, and `supabase db push`.
2. **Option B — Supabase Dashboard SQL Editor:**
   - Open **Supabase Dashboard → SQL Editor** in the `quad-cse` project.
   - Execute each file in `supabase/migrations/` strictly in numeric order (`001` through `008`).
3. **Next Steps (Separate Approved Steps):**
   - Seed initial campus rows (`bengaluru`, `patna`, `mangalore`) and canonical `roles` / `permissions`.
   - Apply scoped Row-Level Security (RLS) policies and create private Storage buckets (`student-documents`, `attendance-evidence`, `governance-evidence`, `approved-policy-pdfs`) with **Public bucket = OFF**.

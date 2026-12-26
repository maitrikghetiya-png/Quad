# QUAD CSE — Phase 4, Step 11: Production Row-Level Security (RLS)

**Migrations:** [`20261226132200_010_rbac_policies_and_audit.sql`](../../supabase/migrations/20261226132200_010_rbac_policies_and_audit.sql), [`20261226133800_011_complete_rls_security.sql`](../../supabase/migrations/20261226133800_011_complete_rls_security.sql)  
**Automated PostgreSQL Isolation Tests:** [`tests/rls.test.ts`](../../tests/rls.test.ts)  
**Coverage:** `45 / 45` tables in `public` have `ENABLE ROW LEVEL SECURITY` and explicit scoped policies.

---

## 1. Security Architecture & Anti-Recursion Design

- **Deny by Default:** Every table enables RLS; any unauthenticated or unpermitted operation returns `0` rows or raises an RLS violation.
- **Non-Recursive `SECURITY DEFINER` Helpers:**
  - `has_role()`, `has_campus_access()`, `has_role_in_campus()`, `has_permission()`, `is_assigned_conduct_panel()`, `current_student_id()`, `current_student_campus_id()`, and `can_access_campus_or_student()`.
  - Every `SECURITY DEFINER` function explicitly sets `SET search_path = public, pg_temp` to prevent search-path hijacking and avoid recursive RLS evaluation loops.
- **Anti-Self-Escalation:** `ura_insert_admin` and `ura_update_admin` on `user_role_assignments` enforce `user_id <> auth.uid()` in addition to `has_permission('admin.roles.assign', campus_id)`, preventing any user from granting or modifying their own roles.
- **Service-Role Isolation:** `SUPABASE_SECRET_KEY` / `createAdminClient()` is strictly server-only (`src/lib/supabase/env.ts` throws in browser contexts and `admin.ts` is excluded from `src/lib/supabase/index.ts`).

---

## 2. Table-by-Table RLS Policy Summary (All 45 Tables)

| Domain | Tables | `anon` Access | `authenticated` Student Access | `authenticated` Staff / Governance Access |
| :--- | :--- | :--- | :--- | :--- |
| **Campuses & Academics** | `campuses`, `programmes`, `batches`, `academic_terms`, `campus_schedules` | `campuses` (`is_active = true` only) | Read own campus (`can_access_campus_or_student`) | Campus-scoped staff read/manage via `admin.campuses.manage`, `students.verify`, or `drives.manage` |
| **Users & RBAC** | `users`, `roles`, `permissions`, `role_permissions`, `user_role_assignments` | None | `users` & `user_role_assignments`: own row only; `roles`/`permissions` metadata read | `super_admin` (`admin.roles.assign`) for non-self `user_role_assignments` |
| **Student Identity & Docs** | `student_registry`, `student_profiles`, `student_documents`, `staff_profiles`, `profile_change_requests` | None | Self-only read; `student_profiles` personal fields update; `student_documents` pending upload; `profile_change_requests` insert/read own | Campus-scoped `students.read` / `students.verify`; `staff_profiles` self or `admin.staff.read` |
| **Policies** | `policy_versions`, `policy_acknowledgements` | `policy_versions` (`is_active = true` only) | Read active policies; insert/read own `policy_acknowledgements` | `admin.campuses.manage` / `analytics.executive` |
| **Company CRM & Drives** | `companies`, `company_contacts`, `placement_drives`, `drive_target_campuses` | None | Published drives targeting own campus only (`companies` & `company_contacts` completely hidden) | `crm.read` / `crm.write` for CRM; `drives.manage` scoped to `campus_id` |
| **Applications & Offers** | `applications`, `interviews`, `offers` | None | Self-only (`student_id = current_student_id()`); insert/withdraw own applications | Campus-scoped `applications.manage` |
| **Events & Attendance** | `events`, `attendance_records`, `attendance_disputes` | None | Own campus `events`; self-only `attendance_records` & `attendance_disputes` | Campus-scoped `attendance.read` / `attendance.write` / `drives.manage` |
| **Trust Ledger** | `trust_accounts`, `trust_transactions`, `trust_statements` | None | Self-only read (`student_id = current_student_id()`); zero write access | `trust.read` (campus-scoped); `trust_transactions` is append-only (`UPDATE`/`DELETE` blocked by trigger); zero company or `super_admin` access |
| **Conduct & Appeals** | `incidents`, `conduct_cases`, `notices`, `case_responses`, `case_evidence`, `case_decisions`, `appeals` | None | Own `notices`, `case_responses`, final `case_decisions`, and own `appeals` | `conduct_panel`: **assigned cases only** (`is_assigned_conduct_panel`); `appeals_committee`/`director`: `appeals.read` (campus-scoped); `super_admin` has zero access |
| **Welfare & Recovery** | `welfare_checkins`, `recovery_plans`, `pause_periods` | None | Self-only read | `welfare.read` (`student_success` only) for `welfare_checkins`; `trust.read`/`students.read` for recovery & pauses |
| **Imports, Alerts & Audit** | `import_jobs`, `import_rows`, `import_validation_errors`, `notifications`, `audit_logs` | None | Own `notifications` read/update only | `students.verify` / `admin.campuses.manage` for imports; `admin.audit.read` for `audit_logs` (append-only) |

---

## 3. Automated Negative & Positive Isolation Test Results

Executed `npm test` (`tests/rbac.test.ts` + `tests/rls.test.ts` against `quad_cse_dev` using `SET LOCAL ROLE anon` and `SET LOCAL ROLE authenticated` with `request.jwt.claim.sub` inside rolled-back transactions):

- **Total Tests:** `15` passed, `0` failed (exit code `0`).
- **Verified RLS Isolation Scenarios:**
  1. `anon` sees only `1` active campus (`Bengaluru`) and `0` rows in `student_registry`, `trust_accounts`, `conduct_cases`, and `companies`.
  2. `Student A` sees only `1` own row in `student_registry` and `1` own row in `trust_accounts`, and `0` rows in `conduct_cases` or `companies`.
  3. `Student A` cannot update `student_registry.roll_number` (`0` rows updated) and cannot self-escalate via `INSERT INTO user_role_assignments` (`ERROR: new row violates row-level security policy`).
  4. `Bengaluru Placement Coordinator` sees only `2` Bengaluru students (zero Patna students), `0` `welfare_checkins`, `0` `conduct_cases`, and `1` `companies` row.
  5. `Conduct Panel` sees `1` assigned case; unassigned `Conduct Panel` member sees `0` cases; `Appeals Committee` sees `1` case independently.
  6. `Super Admin` sees `0` `conduct_cases`, `0` `welfare_checkins`, and `0` `trust_accounts`.
- **Lint, Typecheck & Build:** `npm run lint && npx tsc --noEmit && npm run build` passed with exit code `0`.

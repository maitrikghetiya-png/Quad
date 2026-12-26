# QUAD CSE — Phase 4 Security Report

**Date:** 2026-12-26  
**Scope:** Secrets Hygiene, Authentication, RBAC, PostgreSQL RLS, Storage Isolation, Import Safety, and Audit Immutability

---

## 1. Secret & Credential Hygiene

- **Git Tracking Check (`git ls-files .env.local .env`):** Confirmed `.env.local` and `.env` are **not** tracked in Git (`.gitignore` excludes `.env*`).
- **Source Code Secret Scan (`rg -n "sb_secret_|sb_publishable_|eyJhbGciOi" src/ supabase/ tests/ docs/`):** Zero real API keys or JWTs found in tracked directories.
- **Server-Only Admin Isolation:** `SUPABASE_SECRET_KEY` is guarded by `typeof window !== "undefined"` in `src/lib/supabase/env.ts` and `src/lib/supabase/admin.ts` is excluded from `src/lib/supabase/index.ts`.

---

## 2. Database & Row-Level Security (RLS)

- **100% RLS Coverage:** `47` of `47` tables in `public` have `ENABLE ROW LEVEL SECURITY` enabled (`quad_cse_audit_tmp` clean-room verification).
- **Non-Recursive `SECURITY DEFINER` Functions:** `has_role`, `has_campus_access`, `has_role_in_campus`, `has_permission`, `is_assigned_conduct_panel`, `current_student_id`, `current_student_campus_id`, and `can_access_campus_or_student` all enforce `SET search_path = public, pg_temp`.
- **Anti-Self-Escalation:** `user_role_assignments` `INSERT` and `UPDATE` policies enforce `user_id <> auth.uid()`.
- **Domain Isolation Verified:**
  - `anon`: sees active campuses (`Bengaluru`) and active public policies only; `0` rows in student, trust, conduct, welfare, and CRM tables.
  - `Student`: self-only read on `student_registry`, `student_profiles`, `trust_accounts`, `applications`, `attendance_records`, and own notices/appeals; `0` peer rows; cannot modify verified `student_registry` fields.
  - `Campus Staff`: restricted to assigned `campus_id` unless an active `is_cross_campus_grant` row exists.
  - `Conduct Panel`: assigned cases only (`assigned_panel_lead_id = auth.uid()`).
  - `Appeals Committee / Director`: independent appellate access; DB trigger `enforce_independent_appeal_adjudication()` blocks the original decision maker from adjudicating an appeal.
  - `Super Admin`: technical admin only (`0` conduct cases, `0` welfare check-ins, `0` trust accounts, zero policy adjudication permissions).

---

## 3. Application, Import, Storage & Audit Hardening

- **Authentication & Rate Limiting:** Server-side `getUser()` + `email_confirmed_at` verification, sliding-window rate limiting on login/register/password-reset (`429`), and restricted registration (`403`) until `ALLOWED_INSTITUTIONAL_EMAIL_DOMAINS` is configured.
- **Excel/CSV Import Security:** `.csv`/`.xlsx` extension + MIME + `5 MB` + magic-byte validation, private staging in `import_rows` (never direct writes to `student_registry`), verified-record protection (`skip`), explicit `approve` gate, and CWE-1236 formula-injection neutralization (`sanitizeSpreadsheetCell`).
- **Private Storage Security:** `public = false` buckets, UUID object keys, magic-byte checks, short-lived signed URLs (`60s` default, `300s` max), and separate `governance-evidence` bucket restricted to assigned Conduct Panel / Appeals Committee.
- **Audit Immutability:** `audit_logs` and `trust_transactions` block `UPDATE` and `DELETE` via `prevent_ledger_mutation()`; `sanitizeAuditMetadata()` redacts passwords, tokens, secrets, and medical fields.

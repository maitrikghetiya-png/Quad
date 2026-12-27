# QUAD CSE — Phase 5 Security Report

**Date:** 2026-12-27  
**Scope:** Student Portal Isolation, Immutability, Storage, Eligibility & Secrets Verification

---

## 1. Verified Security Boundaries

1. **Self-Only Student Isolation (`tests/rls.test.ts`, `tests/phase5-security-isolation.test.ts`):**
   - Student A reads `0` rows from Student B's `student_registry`, `trust_accounts`, `student_achievements`, `offers`, and `applications` under PostgreSQL RLS.
2. **Read-Only Institutional Fields (`tests/student-profile.test.ts`, `tests/rls.test.ts`):**
   - `studentSelfUpdateSchema` (`.strict()`) rejects `rollNumber`, `campusId`, and `verificationStatus`; PostgreSQL RLS blocks direct updates to `student_registry` by students (`0` rows updated).
3. **Unverified Users Blocked (`src/app/(student)/layout.tsx`, `src/lib/supabase/auth.ts`):**
   - `requireAuthenticatedUser()` and `(student)/layout.tsx` reject unauthenticated (`401` / `307 /login`) and unverified-email (`403` / `307 /login?error=email_unverified`) users.
4. **Append-Only Trust Score & Pending Deduction Separation:**
   - Students have `SELECT`-only access on `trust_accounts`, `trust_transactions`, and `trust_statements`. `prevent_ledger_mutation()` blocks `UPDATE`/`DELETE`. Pending disputes/notices never alter `appliedScore`.
5. **Application & Achievement Immutability (`tests/phase5-security-isolation.test.ts`):**
   - `applications_update` RLS restricts students to `status = 'withdrawn'` only; updating `status = 'offered'` raises an RLS error.
   - `student_achievements_insert_self` blocks self-verifying (`verification_status = 'verified'`).
6. **Private Storage & Signed URLs (`tests/private-storage.test.ts`):**
   - `public = false` buckets, UUID object keys, magic-byte validation, and `60s–300s` signed URLs.
7. **Secrets Hygiene:**
   - `git ls-files .env.local .env` confirmed `.env.local` is untracked; `rg` across `src/`, `supabase/`, `tests/`, and `docs/` found zero real API keys or JWTs.

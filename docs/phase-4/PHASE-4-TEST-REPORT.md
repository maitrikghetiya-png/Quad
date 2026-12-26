# QUAD CSE — Phase 4 Test Report

**Date:** 2026-12-26  
**Execution Environment:** Local PostgreSQL (`quad_cse_dev` + clean-room `quad_cse_audit_tmp`), Node.js `v22.23.5`, Next.js `16.5.3` (Turbopack)

---

## 1. Automated Test Suite (`npm test`)

Executed `node --test --experimental-strip-types tests/*.test.ts`:
- **Total:** `28` tests executed
- **Passed:** `28`
- **Failed:** `0`

| Test File | Tests | Scope Verified |
| :--- | :---: | :--- |
| [`tests/rbac.test.ts`](../../tests/rbac.test.ts) | 9 | Deny-by-default, all 9 roles, campus scoping, cross-campus grant, assigned Conduct Panel, independent Appeals, Super Admin policy-authority exclusion |
| [`tests/rls.test.ts`](../../tests/rls.test.ts) | 6 | Live PostgreSQL `anon` and `authenticated` JWT-simulated isolation across `student_registry`, `trust_accounts`, `welfare_checkins`, `conduct_cases`, `companies`, and anti-self-escalation |
| [`tests/student-import.test.ts`](../../tests/student-import.test.ts) | 4 | File validation, CSV fixture parsing, `.xlsx` parsing, duplicate detection, verified-record protection, configurable domain allowlist, formula-injection sanitization |
| [`tests/private-storage.test.ts`](../../tests/private-storage.test.ts) | 3 | File extension/MIME/magic-byte validation, non-guessable UUID paths, TTL clamping, role-based upload/download authorization |
| [`tests/audit-logging.test.ts`](../../tests/audit-logging.test.ts) | 3 | Metadata secret/medical redaction, DB triggers on critical tables, RLS read denial for ordinary users, `DELETE` immutability |
| [`tests/phase4-audit-checks.test.ts`](../../tests/phase4-audit-checks.test.ts) | 3 | Foreign key constraint rejection, case-insensitive duplicate unique constraint rejection, incorrect campus & missing field import rejection, signed URL TTL bounds |

---

## 2. Clean-Room Database Migration & Seed Verification

- Created fresh database `quad_cse_audit_tmp`, applied all 15 migrations (`001`–`015`) with `ON_ERROR_STOP=1`, ran `supabase/seed.sql` twice consecutively, and ran `supabase/seeds/002_synthetic_bengaluru_registry.sql`.
- **Result:** Exit code `0`; verified `3` campuses (`Bengaluru`, `Patna`, `Mangalore`) with zero duplicates, and `47 / 47` tables with `rowsecurity = true`. Dropped `quad_cse_audit_tmp` after verification.

---

## 3. Build, Lint, TypeScript & Live HTTP Checks

- `npm run lint` (`eslint`) — **Passed** (exit code `0`)
- `npx tsc --noEmit` — **Passed** (exit code `0`)
- `npm run build` (`next build`) — **Passed** (exit code `0`, 38 routes compiled)
- **Live HTTP Verification (`next start -p 3006`):**
  - Public routes (`/`, `/about`, `/campuses`, `/placements`, `/opportunities`, `/policy`, `/login`, `/register`) → `HTTP 200`
  - Protected portal routes (`/dashboard`, `/admin`) → `HTTP 307` redirect to `/login`
  - Protected API routes (`/api/profile`, `/api/registry`, `/api/imports/students`, `/api/audit-logs`, `POST /api/storage/upload`, `POST /api/storage/signed-url`) → `HTTP 401`

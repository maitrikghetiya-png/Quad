# QUAD CSE — Phase 5 Test Report

**Date:** 2026-12-27  
**Environment:** Local PostgreSQL (`quad_cse_dev`), Node.js `v22.23.5`, Next.js `16.5.3` (Turbopack)

---

## 1. Automated Unit & Integration Tests (`npm test`)

Executed `node --test --experimental-strip-types tests/*.test.ts`:
- **Total:** `49` tests executed
- **Passed:** `49`
- **Failed:** `0`

| Test Suite | Tests | Scope |
| :--- | :---: | :--- |
| `tests/rbac.test.ts` | 9 | All 9 roles, campus scoping, cross-campus grants, Conduct Panel, Appeals, Super Admin |
| `tests/rls.test.ts` | 6 | Live PostgreSQL `anon` and `authenticated` isolation & anti-self-escalation |
| `tests/phase5-security-isolation.test.ts` | 2 | Cross-student isolation on `student_achievements`, `offers`, `applications`; blocked `offered` & self-verify |
| `tests/student-import.test.ts` | 4 | CSV/XLSX parsing, duplicates, verified-record protection, formula-injection sanitization |
| `tests/private-storage.test.ts` | 3 | File validation, UUID keys, TTL bounds, role-based upload/download auth |
| `tests/audit-logging.test.ts` | 3 | Secret/medical redaction, critical table triggers, RLS & `DELETE` immutability |
| `tests/phase4-audit-checks.test.ts` | 3 | FK/unique constraints, invalid campus/missing fields import, signed URL TTL |
| `tests/student-dashboard.test.ts` | 3 | IST formatting, application & attendance summaries |
| `tests/student-profile.test.ts` | 3 | Personal field/URL validation, institutional field rejection |
| `tests/profile-completion.test.ts` | 3 | Configurable completion rules, unverified record exclusion |
| `tests/student-opportunities.test.ts` | 2 | Compensation/eligibility formatting and academic checks |
| `tests/drive-eligibility.test.ts` | 2 | Deadline cutoff, premium Trust Score threshold, unavailable state |
| `tests/student-attendance.test.ts` | 1 | IST Monday-start weekly attendance grouping |
| `tests/student-offers.test.ts` | 2 | `1.5x` fixed-CTC upgrade rule, 3-working-day declaration deadline |
| `tests/student-achievements.test.ts` | 2 | 8 categories, anti-self-verification, staff review schema |
| `tests/student-notifications-concerns.test.ts` | 1 | Disabled/consent-gated email notification provider |

---

## 2. Lint, TypeScript, Build & Live HTTP Integration

- `npm run lint` — **Passed** (exit code `0`)
- `npx tsc --noEmit` — **Passed** (exit code `0`)
- `npm run build` — **Passed** (exit code `0`, `62` routes compiled)
- **Live HTTP Integration Check (`next start -p 3007`):**
  - `9` public routes (`/`, `/about`, `/campuses`, `/opportunities`, `/placements`, `/achievements`, `/policy`, `/login`, `/register`) → `HTTP 200`
  - `15` protected student portal routes (`/dashboard`, `/student/*`) → `HTTP 307` redirect to `/login`
  - `11` protected student API routes → `HTTP 401`

---

## 3. Playwright Browser E2E Status

- **Not Executed:** `tests/e2e/student-portal.spec.mjs` failed with `ERR_MODULE_NOT_FOUND: Cannot find package 'playwright'` because `playwright` is not installed in `package.json`. Install `playwright` in `devDependencies` to run browser-level desktop/mobile E2E checks.

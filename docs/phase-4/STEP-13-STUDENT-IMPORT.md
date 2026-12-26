# QUAD CSE — Phase 4, Step 13: Secure Student Excel/CSV Import Workflow

**Database Migration:** [`supabase/migrations/20261226161200_013_student_import_workflow.sql`](../../supabase/migrations/20261226161200_013_student_import_workflow.sql)  
**Import Engine:** [`src/lib/imports/student-import.ts`](../../src/lib/imports/student-import.ts)  
**API Endpoints:** [`GET/POST /api/imports/students`](../../src/app/api/imports/students/route.ts), [`GET/PATCH /api/imports/students/[jobId]`](../../src/app/api/imports/students/%5BjobId%5D/route.ts)  
**Synthetic Fixtures & Tests:** [`tests/fixtures/synthetic-students.csv`](../../tests/fixtures/synthetic-students.csv), [`tests/student-import.test.ts`](../../tests/student-import.test.ts)

---

## 1. Staged Import Workflow (12 Steps)

1. **Private Staging Upload (`POST /api/imports/students`):** Authorized staff (`students.verify`) upload `.csv` or `.xlsx` files (max `5 MB`, max `5,000` rows). Files are stored in the private `student-imports` bucket (never public).
2. **CSV & Excel Parsing:** Parsed server-side via `exceljs` without executing formulas.
3. **Column Mapping:** Auto-inferred via `inferColumnMapping()` and adjustable by staff via `PATCH /api/imports/students/[jobId]` (`action: "remap"`).
4. **Required Field & Type Validation:** Validates `rollNumber`, `officialEmail`, `fullName`, `campusCode`, `programmeCode`, `batchCode`, and optional `academicYear` (`1–6`).
5. **Reference & Configurable Domain Validation:** Resolves campus, programme, and batch IDs against PostgreSQL. Email domain validation reads `ALLOWED_INSTITUTIONAL_EMAIL_DOMAINS` from environment configuration; when unset, no domain allowlist is invented and rows emit a `warning` (`EMAIL_DOMAIN_ALLOWLIST_UNCONFIGURED`).
6. **Duplicate & Conflict Detection:** Flags duplicate `rollNumber` / `officialEmail` within the file and detects conflicting identities against `student_registry`.
7. **Preview (`valid`, `warning`, `error`):** Returns staged row severities and field-level `import_validation_errors`.
8. **Row Rejection & Remapping:** Staff can remap columns (`action: "remap"`) or reject specific rows (`action: "reject_rows"`).
9. **Explicit Approval Gate:** Live `student_registry` is **never** written during upload. Staff must explicitly send `PATCH /api/imports/students/[jobId]` with `{"action":"approve"}`.
10. **Idempotent Execution:** Re-approving a completed job returns the existing `reconciliation_summary` without duplicating students; existing unverified/pending records update idempotently while `verified` records are protected (`skip`).
11. **Reconciliation Report & Safe Export:** Produces `created`, `updated`, `skipped`, and `rejected` counts, downloadable via `GET /api/imports/students/[jobId]?format=csv` with formula-injection sanitization (`sanitizeSpreadsheetCell()`).
12. **Audit Trail:** Logs `student_import_staged`, `student_import_approved_and_executed`, and `student_registry_verifications` entries.

---

## 2. Manual Supabase Dashboard Step

- In **Supabase Dashboard → Storage**, create a private bucket named **`student-imports`** with **Public bucket = OFF** so staged spreadsheets are accessible only to authorized staff.

---

## 3. Verification Results

- **Migration `013` Repeatability (`quad_cse_dev`):** Applied twice consecutively with `ON_ERROR_STOP=1` (exit code `0`).
- **Automated Tests (`npm test`):** `19` passed, `0` failed (including 4 new import tests covering file validation, CSV fixture parsing, in-memory `.xlsx` parsing, configurable email domain allowlists, verified-record protection, and formula-injection sanitization).
- **Lint, Typecheck & Build:** `npm run lint && npx tsc --noEmit && npm run build` passed with exit code `0`.

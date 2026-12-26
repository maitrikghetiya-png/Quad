# QUAD CSE — Phase 4, Step 14: Private Supabase Storage

**Database Migration:** [`supabase/migrations/20261226162000_014_private_storage_buckets.sql`](../../supabase/migrations/20261226162000_014_private_storage_buckets.sql)  
**Storage Security Service:** [`src/lib/storage/private-storage.ts`](../../src/lib/storage/private-storage.ts)  
**API Endpoints:** [`POST /api/storage/upload`](../../src/app/api/storage/upload/route.ts), [`POST /api/storage/signed-url`](../../src/app/api/storage/signed-url/route.ts)  
**Automated Tests:** [`tests/private-storage.test.ts`](../../tests/private-storage.test.ts)

---

## 1. Private Storage Buckets & Separation

All buckets are configured with **`public = false`** (zero public listing or "anyone with the link" URLs):

| Document Category | Private Bucket | Allowed Extensions | Access Boundary |
| :--- | :--- | :--- | :--- |
| `student_cv` | `student-cvs` | `.pdf`, `.docx` | Owning student + campus-scoped authorized staff |
| `certificate` | `student-certificates` | `.pdf`, `.png`, `.jpg`, `.jpeg` | Owning student + campus-scoped authorized staff |
| `academic_document` | `student-academic-docs` | `.pdf`, `.png`, `.jpg`, `.jpeg` | Owning student + campus-scoped authorized staff |
| `placement_document` | `placement-documents` | `.pdf`, `.docx` | Owning student (download) + campus placement staff |
| `case_evidence` | `governance-evidence` | `.pdf`, `.png`, `.jpg`, `.jpeg` | **Strictly isolated:** assigned `conduct_panel` lead or `appeals_committee` / `director` only |

---

## 2. Security Controls

1. **Non-Guessable Storage Paths:** `buildPrivateObjectKey()` stores files at `<campusId>/<category>/<ownerEntityId>/<uuid>.<ext>`, never exposing raw user filenames.
2. **Pre-Upload & Pre-Download Authorization:** `authorizeStorageAction()` verifies email verification, RBAC permissions, campus scope, and case assignment before uploading or issuing a signed URL.
3. **Short-Lived Expiring Signed URLs:** `POST /api/storage/signed-url` defaults to `60` seconds (capped at `300` seconds via `clampSignedUrlTtl()`), never issuing permanent public URLs.
4. **File Validation:** `validatePrivateUpload()` enforces category extension allowlists, MIME type allowlists, a `10 MB` size cap, and binary magic-byte checks (`%PDF-`, PNG, JPEG, DOCX ZIP header).
5. **Audit Logging:** Both `private_document_uploaded` and `private_document_signed_url_issued` are recorded in immutable `audit_logs`.
6. **Configurable Retention Controls:** `public.document_retention_policies` stores category retention configuration with `retention_days = NULL` by default until institutionally approved (no retention periods are invented).

---

## 3. Verification Results

- **Migration `014` Repeatability (`quad_cse_dev`):** Applied twice consecutively (`ON_ERROR_STOP=1`, exit code `0`).
- **Automated Tests (`npm test`):** `22` passed, `0` failed (including 3 new storage tests covering file validation, non-guessable UUID paths, TTL clamping, and role-based upload/download authorization).
- **Lint, Typecheck & Build:** `npm run lint && npx tsc --noEmit && npm run build` passed with exit code `0`.

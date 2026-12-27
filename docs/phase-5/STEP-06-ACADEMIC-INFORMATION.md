# QUAD CSE — Phase 5, Step 06: Academic Information Section

**Database Migration:** [`supabase/migrations/20261227121000_017_programme_department.sql`](../../supabase/migrations/20261227121000_017_programme_department.sql)  
**Portal Route:** [`/student/academics`](../../src/app/(student)/student/academics/page.tsx)  
**Correction Workflow:** [`AcademicCorrectionDialog`](../../src/components/student/academic-correction-dialog.tsx) → [`POST /api/profile/change-requests`](../../src/app/api/profile/change-requests/route.ts) → [`PATCH /api/profile/change-requests/[id]`](../../src/app/api/profile/change-requests/%5Bid%5D/route.ts)

---

## 1. Displayed Institutional Fields (Read-Only)

| Field | Source Column | Notes |
| :--- | :--- | :--- |
| **Student ID** | `student_registry.roll_number` | Read-only institutional identifier |
| **Campus** | `campuses.name` | Supports `Bengaluru`, `Patna`, and `Mangalore` |
| **Programme** | `programmes.name`, `programmes.degree_level` | Fetched from `programmes` |
| **Department** | `programmes.department` | Displays `"Not yet assigned"` when `NULL` (never invented) |
| **Batch** | `batches.name` | Fetched from `batches` |
| **Admission Year** | `batches.intake_year` | Fetched from `batches` |
| **Current Academic Year** | `student_registry.academic_year` | Displays `Year N` or `"Not set"` |
| **Semester** | `academic_terms.name`, `academic_terms.term_number` | Campus- and batch-scoped `is_current = true` term |
| **Academic Status** | `student_registry.academic_standing`, `enrollment_status` | Read-only institutional status |
| **Verification Status** | `student_registry.verification_status`, `verified_at` | Displayed with `Asia/Kolkata` timestamp |

---

## 2. Security & Workflow Controls

- **Self-Only RLS & Server Auth:** `student/academics/page.tsx` calls `requireAuthenticatedUser()` and queries `student_registry` with `user_id = auth.uid()`.
- **Authorized Staff Corrections Only:** Students cannot edit institutional fields directly; they submit a request via `AcademicCorrectionDialog` (`POST /api/profile/change-requests`), which requires authorized staff approval (`PATCH /api/profile/change-requests/[id]`).

---

## 3. Verification Results

- `017_programme_department.sql` applied twice consecutively to `quad_cse_dev` (`ON_ERROR_STOP=1`, exit code `0`).
- `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` passed with exit code `0`.

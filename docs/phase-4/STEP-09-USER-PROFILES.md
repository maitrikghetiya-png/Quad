# QUAD CSE — Phase 4, Step 09: User Profile Foundation

**Migration:** [`supabase/migrations/20261226131800_009_user_profile_foundation.sql`](../../supabase/migrations/20261226131800_009_user_profile_foundation.sql)  
**Validation & Completion:** [`src/lib/validations/profile.ts`](../../src/lib/validations/profile.ts), [`src/lib/profile/completion.ts`](../../src/lib/profile/completion.ts)  
**API Endpoints:** [`/api/profile`](../../src/app/api/profile/route.ts), [`/api/profile/change-requests`](../../src/app/api/profile/change-requests/route.ts), [`/api/profile/change-requests/[id]`](../../src/app/api/profile/change-requests/[id]/route.ts)

---

## 1. Supported Profile Types

| Profile Type | Backing Tables | Link to Supabase Auth |
| :--- | :--- | :--- |
| **Student Profiles** | `student_registry` + `student_profiles` | `student_registry.user_id` → `public.users(id)` → `auth.users(id)` |
| **Placement Staff Profiles** | `staff_profiles` (`staff_category = 'placement_staff'`) | `staff_profiles.user_id` → `public.users(id)` → `auth.users(id)` |
| **Faculty Profiles** | `staff_profiles` (`staff_category = 'faculty'`) | `staff_profiles.user_id` → `public.users(id)` → `auth.users(id)` |
| **Administrative Staff Profiles** | `staff_profiles` (`staff_category = 'administrative_staff'`) | `staff_profiles.user_id` → `public.users(id)` → `auth.users(id)` |

---

## 2. Student Profile Fields & Immutability Boundary

- **Verified Institutional Fields (`student_registry` — Staff-Controlled):**
  - Student ID (`roll_number`), Full name (`full_name`), Official email (`official_email`), Campus (`campus_id`), Programme (`programme_id`), Batch (`batch_id`), Academic year (`academic_year`, `1–6`), and Verification status (`verification_status`: `unverified | pending_review | verified | rejected`, with `verified_by` and `verified_at`).
- **Permitted Personal Fields (`student_profiles` — Student Self-Editable):**
  - Contact information (`contact_phone`, `alternate_email`, `emergency_contact_name`, `emergency_contact_phone`), `preferred_name`, `bio`, `linkedin_url`, `github_url`, `portfolio_url`, `skills_summary`, `public_showcase_consent`, and server-computed `profile_completion_status` (`incomplete | in_progress | complete`) + `profile_completion_percentage` (`0–100`).

---

## 3. Security & Privacy Controls

1. **Strict Field-Level Validation:** `studentSelfUpdateSchema` and `staffSelfUpdateSchema` use Zod `.strict()` so any attempt to submit verified institutional fields (e.g., `rollNumber`, `fullName`, `campusId`, `programmeId`, `batchId`, `academicYear`, `verificationStatus`) via `PATCH /api/profile` is rejected with `400 Bad Request`.
2. **Staff Approval Workflow for Institutional Identity Changes:** Users submit requests via `POST /api/profile/change-requests` (`profile_change_requests` table). Only authorized staff (`faculty_admin`, `student_success`, `placement_coordinator`, `director`, `super_admin`) scoped to that campus can approve or reject via `PATCH /api/profile/change-requests/[id]`, which applies approved changes to `student_registry` / `staff_profiles` and writes an immutable entry to `audit_logs`.
3. **No Private Staff or Conduct Exposure:** `GET /api/profile` returns only the authenticated, email-verified user's own profile fields and never queries or exposes `conduct_cases`, `incidents`, `welfare_checkins`, or internal staff notes.
4. **Synthetic Records Only:** Verified against `quad_cse_dev` using synthetic rolled-back test rows; zero real student records exist in migrations or tests.

---

## 4. Verification Results

- **Migration `009` Repeatability (`quad_cse_dev`):** Applied twice consecutively with `ON_ERROR_STOP=1` (exit code `0`); `45` of `45` tables have RLS enabled.
- **Synthetic Profile & Constraint Test (`quad_cse_dev`):** Verified `student_registry`, `student_profiles`, `staff_profiles`, and `profile_change_requests` inserts and foreign key / check constraints inside a rolled-back transaction (exit code `0`).
- **Build & Typecheck:** `npm run lint && npx tsc --noEmit && npm run build` passed with exit code `0`.

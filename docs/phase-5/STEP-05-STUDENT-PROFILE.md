# QUAD CSE — Phase 5, Step 05: Student Profile Module

**Database Migration:** [`supabase/migrations/20261227120600_016_student_profile_rls_and_interests.sql`](../../supabase/migrations/20261227120600_016_student_profile_rls_and_interests.sql)  
**Validation:** [`src/lib/validations/profile.ts`](../../src/lib/validations/profile.ts)  
**API Endpoint:** [`GET/PATCH /api/profile`](../../src/app/api/profile/route.ts)  
**Portal UI & Route:** [`StudentProfileView`](../../src/components/student/student-profile-view.tsx), [`/student/profile`](../../src/app/(student)/student/profile/page.tsx)  
**Tests:** [`tests/student-profile.test.ts`](../../tests/student-profile.test.ts)

---

## 1. Profile Sections & Editability Boundary

| Section | Backing Table | Student Access |
| :--- | :--- | :--- |
| **Verified Institutional Record** (Full name, Student ID, Campus, Programme, Batch, Academic year, Verification status) | `student_registry` | **Read-only** (students cannot change campus, student ID, or verified academic fields) |
| **Profile Photograph** | `student_profiles.avatar_storage_key` | Read-only avatar placeholder until institutional photo upload policy is enabled |
| **Personal & Contact Details** (Preferred name, Bio, Contact phone, Alternate email, Emergency contact) | `student_profiles` | Editable by owning student (`PATCH /api/profile`) |
| **Skills, Career Interests & Links** (`skills_summary`, `career_interests`, `linkedin_url`, `github_url`, `portfolio_url`) | `student_profiles` | Editable by owning student with strict `http://`/`https://` URL validation |

---

## 2. Security & Validation Guarantees

- **Self-Only RLS & Server Auth:** `student/profile/page.tsx` and `/api/profile` call `requireAuthenticatedUser()` and query by `user_id = auth.uid()`. Migration `016` adds `student_profiles_insert_self` so first-time `.upsert()` succeeds safely under RLS.
- **Strict Field Allowlisting:** `studentSelfUpdateSchema` uses `.strict()`, rejecting any payload containing `rollNumber`, `campusId`, `programmeId`, `batchId`, `academicYear`, or `verificationStatus` with `400 Bad Request`.
- **Timestamp & Completion Tracking:** Every save recalculates `profile_completion_percentage` / `profile_completion_status` and updates `updated_at` via the PostgreSQL `set_updated_at()` trigger (displayed in `Asia/Kolkata`).

---

## 3. Verification Results

- `016_student_profile_rls_and_interests.sql` applied twice consecutively to `quad_cse_dev` (`ON_ERROR_STOP=1`, exit code `0`).
- `npm test` — `34` passed, `0` failed (including 3 new `tests/student-profile.test.ts` tests).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

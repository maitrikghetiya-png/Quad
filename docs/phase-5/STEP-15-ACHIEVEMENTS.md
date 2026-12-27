# QUAD CSE — Phase 5, Step 15: Student Achievements Module

**Database Migration:** [`supabase/migrations/20261227123500_021_student_achievements.sql`](../../supabase/migrations/20261227123500_021_student_achievements.sql)  
**Validation:** [`src/lib/validations/achievements.ts`](../../src/lib/validations/achievements.ts)  
**APIs:** [`GET/POST /api/student/achievements`](../../src/app/api/student/achievements/route.ts), [`PATCH /api/student/achievements/[id]`](../../src/app/api/student/achievements/%5Bid%5D/route.ts), [`PATCH /api/staff/achievements/[id]`](../../src/app/api/staff/achievements/%5Bid%5D/route.ts)  
**Portal Page:** [`/student/achievements`](../../src/app/(student)/student/achievements/page.tsx)  
**Tests:** [`tests/student-achievements.test.ts`](../../tests/student-achievements.test.ts)

---

## 1. Supported Categories & Workflow

- **8 Categories:** `hackathon_participation`, `hackathon_win`, `certification`, `technical_project`, `internship`, `competition`, `leadership`, `research_publication`.
- **Pending by Default:** All student submissions enter `student_achievements` with `verification_status = 'pending'`. Students can edit only their own `pending` submissions and can never self-verify (`student_achievements_insert_self` & `student_achievements_update_self_pending` RLS + `.strict()` Zod schema).
- **Private Proof Protection:** Uploaded proof files go to the private `student-certificates` bucket via `POST /api/storage/upload`.
- **Staff Verification & Campus Reporting:** Authorized campus staff (`students.verify`) approve or reject via `PATCH /api/staff/achievements/[id]`, logged to `audit_logs`. Indexed by `(campus_id, verification_status, category)` for campus-aware reporting.

---

## 2. Verification Results

- `021_student_achievements.sql` applied twice consecutively to `quad_cse_dev` (`ON_ERROR_STOP=1`, exit code `0`).
- `npm test` — `44` passed, `0` failed (including 2 new `tests/student-achievements.test.ts` tests).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

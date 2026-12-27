# QUAD CSE — Phase 5, Step 11: Student Opportunities Board

**Database Migration:** [`supabase/migrations/20261227121800_018_student_opportunities_board.sql`](../../supabase/migrations/20261227121800_018_student_opportunities_board.sql)  
**Portal Page:** [`/student/opportunities`](../../src/app/(student)/student/opportunities/page.tsx)  
**UI Component:** [`OpportunitiesBoardView`](../../src/components/student/opportunities-board-view.tsx)  
**Bookmark API:** [`POST/DELETE /api/student/opportunity-bookmarks`](../../src/app/api/student/opportunity-bookmarks/route.ts)  
**Tests:** [`tests/student-opportunities.test.ts`](../../tests/student-opportunities.test.ts)

---

## 1. Displayed Fields & Features

- **Published & Campus-Scoped Drives:** Queries `placement_drives` (`status = 'published'`) enforced by `placement_drives_select` RLS for the student's campus.
- **Fields Displayed:** Company name, Role, Location (when provided), Employment type (`internship`, `full_time`, `ppo_conversion`), Eligibility summary & personal eligibility badge, Application deadline (`Asia/Kolkata`), Compensation (`fixed_ctc_inr` when officially provided, else `"Not disclosed"`), Drive category/tier (`open`, `standard`, `premium`), and Active/Expired/Applied status.
- **Interactive Controls:** Search, Employment Type / Drive Tier / Eligibility / Bookmarked / Active-vs-Expired filters, Sorting (Deadline soonest, Latest, Compensation high-to-low), Pagination, Bookmark toggle (`opportunity_bookmarks`), and View Details dialog.
- **CRM Confidentiality:** Only `companies.name` is projected server-side; `internal_crm_notes` and `company_contacts` are never queried or exposed.

---

## 2. Verification Results

- `018_student_opportunities_board.sql` applied twice consecutively to `quad_cse_dev` (`ON_ERROR_STOP=1`, exit code `0`).
- `npm test` — `39` passed, `0` failed (including 2 new `tests/student-opportunities.test.ts` tests).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

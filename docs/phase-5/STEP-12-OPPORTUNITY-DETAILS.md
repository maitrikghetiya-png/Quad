# QUAD CSE — Phase 5, Step 12: Opportunity Details & Authoritative Eligibility

**Database Migration:** [`supabase/migrations/20261227122200_019_opportunity_details_fields.sql`](../../supabase/migrations/20261227122200_019_opportunity_details_fields.sql)  
**Eligibility Engine:** [`src/lib/student/drive-eligibility.ts`](../../src/lib/student/drive-eligibility.ts)  
**Application API:** [`POST /api/student/applications`](../../src/app/api/student/applications/route.ts)  
**Detail Page:** [`/student/opportunities/[id]`](../../src/app/(student)/student/opportunities/%5Bid%5D/page.tsx)  
**Tests:** [`tests/drive-eligibility.test.ts`](../../tests/drive-eligibility.test.ts)

---

## 1. Security & Eligibility Guarantees

- **Server-Revalidated Application Submission:** `POST /api/student/applications` re-evaluates drive status, `application_deadline`, campus eligibility, student `verification_status`, `is_placement_eligible`, `pause_periods`, verified CGPA/backlogs, and applied `trust_accounts.current_score` (for `premium` drives requiring `>= 95`) on the server, ignoring any browser-supplied flags.
- **Hardened RLS (`019`):** `applications_update` restricts students to `status = 'withdrawn'` only.
- **Unavailable State Handling:** When `cgpa_verified` or `trust_accounts` is missing for a criterion, returns `status: "unavailable"` (`409 Conflict` on POST) with a clear explanation.
- **Company Confidentiality:** Displays only `companies.name`, `industry`, `hq_location`, and `website_url` — never `internal_crm_notes` or `company_contacts`.

---

## 2. Verification Results

- `019_opportunity_details_fields.sql` applied twice consecutively to `quad_cse_dev` (`ON_ERROR_STOP=1`, exit code `0`).
- `npm test` — `41` passed, `0` failed (including 2 new `tests/drive-eligibility.test.ts` tests).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

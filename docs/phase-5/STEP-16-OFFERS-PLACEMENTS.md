# QUAD CSE — Phase 5, Step 16: Student Offers & Placements Module

**Database Migration:** [`supabase/migrations/20261227124000_022_offers_and_placements.sql`](../../supabase/migrations/20261227124000_022_offers_and_placements.sql)  
**Policy Engine:** [`src/lib/student/offers-policy.ts`](../../src/lib/student/offers-policy.ts)  
**APIs:** [`POST /api/student/offers`](../../src/app/api/student/offers/route.ts), [`PATCH /api/student/offers/[id]`](../../src/app/api/student/offers/%5Bid%5D/route.ts)  
**Portal Page:** [`/student/offers`](../../src/app/(student)/student/offers/page.tsx)  
**Tests:** [`tests/student-offers.test.ts`](../../tests/student-offers.test.ts)

---

## 1. Policy & Security Controls

- **Offer Types Supported:** `internship`, `ppo`, `final_placement`, and `off_campus`.
- **Verbal Offers Unconfirmed:** `is_verbal_only = true` sets `outcome_verification_status = 'unconfirmed'` and blocks acceptance via `offers_update_self_decision` RLS and `PATCH /api/student/offers/[id]`.
- **Separate Compensation:** `fixed_ctc_inr` and `variable_ctc_inr` are stored and displayed separately.
- **Upgrade Policy (`1.5x` Fixed CTC):** `evaluateOfferUpgradeEligibility()` enforces `PLACEMENT_UPGRADE_CTC_MULTIPLIER` (`1.5`) strictly on fixed CTC.
- **Declaration Deadlines:** `computeDeclarationDeadline()` computes `DECLARATION_DEADLINE_WORKING_DAYS` (`3` working days) for off-campus declarations.
- **Self-Only & Company Confidentiality:** RLS restricts offers to `student_id = current_student_id()`; only `companies.name` is projected.

---

## 2. Verification Results

- `022_offers_and_placements.sql` applied twice consecutively to `quad_cse_dev` (`ON_ERROR_STOP=1`, exit code `0`).
- `npm test` — `46` passed, `0` failed (including 2 new `tests/student-offers.test.ts` tests).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

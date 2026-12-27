# QUAD CSE — Phase 5, Step 09: Student Trust Score Dashboard

**Portal Route:** [`/student/trust-score`](../../src/app/(student)/student/trust-score/page.tsx)  
**UI Component:** [`TrustScoreView`](../../src/components/student/trust-score-view.tsx)

---

## 1. Displayed Sections & Policy Compliance

- **Current Applied Score & Standing:** Read strictly from `trust_accounts.current_score`, `standing`, and `last_calculated_at` — never calculated independently in frontend code.
- **Previous Semester Score & Monthly Statements:** Read from `trust_statements` (closed periods).
- **Applied Score History:** Displays `trust_transactions` with IST date, transaction type, reason, `policy_versions` reference, points delta, and `balance_after`.
- **Earned Points & Applied Deductions:** Summarized exclusively from applied `trust_transactions`.
- **Pending Reviews (Separate from Applied Score):** Open `attendance_disputes` and unacknowledged `notices` are displayed in a separate card clearly marked `(Not Applied)` and never alter the applied score.
- **Grace Passes:** Shows `grace_pass_applied` usage count against `GRACE_PASSES_PER_SEMESTER` (`2`).
- **Confidentiality & Self-Only Access:** RLS restricts `trust_accounts`, `trust_transactions`, `trust_statements`, and `notices` to `student_id = public.current_student_id()`; investigative `case_evidence` is never queried.
- **Synthetic Development Fallback:** When no `trust_accounts` row exists in non-production environments, displays a clearly badged **Synthetic Development Preview** banner.

---

## 2. Verification Results

- `npm test` — `37` passed, `0` failed.
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

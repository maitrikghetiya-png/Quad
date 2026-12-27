# QUAD CSE — Phase 5, Step 04: Student Dashboard

**Server Data Loader:** [`src/lib/student/dashboard.ts`](../../src/lib/student/dashboard.ts)  
**Dashboard UI:** [`StudentDashboardView`](../../src/components/student/dashboard-view.tsx)  
**App Router Page:** [`src/app/(student)/dashboard/page.tsx`](../../src/app/(student)/dashboard/page.tsx)  
**Tests:** [`tests/student-dashboard.test.ts`](../../tests/student-dashboard.test.ts)

---

## 1. Implemented Dashboard Sections

1. **Welcome Section:** Student full name, verified campus badge, programme, batch, and roll number (or explicit unlinked-record notice if `student_registry` is not yet provisioned).
2. **Profile Completion Percentage:** Reads `profile_completion_percentage` and `profile_completion_status` from `student_profiles`.
3. **Current Academic Information:** Displays `academic_standing`, `academic_year`, and `verification_status` from `student_registry`.
4. **Verified Trust Score & Standing:** Reads `current_score`, `standing`, and `last_calculated_at` strictly from `trust_accounts`. **Never** calculates Trust Scores in frontend code and **never** displays pending deductions as applied deductions. Shows an explicit unavailable state when no `trust_accounts` row exists.
5. **Active Eligible Opportunities:** Campus-scoped published `placement_drives` with IST deadlines (`Asia/Kolkata`).
6. **Application Status Summary:** Counts across `submitted`, `shortlisted`, `in_interview`, `offered`, `rejected`, and `withdrawn`.
7. **Upcoming Events:** Campus-scoped `events` (`scheduled` / `in_progress`) with IST start times and Mandatory/Opt-in badges.
8. **Attendance Summary:** Counts across `present`, `late_entry`, `early_exit`, and `absent`.
9. **Latest Notifications:** Latest 5 `notifications` for `recipient_user_id = auth.uid()` with unread indicator and IST timestamps.
10. **Recent Activity:** Chronological feed of latest applications, attendance markings, and verified `trust_transactions`.
11. **Important Announcements:** Upcoming `campus_schedules` for the student's campus combined with active global `policy_versions`.

---

## 2. Security, Skeletons & Empty/Unavailable States

- **Server-Side Authorization & RLS:** `getStudentDashboardData()` calls `requireAuthenticatedUser()` and queries Supabase with the user's SSR cookie session (RLS-enforced).
- **Skeleton Loaders:** `dashboard/page.tsx` wraps `<DashboardContent />` in `<Suspense fallback={<PortalLoadingSkeleton />}>`.
- **Zero Fabricated Data:** Every module returns `{ available: false, unavailableReason }` if its table/row is unprovisioned or errors, and renders an explicit empty or unavailable notice instead of mock numbers.

---

## 3. Verification Results

- `npm test` — `31` passed, `0` failed (including 3 new `tests/student-dashboard.test.ts` tests).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

# QUAD CSE — Phase 5, Step 02: Student Portal Route Map

All Student Portal routes reside in `src/app/(student)/` and are protected by [`src/proxy.ts`](../../src/proxy.ts) and [`src/app/(student)/layout.tsx`](../../src/app/(student)/layout.tsx). Zero existing `(public)` or `(auth)` routes are duplicated.

| # | Module | App Router Path | File Path (`src/app/(student)/...`) | Primary API / Server Data |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Dashboard** | `/dashboard` (and `/student` redirect → `/dashboard`) | `dashboard/page.tsx`, `student/page.tsx` | Server RSC aggregation + `GET /api/profile` |
| 2 | **My Profile** | `/student/profile` | `student/profile/page.tsx` | `GET/PATCH /api/profile`, `POST /api/profile/change-requests` |
| 3 | **Academic Information** | `/student/academics` | `student/academics/page.tsx` | `GET /api/registry` (`scope: "self"`), `academic_terms` |
| 4 | **Documents** | `/student/documents` | `student/documents/page.tsx` | `POST /api/storage/upload`, `POST /api/storage/signed-url`, `student_documents` |
| 5 | **Trust Score** | `/student/trust-score` | `student/trust-score/page.tsx` | `trust_accounts`, `trust_transactions`, `trust_statements`, `recovery_plans` |
| 6 | **Opportunities** | `/student/opportunities` | `student/opportunities/page.tsx` | `placement_drives`, `drive_target_campuses`, `POST /api/student/applications` |
| 7 | **My Applications** | `/student/applications` | `student/applications/page.tsx` | `applications`, `interviews`, `PATCH /api/student/applications/[id]` |
| 8 | **Events** | `/student/events` | `student/events/page.tsx` | `events`, `campus_schedules` |
| 9 | **Attendance** | `/student/attendance` | `student/attendance/page.tsx` | `attendance_records`, `attendance_disputes`, `POST /api/student/attendance-disputes` |
| 10 | **Achievements** | `/student/achievements` | `student/achievements/page.tsx` | `student_profiles.public_showcase_consent`, `student_documents` (`certificate`) |
| 11 | **Offers and Placements** | `/student/offers` | `student/offers/page.tsx` | `offers`, `PATCH /api/student/offers/[id]`, `POST /api/storage/signed-url` |
| 12 | **Concerns and Disputes** | `/student/concerns` | `student/concerns/page.tsx` | `welfare_checkins`, `notices`, `case_responses`, `case_decisions`, `appeals` |
| 13 | **Notifications** | `/student/notifications` | `student/notifications/page.tsx` | `notifications`, `PATCH /api/student/notifications` |
| 14 | **Policy Centre** | `/student/policy` | `student/policy/page.tsx` | `policy_versions`, `policy_acknowledgements`, `POST /api/student/policies/acknowledge` |
| 15 | **Account Settings** | `/student/settings` | `student/settings/page.tsx` | `auth.users` MFA/session summary, `/api/auth/reset-password`, `/api/auth/logout` |

---

## Existing Website Routes (Preserved, Not Duplicated)

- Public: `/`, `/about`, `/campuses`, `/campuses/[campus]`, `/recruiters`, `/opportunities`, `/placements`, `/achievements`, `/policy`, `/contact`, `/privacy`, `/terms`
- Auth: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`
- Staff/Admin: `/admin`

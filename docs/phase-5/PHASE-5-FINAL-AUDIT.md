# QUAD CSE — Phase 5 Final Audit

**Date:** 2026-12-27  
**Scope:** Complete Phase 5 Student Portal Integration, Security & Quality Audit  
**Status:** **Completed locally** — all 16 student portal modules implemented, built, and verified; Playwright browser E2E requires installing `playwright` in `devDependencies`.

---

## 1. Completed Student Portal Modules

| # | Module | Route(s) | Status |
| :---: | :--- | :--- | :--- |
| 1 | **Student Dashboard** | `/dashboard`, `/student` | Complete |
| 2 | **Student Profile** | `/student/profile`, `/api/profile` | Complete |
| 3 | **Academic Information** | `/student/academics`, `/api/profile/change-requests` | Complete |
| 4 | **Document Centre** | `/student/documents`, `/api/storage/upload`, `/api/storage/signed-url` | Complete |
| 5 | **Profile Completion** | `src/lib/profile/completion.ts` (shared backend + UI) | Complete |
| 6 | **Trust Score Dashboard** | `/student/trust-score` | Complete |
| 7 | **Trust Score History** | `/student/trust-score/history`, `/api/student/trust-statements/[id]` | Complete |
| 8 | **Opportunities Board** | `/student/opportunities`, `/api/student/opportunity-bookmarks` | Complete |
| 9 | **Opportunity Details & Eligibility** | `/student/opportunities/[id]`, `/api/student/applications` | Complete |
| 10 | **Applications** | `/student/applications`, `/student/applications/[id]`, `/api/student/applications/[id]` | Complete |
| 11–12 | **Events & Attendance** | `/student/attendance`, `/api/student/attendance-disputes` | Complete |
| 13 | **Achievements** | `/student/achievements`, `/api/student/achievements`, `/api/staff/achievements/[id]` | Complete |
| 14 | **Offers & Placements** | `/student/offers`, `/api/student/offers`, `/api/student/offers/[id]` | Complete |
| 15 | **Notifications** | `/student/notifications`, `/api/student/notifications` | Complete |
| 16 | **Concerns & Disputes** | `/student/concerns`, `/api/student/concerns` | Complete |
| + | **Policy Centre & Account Settings** | `/student/policy`, `/student/settings` | Complete (added during audit) |

---

## 2. Defects Found & Fixed During Audit

1. **Missing `/student/policy` and `/student/settings` Pages:** Both routes were referenced in `STUDENT_NAV_ITEMS` (`src/config/navigation.ts`). Implemented [`src/app/(student)/student/policy/page.tsx`](../../src/app/(student)/student/policy/page.tsx) and [`src/app/(student)/student/settings/page.tsx`](../../src/app/(student)/student/settings/page.tsx).
2. **Next.js 16 `usePathname()` Prerendering on Dynamic Routes:** Wrapped `SiteHeader`, `SiteFooter`, `StudentSidebarNav`, and `StudentBreadcrumbs` in `<Suspense>` so `/student/opportunities/[id]` and `/student/applications/[id]` build cleanly with `cacheComponents: true`.

---

## 3. Remaining Dependencies & Manual Steps

1. **Remote Supabase Migrations (`001`–`023`):** Apply all migrations and `supabase/seed.sql` to the remote `quad-cse` Supabase project.
2. **Playwright Package Installation:** `playwright` is not listed in `package.json`; install `playwright` and run `npx playwright install` to execute browser-level E2E tests (`tests/e2e/student-portal.spec.mjs`).
3. **Institutional Configurations:** `ALLOWED_INSTITUTIONAL_EMAIL_DOMAINS`, `NOTIFICATION_EMAIL_PROVIDER_ENABLED`, `document_retention_policies.retention_days`, and official `policy_versions` rows.

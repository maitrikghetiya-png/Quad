# QUAD CSE — Phase 4, Step 01: Project Audit

**Auditor Role:** Senior Backend Architect  
**Date:** 2026-12-25  
**Scope:** Full read-only inspection of the QUAD CSE repository prior to Phase 4 (Database & Backend) implementation.

---

## 1. Framework, Runtime & Configuration

| Item | Observed State | Source |
| :--- | :--- | :--- |
| **Next.js** | `16.5.3` (App Router, Turbopack) | `package.json` |
| **Next Config** | `cacheComponents: true`, `partialPrefetching: true`, CSS Turbopack loader | `next.config.ts` |
| **React** | `19.3.1` (`react`, `react-dom`) | `package.json` |
| **TypeScript** | `^5`, `strict: true`, `moduleResolution: "bundler"`, `@/* -> ./src/*` | `tsconfig.json` |
| **Tailwind CSS** | `4.3.3` + `@tailwindcss/turbopack` `4.3.3`, `tw-animate-css` `1.5.0` | `package.json`, `src/app/globals.css` |
| **ESLint** | `^10` with `eslint-config-next` `16.5.3` | `package.json`, `eslint.config.mjs` |
| **shadcn/ui** | `base-nova` style, `rsc: true`, `tsx: true`, `lucide` icons | `components.json` |

### Installed Runtime Dependencies (`package.json`)
- `@base-ui/react` (`^1.10.0`), `class-variance-authority` (`^0.7.1`), `clsx` (`^2.1.1`), `tailwind-merge` (`^3.7.3`)
- `lucide-react` (`^1.96.0`), `next-themes` (`^0.4.6`), `sonner` (`^2.0.8`), `recharts` (`^3.11.3`)
- `react-hook-form` (`^7.94.0`), `@hookform/resolvers` (`^7.0.29`), `zod` (`^4.6.7`), `date-fns` (`^4.4.0`)
- `cn` (`^0.5.2`), `shadcn` (`^4.24.1`) *(added by shadcn CLI during init)*

---

## 2. Existing Pages, Layouts, Components, Auth UI & Design System

### App Router Structure (`src/app/`)
- **Root Shell:** `layout.tsx`, `globals.css`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `robots.ts`, `sitemap.ts`, `page.tsx` (`/`).
- **Public Route Group `(public)/`:** `layout.tsx` + 13 routes:
  - `/about`, `/achievements`, `/campuses`, `/campuses/bengaluru`, `/campuses/patna`, `/campuses/mangalore`, `/contact`, `/opportunities`, `/placements`, `/policy`, `/privacy`, `/recruiters`, `/terms`.
- **Auth Route Group `(auth)/`:** `layout.tsx` + 3 UI-only routes:
  - `/login` (`LoginForm`), `/register` (`RegisterForm`), `/forgot-password`.
- **Student & Admin Route Groups:**
  - `src/app/(student)/layout.tsx` and `src/app/(admin)/layout.tsx` exist as minimal layout shells with **no child routes yet** (scheduled for Phases 7–12).

### Components, Features & Config
- **`src/components/ui/`:** 19 reusable shadcn/ui components (`avatar`, `badge`, `button`, `card`, `checkbox`, `dialog`, `dropdown-menu`, `form`, `input`, `label`, `radio-group`, `select`, `sheet`, `skeleton`, `sonner`, `table`, `tabs`, `textarea`, `tooltip`).
- **`src/components/layout/` & `navigation/`:** `SiteHeader`, `SiteFooter`, `PageContainer`, `PageWrapper`, `BrandLogo`, `DesktopNav`, `MobileNav`, `AuthCta`, `FooterNav`.
- **`src/components/public/`:** 13 public section/template/explorer components (`HeroSection`, `CampusDetailTemplate`, `OpportunitiesExplorer`, `AchievementCard`, `AchievementsGallery`, etc.).
- **`src/components/forms/`:** `RecruiterEnquiryForm`, `ContactForm`, `LoginForm`, `RegisterForm` — all client-side validated with Zod + React Hook Form; none submit to a backend.
- **`src/features/`:** 7 typed domain barrel modules (`attendance`, `campuses`, `companies`, `governance`, `placements`, `students`, `trust-score`) containing TypeScript summary interfaces only.
- **`src/config/` & `src/lib/`:** `campuses.ts`, `navigation.ts`, `seo.ts`, `constants.ts`, `utils.ts`, and `validations/` (`common.ts`, `auth.ts`, `contact.ts`, `recruiter-enquiry.ts`).
- **Design System:** Centralized CSS custom properties in `src/app/globals.css` and documented in `design/BRANDING.md` and `design/DESIGN-SYSTEM.md`.

---

## 3. Existing Backend Integrations, Database Code & Environment Variables

- **Database Code (`database/`):** Empty (`0` files). No SQL schemas, migrations, seed scripts, or RLS policies exist.
- **Backend / API Routes (`src/app/api/`):** None exist. No Server Actions exist.
- **Supabase / ORM Packages:** Not installed (`@supabase/supabase-js` and `@supabase/ssr` are not in `package.json`).
- **Environment Variables:** No `.env`, `.env.local`, or `.env.example` files exist in the workspace (`.gitignore` already ignores `.env*`).

---

## 4. Missing Backend Infrastructure

To support Phases 4–14 per `docs/USER-ROLES.md`, `docs/MODULES.md`, `docs/PRIVACY-AND-SECURITY.md`, `docs/ATTENDANCE-POLICY.md`, and `docs/PLACEMENT-POLICY.md`, the following backend infrastructure is missing:

1. **Supabase Client & Server Packages:** `@supabase/supabase-js` and `@supabase/ssr` (plus environment variable validation/example template).
2. **Core Multi-Campus Schema (`database/migrations/`):**
   - `campuses` (`bengaluru`, `patna`, `mangalore` + rollout flags), `programmes`, `batches`, `campus_schedules`.
   - `profiles` / `users` & `role_assignments` (8 roles + explicit cross-campus permission grants + MFA enforcement tracking).
   - `students` & `academic_records` (approved CGPA, backlogs, eligibility clearance).
   - `companies`, `company_contacts`, `drives` (`open` / `standard` / `premium`), `applications`, `interviews`, `offers`, `off_campus_declarations`.
   - `sessions`, `attendance_records`, `grace_passes`, `attendance_claims`.
   - `trust_score_ledger`, `trust_score_recoveries`, `company_records` (`priority` / `exclusion`).
   - `governance_incidents`, `governance_notices`, `governance_evidence`, `governance_responses`, `governance_hearings`, `governance_decisions`, `governance_appeals`, `governance_audit_trail`.
   - `public_enquiries` (recruiter & contact form persistence), `policy_versions`, `policy_acknowledgements`, `notifications`, `audit_logs`.
3. **Row-Level Security (RLS) & Access Control:**
   - Campus-isolated policies (`campus_id` + explicit cross-campus grant checks).
   - Self-only student policies.
   - Strict Conduct Panel vs. Appeals Committee/Director separation.
   - Company data restriction (zero access to Trust Scores, standings, deductions, or governance cases).
4. **Private Storage & Signed URLs:**
   - Private buckets for student documents/CVs, medical/valid-reason evidence (30-day deletion lifecycle), and governance evidence (expiring signed URLs only; no public links).
5. **Server-Side API / Server Action Layer:**
   - Zod-validated route handlers/actions for public enquiries (`ContactForm`, `RecruiterEnquiryForm`), auth/session checks, and backend domain services.
6. **Request Interception (`proxy.ts` / Next.js 16):**
   - Session refresh and route protection for `(student)` and `(admin)` boundaries.

---

## 5. Duplicate Files, Broken Imports, Configuration Issues & Unfinished Features

- **Duplicate / Broken Imports:** None (`npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass cleanly).
- **Unused / Leftover Packages:** `cn` (`^0.5.2`) in `package.json` is unused (all UI components import `cn` from `@/lib/utils`).
- **Configuration Warning:** Next.js warns during build/dev that `/Users/maitrik/package-lock.json` exists outside the workspace root (`turbopack.root` / `outputFileTracingRoot` not yet set in `next.config.ts`).
- **Unfinished / Staged Features (Expected):**
  - `src/app/(student)/` and `src/app/(admin)/` have layouts only; no pages.
  - `src/components/forms/*` (`LoginForm`, `RegisterForm`, `ContactForm`, `RecruiterEnquiryForm`) are UI-only preview forms.
  - `OpportunitiesExplorer` and `AchievementsGallery` use clearly labelled sample/demo data.
  - `docs/TRUST-SCORE-POLICY.md` is still an unpopulated template despite `Quad Placement Policy (1).pdf` (v2.0) being present in the workspace root.

---

## 6. Risks

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **RLS Bypass or Cross-Campus Leakage** | High — exposes student/conduct data across campuses | Enforce RLS on every table from migration 001; test with per-role JWTs |
| **Company Access to Trust Score / Governance** | High — violates Policy Section 21.2 | Never expose `trust_score_ledger` or `governance_*` to company-facing queries/views |
| **Medical Evidence Over-Retention** | Medium — violates Policy Section 21.3–21.4 (30-day rule) | Store medical files in a dedicated private bucket with metadata expiry tracking |
| **Unpopulated `TRUST-SCORE-POLICY.md`** | Medium — could cause schema mismatch in Phase 9 | Populate `TRUST-SCORE-POLICY.md` from `Quad Placement Policy (1).pdf` before Trust Score SQL/engine |
| **Next.js 16 `cacheComponents: true` + Auth** | Medium — dynamic authenticated routes must not be accidentally cached | Keep public routes static/cached and mark auth/portal data reads `connection()` / uncached |

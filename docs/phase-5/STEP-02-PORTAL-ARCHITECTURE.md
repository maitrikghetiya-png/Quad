# QUAD CSE — Phase 5, Step 02: Student Portal Architecture

**App Router Group:** `src/app/(student)/`  
**Protected Prefixes:** `/dashboard`, `/student/*` (enforced by `src/proxy.ts` + `src/app/(student)/layout.tsx`)  
**Design System:** Quad AI tokens (`src/app/globals.css`), Tailwind v4, and existing `src/components/ui/*` primitives (`card`, `button`, `badge`, `table`, `tabs`, `sheet`, `dialog`, `skeleton`, `sonner`, etc.)  
**Timezone Display:** All database timestamps stored in UTC; all deadlines and schedules formatted in `Asia/Kolkata` (IST).

---

## 1. Architectural Principles

1. **Zero Public Route Duplication:** Existing `(public)` routes (`/`, `/opportunities`, `/placements`, `/achievements`, `/policy`, etc.) and `(auth)` routes remain untouched. All authenticated student modules live inside `(student)` under `/dashboard` and `/student/*`.
2. **Server-Side Authorization & Self-Only Isolation:**
   - Every `(student)` Server Component and API route calls `requireAuthenticatedUser()` / `getUserAccessContext()` on the server and queries Supabase with the user's SSR cookie session (RLS-enforced).
   - No peer student records, company internal CRM notes, or confidential Conduct Panel deliberations are ever queried or serialized to the client.
3. **Campus-Aware Data:**
   - Every student view scopes queries to the student's verified `campus_id` (`Bengaluru`, `Patna`, `Mangalore`) from `student_registry` and displays the active campus badge in the portal header.
4. **Responsive Multi-Viewport Layout:**
   - **Desktop (`lg+`):** Persistent left sidebar (`240px`) + top context bar (Campus badge, Notification bell, Profile avatar + Sign Out) + fluid main content (`max-w-6xl`).
   - **Tablet (`md`):** Collapsible sidebar drawer (`Sheet`) + top bar + 2-column summary grids.
   - **Mobile (`<md`):** Top bar with `Sheet` menu trigger + stacked single-column cards + horizontally scrollable tables.
5. **Standardized UI States (Every Module):**
   - **Loading (`loading.tsx` / `Skeleton`):** Structural skeleton matching card/table layout.
   - **Empty:** Clear domain-specific empty state with primary action CTA (e.g., "No applications yet — Browse Opportunities").
   - **Error (`error.tsx`):** Non-technical retry banner with correlation/support guidance (never leaking stack traces or DB details).
   - **Access-Denied (`403` / Unverified):** Explicit notice when email is unverified, student registry record is `pending`/`rejected`/`inactive`, or a route is restricted.

---

## 2. The 15 Student Portal Modules

| # | Module | Core Data Sources | Key Capabilities |
| :---: | :--- | :--- | :--- |
| 1 | **Dashboard** | `student_registry`, `student_profiles`, `trust_accounts`, `interviews`, `events`, `notifications` | Profile completion progress, Trust Score & standing summary, upcoming interviews/events (IST), unread alerts |
| 2 | **My Profile** | `student_profiles`, `profile_change_requests` | Edit permitted personal contact fields, bio, LinkedIn/GitHub/portfolio, skills, showcase consent; request institutional changes |
| 3 | **Academic Information** | `student_registry`, `campuses`, `programmes`, `batches`, `academic_terms` | Read-only verified roll number, campus, programme, batch, academic year, CGPA, active backlogs, verification status |
| 4 | **Documents** | `student_documents`, `storage` (`student-cvs`, `student-certificates`, `student-academic-docs`) | Upload CVs, certificates, and academic docs (magic-byte validated); preview/download via 60s expiring signed URLs |
| 5 | **Trust Score** | `trust_accounts`, `trust_transactions`, `trust_statements`, `recovery_plans` | Read-only current score & standing, append-only ledger history, periodic statements, active recovery plans |
| 6 | **Opportunities** | `placement_drives`, `drive_target_campuses`, `applications` | Browse published drives targeting student's campus; view tier (`open`/`standard`/`premium`), fixed CTC, IST deadline, and apply |
| 7 | **My Applications** | `applications`, `interviews` | Track application statuses (`submitted` → `shortlisted` → `in_interview` → `offered`), withdraw, view interview slots |
| 8 | **Events** | `events`, `campus_schedules` | Campus-specific mandatory and opt-in placement/readiness sessions with IST start/end times and check-in windows |
| 9 | **Attendance** | `attendance_records`, `attendance_disputes` | View `present`/`late_entry`/`early_exit`/`absent` logs, grace pass usage, and submit attendance correction disputes |
| 10 | **Achievements** | `student_profiles` (`public_showcase_consent`), verified `student_documents` (`certificate`) | Manage verified certificates and public showcase consent (`docs/PRIVACY-AND-SECURITY.md` Section 11) |
| 11 | **Offers and Placements** | `offers`, `placement-documents` bucket | View campus drive offers, PPOs, off-campus declarations; accept/decline pending offers before IST deadline; download offer letters |
| 12 | **Concerns and Disputes** | `welfare_checkins`, `notices`, `case_responses`, `case_decisions`, `appeals` | Submit confidential welfare concerns; view own conduct notices, submit responses, view final decisions, and file appeals |
| 13 | **Notifications** | `notifications` | In-app notification inbox with unread filtering and mark-as-read |
| 14 | **Policy Centre** | `policy_versions`, `policy_acknowledgements` | Read active global policies and record timestamped policy acknowledgements |
| 15 | **Account Settings** | `auth.users`, `users` | Password update (`/reset-password`), session/MFA status overview, and sign-out |

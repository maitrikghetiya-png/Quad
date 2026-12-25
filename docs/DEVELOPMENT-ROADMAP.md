# QUAD CSE — Development Roadmap

**Product:** QUAD CSE (`quadcse.com`)  
**Institution:** Quad AI  
**Campuses:** Bengaluru, Patna, Mangalore  
**Stack:** Next.js, TypeScript, Tailwind CSS, shadcn/ui, Supabase, PostgreSQL, Vercel  

---

## Rollout Strategy

QUAD CSE is architected for all three campuses (**Bengaluru**, **Patna**, **Mangalore**) from day one. Testing and pilot launch occur in **Bengaluru** first; **Patna** and **Mangalore** are enabled after successful validation.

---

## Phases

### Phase 1: Project Preparation
- **Scope:** Workspace setup, core directory structure, product overview, user roles & RBAC specification, complete module specification, policy extraction (Trust Score, Attendance, Placement), privacy & security architecture, branding guidelines, development roadmap, and Phase 1 audit.
- **Exit Criteria:** All Phase 1 documentation complete, audited against `Quad Placement Policy (1).pdf` (v2.0), and approved before starting Phase 2.

### Phase 2: Technical Initialization
- **Scope:** Initialize Next.js (App Router) with TypeScript, Tailwind CSS, and shadcn/ui in `src/`; configure linting, formatting, environment templates, and base design tokens from `design/BRANDING.md`.
- **Exit Criteria:** Clean build, lint, and typecheck passing with placeholder brand tokens and responsive layout shell.

### Phase 3: Public Website
- **Scope:** Implement all 11 unauthenticated public pages: Home, About, Campuses, Recruiters, Opportunities, Placements, Achievements, Policy, Contact, Login, and Register.
- **Exit Criteria:** All public routes responsive, WCAG 2.1 AA compliant, and strictly isolated from authenticated/private data.

### Phase 4: Database and Backend
- **Scope:** Design and implement PostgreSQL schema in `database/` via Supabase with campus-level partitioning (`campus_id`), Row-Level Security (RLS), private storage buckets, and core API/server-action boundaries.
- **Exit Criteria:** Migrations, RLS policies, and storage bucket policies verified for all 3 campuses and all 8 roles.

### Phase 5: Authentication and User Management
- **Scope:** Implement authentication, session management, campus-scoped RBAC, explicit cross-campus permission grants, and mandatory MFA for privileged staff roles.
- **Exit Criteria:** Least-privilege enforcement verified; students restricted to self-only records; staff restricted to authorized campuses.

### Phase 6: Excel/CSV Imports
- **Scope:** Build validated bulk import pipelines for campuses, programmes, batches, student rosters, and approved academic records with dry-run previews and audit logging.
- **Exit Criteria:** Schema/campus boundary validation tested with sample datasets without cross-campus leakage.

### Phase 7: Student Portal
- **Scope:** Implement Student Portal modules: Dashboard, Profile, Documents, CV, Opportunities, Applications, Events, Achievements, Offers, Placements, Concerns, Disputes, and Policy Centre.
- **Exit Criteria:** Students can manage profiles/CVs, apply to eligible drives, respond to offers within 48 hours, and acknowledge policy versions.

### Phase 8: Placement Management
- **Scope:** Implement Company CRM, Drives (Open, Standard, Premium), Eligibility engine, ATS, Applications, Shortlisting, Interviews, Offers, and Placement Reports (including 1.5× upgrade rule, PPO/off-campus declarations, and company data restrictions).
- **Exit Criteria:** End-to-end drive lifecycle verified; companies never see Trust Scores, standing, deductions, or confidential records.

### Phase 9: Trust Score
- **Scope:** Implement the Trust Score ledger (0–120 scale, starting score 100, annual rollover formula), standing categories (`Quad Trusted`, `Good standing`, `Caution`, `Restricted`, `Suspended`), pauses, earning rules, deduction items (Parts A–E), recovery tasks, and monthly statements.
- **Exit Criteria:** Automated calculations, caps, and standing transitions verified against `Quad Placement Policy (1).pdf` v2.0.

### Phase 10: Attendance
- **Scope:** Implement mandatory session check-in (15 min before to 20 min after start) and closing checks, Present/Late Entry/Early Exit/Absence states, grace passes (2/semester, 2-working-day company-linked rule), valid-reason claims, private medical evidence handling (30-day deletion), and weekly updates with 5-working-day disputes.
- **Exit Criteria:** Full attendance, grace pass, and Student Success claim/welfare workflows verified.

### Phase 11: Governance and Appeals
- **Scope:** Implement Incidents, Notices, tamper-evident Evidence storage, Student Responses, Hearings, Decisions, independent Appeals (Appeals Committee vs. Director separation), Recovery plans, and immutable Governance Audit Trail.
- **Exit Criteria:** Due-process timers (2/3/5/10/20/60 working days), conflict-of-interest separation, and expiring signed URLs verified.

### Phase 12: Multi-Campus Administration
- **Scope:** Implement Administration modules: Campuses, Programmes, Batches, Calendars, Staff, Roles, Policy Versions, Audit Logs, and Configuration, plus Faculty modules (Academic Calendars, Batches, Approved Records, Authorized Reports).
- **Exit Criteria:** Campus Schedule parameters configurable per campus without altering core policy rules; monthly access review tooling ready.

### Phase 13: Notifications
- **Scope:** Implement unified in-app and email notifications for announcements (2-working-day standard), interview slots, offer deadlines, attendance updates, conduct notices, and concern responses (1-working-day safety / 3-working-day standard).
- **Exit Criteria:** Delivery, read-state tracking, and deep-linking verified across all modules.

### Phase 14: Analytics
- **Scope:** Implement role-scoped Analytics & Reporting for Placement Management, Student Success, Faculty Authorized Reports, Executive/Director dashboards, and monthly cross-campus consistency comparisons.
- **Exit Criteria:** Aggregated metrics accurate and free of unauthorized PII or confidential case leaks.

### Phase 15: Testing and Bengaluru Pilot
- **Scope:** End-to-end QA, security/RLS penetration testing, accessibility audit, and live pilot launch for the **Bengaluru** campus.
- **Exit Criteria:** Bengaluru pilot validated with zero critical security or policy-compliance defects.

### Phase 16: Production Deployment
- **Scope:** Finalize production environment on Vercel and Supabase, automated encrypted backups/PITR, monitoring, and official domain (`quadcse.com`) cutover.
- **Exit Criteria:** Production SLA, backup/recovery drills, and security controls verified.

### Phase 17: Patna and Mangalore Expansion
- **Scope:** Enable **Patna** and **Mangalore** campuses via Administration → Campuses, import campus batches/schedules, and onboard campus staff.
- **Exit Criteria:** All three campuses live on one unified platform with strict campus isolation and cross-campus consistency reporting.

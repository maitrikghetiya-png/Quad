# QUAD CSE — Phase 4, Step 05: PostgreSQL Database Architecture

**Database Engine:** PostgreSQL (Supabase)  
**Topology:** Single central multi-campus database serving **Bengaluru**, **Patna**, and **Mangalore** (and future campuses without separate databases)  
**Timezone Convention:** All database timestamps use `TIMESTAMPTZ` stored in **UTC**; all user-facing deadlines and schedules are formatted in **`Asia/Kolkata`** (IST).  
**Status:** Architecture specification for review — **no SQL migrations created yet**.

---

## 1. Architectural Principles

1. **Single Central Multi-Campus Database:**
   - All campuses share one PostgreSQL schema in `public` (linked to `auth.users` in Supabase `auth`).
   - Every campus-owned table includes `campus_id UUID NOT NULL REFERENCES campuses(id)` for strict isolation, indexing, and Row-Level Security (RLS).
   - Adding a fourth campus requires inserting one row into `campuses` — zero schema duplication or separate databases.
2. **UUID Primary Keys & Auditability:**
   - All domain tables use `UUID PRIMARY KEY DEFAULT gen_random_uuid()`.
   - Mutable tables include `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` (maintained by a shared `set_updated_at()` trigger), and relevant actor columns (`created_by`, `updated_by`, `actor_id`, `granted_by`, `decided_by`, etc.).
3. **Global Policies vs. Campus Schedules:**
   - `policy_versions` and `policy_acknowledgements` are **global** across all campuses.
   - `academic_terms` and `campus_schedules` are **campus-scoped** so Bengaluru, Patna, and Mangalore can run independent calendars, exam windows, and drive schedules.
4. **Append-Only Trust Ledger:**
   - `trust_transactions` is strictly **append-only** (database triggers reject `UPDATE` and `DELETE`).
   - `trust_accounts` holds the current projected balance/standing for fast reads, while `trust_statements` captures periodic snapshots.
   - **No Invented Policy Numbers:** Score thresholds, deduction amounts, reward values, and retention durations are **not** hardcoded into SQL `CHECK` constraints; they are driven by approved institutional policy configuration.
5. **Sensitive Data Isolation:**
   - Student-facing profile data (`student_profiles`) is strictly separated from institutional registry data (`student_registry`), conduct governance (`incidents`, `conduct_cases`, `notices`, `case_responses`, `case_evidence`, `case_decisions`, `appeals`), and welfare records (`welfare_checkins`).
   - Companies never receive access to `trust_accounts`, `trust_transactions`, `conduct_cases`, or `welfare_checkins`.

---

## 2. Core PostgreSQL Enums

| Enum Name | Values | Notes |
| :--- | :--- | :--- |
| `campus_code` | `'bengaluru'`, `'patna'`, `'mangalore'` | Aligns with `src/types/database.ts` |
| `campus_rollout_status` | `'pilot'`, `'planned'`, `'active'` | Supports staged campus onboarding |
| `user_role` | `'student'`, `'placement_coordinator'`, `'head_of_partnerships'`, `'student_success'`, `'faculty_admin'`, `'conduct_panel'`, `'appeals_committee'`, `'director'`, `'super_admin'` | Aligns with `docs/USER-ROLES.md` |
| `drive_tier` | `'open'`, `'standard'`, `'premium'` | Aligns with `docs/PLACEMENT-POLICY.md` |
| `opportunity_category` | `'mandatory'`, `'opt_in'`, `'selection_based'` | Aligns with `src/types/index.ts` |
| `attendance_status` | `'present'`, `'late_entry'`, `'early_exit'`, `'absent'` | Aligns with `docs/ATTENDANCE-POLICY.md` |
| `trust_standing` | `'quad_trusted'`, `'good_standing'`, `'caution'`, `'restricted'`, `'suspended'` | Aligns with `docs/TRUST-SCORE-POLICY.md` |

---

## 3. Table Specifications by Domain

### Domain A: Campuses, Programmes, Batches & Academic Terms

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `campuses` | Master registry of Quad AI campuses (`Bengaluru`, `Patna`, `Mangalore`, future campuses). | `id` (UUID PK), `code` (`campus_code` UNIQUE NOT NULL), `name` (TEXT NOT NULL), `rollout_status` (`campus_rollout_status` NOT NULL), `timezone` (TEXT NOT NULL DEFAULT `'Asia/Kolkata'`), `is_active` (BOOLEAN NOT NULL DEFAULT true), `created_at`, `updated_at`, `created_by`, `updated_by`. | Unique index on `code`. |
| `programmes` | Academic programmes offered at each campus. | `id` (UUID PK), `campus_id` (FK → `campuses` NOT NULL), `code` (TEXT NOT NULL), `name` (TEXT NOT NULL), `degree_level` (TEXT NOT NULL), `duration_years` (SMALLINT CHECK `> 0`), `is_active` (BOOLEAN NOT NULL DEFAULT true), `created_at`, `updated_at`, `created_by`, `updated_by`. UNIQUE `(campus_id, code)`. | `(campus_id, is_active)`. |
| `batches` | Student cohorts within a campus and programme. | `id` (UUID PK), `campus_id` (FK → `campuses` NOT NULL), `programme_id` (FK → `programmes` NOT NULL), `code` (TEXT NOT NULL), `name` (TEXT NOT NULL), `intake_year` (SMALLINT NOT NULL), `graduation_year` (SMALLINT NOT NULL, CHECK `graduation_year >= intake_year`), `is_active` (BOOLEAN NOT NULL DEFAULT true), `created_at`, `updated_at`, `created_by`, `updated_by`. UNIQUE `(campus_id, programme_id, code)`. | `(campus_id, programme_id)`, `(campus_id, graduation_year)`. |
| `academic_terms` | Campus-specific semesters/terms. | `id` (UUID PK), `campus_id` (FK → `campuses` NOT NULL), `batch_id` (FK → `batches` NULL), `name` (TEXT NOT NULL), `term_number` (SMALLINT CHECK `> 0`), `start_date` (DATE NOT NULL), `end_date` (DATE NOT NULL, CHECK `end_date > start_date`), `is_current` (BOOLEAN NOT NULL DEFAULT false), `created_at`, `updated_at`, `created_by`, `updated_by`. | `(campus_id, is_current)`, `(campus_id, start_date, end_date)`. |
| `campus_schedules` | Campus-specific calendar events, deadlines, and operational windows (separate from global policies). | `id` (UUID PK), `campus_id` (FK → `campuses` NOT NULL), `academic_term_id` (FK → `academic_terms` NULL), `schedule_type` (TEXT NOT NULL), `title` (TEXT NOT NULL), `starts_at` (TIMESTAMPTZ NOT NULL), `ends_at` (TIMESTAMPTZ NOT NULL, CHECK `ends_at > starts_at`), `display_timezone` (TEXT NOT NULL DEFAULT `'Asia/Kolkata'`), `notes` (TEXT NULL), `created_at`, `updated_at`, `created_by`, `updated_by`. | `(campus_id, starts_at)`, `(academic_term_id)`. |

---

### Domain B: Users, Roles, Permissions & Assignments

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `users` | Application user account metadata linked 1:1 to `auth.users(id)`. | `id` (UUID PK REFERENCES `auth.users(id)` ON DELETE CASCADE), `primary_campus_id` (FK → `campuses` NULL), `email` (TEXT UNIQUE NOT NULL), `full_name` (TEXT NOT NULL), `phone` (TEXT NULL), `account_status` (TEXT NOT NULL CHECK `IN ('active','invited','suspended','deactivated')`), `mfa_enrolled` (BOOLEAN NOT NULL DEFAULT false), `last_login_at` (TIMESTAMPTZ NULL), `created_at`, `updated_at`, `updated_by`. | `(primary_campus_id, account_status)`, `email`. |
| `roles` | Canonical RBAC role definitions. | `id` (UUID PK), `code` (`user_role` UNIQUE NOT NULL), `name` (TEXT NOT NULL), `description` (TEXT NOT NULL), `requires_mfa` (BOOLEAN NOT NULL DEFAULT true), `is_policy_authority` (BOOLEAN NOT NULL DEFAULT false), `created_at`, `updated_at`. | Unique index on `code`. |
| `permissions` | Fine-grained capability keys (`module` + `action`). | `id` (UUID PK), `code` (TEXT UNIQUE NOT NULL), `module` (TEXT NOT NULL), `action` (TEXT NOT NULL), `description` (TEXT NOT NULL), `created_at`, `updated_at`. UNIQUE `(module, action)`. | `(module, action)`. |
| `role_permissions` | Join table mapping `roles` to `permissions`. | `id` (UUID PK), `role_id` (FK → `roles` ON DELETE CASCADE), `permission_id` (FK → `permissions` ON DELETE CASCADE), `created_at`, `created_by`. UNIQUE `(role_id, permission_id)`. | `(role_id)`, `(permission_id)`. |
| `user_role_assignments` | Campus-scoped role assignments and explicit, time-bound cross-campus grants. | `id` (UUID PK), `user_id` (FK → `users` NOT NULL), `role_id` (FK → `roles` NOT NULL), `campus_id` (FK → `campuses` NULL), `is_cross_campus_grant` (BOOLEAN NOT NULL DEFAULT false), `grant_reason` (TEXT NULL), `granted_by` (FK → `users` NOT NULL), `granted_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `expires_at` (TIMESTAMPTZ NULL), `revoked_at` (TIMESTAMPTZ NULL), `revoked_by` (FK → `users` NULL), `created_at`, `updated_at`. CHECK `(is_cross_campus_grant = false OR grant_reason IS NOT NULL)`. | `(user_id, revoked_at)`, `(campus_id, role_id)`, `(expires_at)`. |

---

### Domain C: Student Registry & Student Profiles

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `student_registry` | Authoritative institutional student record (roll number, campus, batch, academic eligibility). | `id` (UUID PK), `campus_id` (FK → `campuses` NOT NULL), `programme_id` (FK → `programmes` NOT NULL), `batch_id` (FK → `batches` NOT NULL), `user_id` (FK → `users` UNIQUE NULL), `roll_number` (TEXT NOT NULL), `official_email` (TEXT NOT NULL), `full_name` (TEXT NOT NULL), `enrollment_status` (TEXT NOT NULL CHECK `IN ('enrolled','on_leave','graduated','withdrawn')`), `academic_standing` (TEXT NOT NULL DEFAULT `'good'`), `cgpa_verified` (NUMERIC(4,2) NULL CHECK `>= 0 AND <= 10`), `active_backlogs_count` (INTEGER NOT NULL DEFAULT 0 CHECK `>= 0`), `is_final_year` (BOOLEAN NOT NULL DEFAULT false), `is_placement_eligible` (BOOLEAN NOT NULL DEFAULT true), `created_at`, `updated_at`, `created_by`, `updated_by`. UNIQUE `(campus_id, roll_number)`, UNIQUE `(campus_id, official_email)`. | `(campus_id, batch_id)`, `(user_id)`, `(campus_id, is_placement_eligible)`. |
| `student_profiles` | Student-facing career profile & consent preferences (isolated from conduct/welfare data). | `id` (UUID PK), `student_id` (FK → `student_registry` UNIQUE NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `preferred_name` (TEXT NULL), `bio` (TEXT NULL), `linkedin_url` (TEXT NULL), `github_url` (TEXT NULL), `portfolio_url` (TEXT NULL), `skills_summary` (JSONB NOT NULL DEFAULT `'[]'`), `public_showcase_consent` (BOOLEAN NOT NULL DEFAULT false), `guardian_disclosure_consent` (BOOLEAN NOT NULL DEFAULT false), `is_minor` (BOOLEAN NOT NULL DEFAULT false), `active_cv_storage_key` (TEXT NULL), `created_at`, `updated_at`, `updated_by`. | `(campus_id, student_id)`. |
| `student_documents` | Metadata for private student documents (CVs, academic transcripts, IDs) stored in private buckets. | `id` (UUID PK), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `document_type` (TEXT NOT NULL), `storage_bucket` (TEXT NOT NULL), `storage_object_key` (TEXT UNIQUE NOT NULL), `mime_type` (TEXT NOT NULL), `file_size_bytes` (BIGINT NOT NULL CHECK `> 0`), `verification_status` (TEXT NOT NULL CHECK `IN ('pending','verified','rejected')`), `verified_by` (FK → `users` NULL), `verified_at` (TIMESTAMPTZ NULL), `created_at`, `updated_at`, `created_by`. | `(student_id, document_type)`, `(campus_id, verification_status)`. |

---

### Domain D: Companies, Contacts & Placement Drives

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `companies` | Central Company CRM (shared across campuses; internal notes hidden from students/companies). | `id` (UUID PK), `name` (TEXT NOT NULL), `legal_name` (TEXT NULL), `website_url` (TEXT NULL), `industry` (TEXT NULL), `hq_location` (TEXT NULL), `partnership_status` (TEXT NOT NULL CHECK `IN ('prospect','active','paused','archived')`), `account_owner_id` (FK → `users` NULL), `internal_crm_notes` (TEXT NULL), `created_at`, `updated_at`, `created_by`, `updated_by`. | `(partnership_status)`, `(name)`. |
| `company_contacts` | Recruiter & HR contacts associated with a company. | `id` (UUID PK), `company_id` (FK → `companies` ON DELETE CASCADE NOT NULL), `full_name` (TEXT NOT NULL), `email` (TEXT NOT NULL), `phone` (TEXT NULL), `designation` (TEXT NULL), `is_primary` (BOOLEAN NOT NULL DEFAULT false), `is_active` (BOOLEAN NOT NULL DEFAULT true), `created_at`, `updated_at`, `created_by`, `updated_by`. UNIQUE `(company_id, email)`. | `(company_id, is_active)`. |
| `placement_drives` | Job/internship placement drives (`open`, `standard`, `premium`). | `id` (UUID PK), `company_id` (FK → `companies` NOT NULL), `campus_id` (FK → `campuses` NULL — NULL when multi-campus via `drive_target_campuses`), `academic_term_id` (FK → `academic_terms` NULL), `title` (TEXT NOT NULL), `drive_tier` (`drive_tier` NOT NULL), `opportunity_category` (`opportunity_category` NOT NULL), `role_title` (TEXT NOT NULL), `fixed_ctc_inr` (NUMERIC(14,2) NULL CHECK `>= 0`), `eligibility_criteria` (JSONB NOT NULL DEFAULT `'{}'`), `application_deadline` (TIMESTAMPTZ NOT NULL), `status` (TEXT NOT NULL CHECK `IN ('draft','published','closed','completed','cancelled')`), `created_at`, `updated_at`, `created_by`, `updated_by`. | `(status, application_deadline)`, `(company_id)`, `(campus_id, status)`. |
| `drive_target_campuses` | Enables a single drive to target one or multiple campuses without duplicating the drive. | `id` (UUID PK), `drive_id` (FK → `placement_drives` ON DELETE CASCADE NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `local_coordinator_id` (FK → `users` NULL), `created_at`. UNIQUE `(drive_id, campus_id)`. | `(campus_id, drive_id)`. |

---

### Domain E: Applications, Interviews & Offers

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `applications` | Student applications to placement drives. | `id` (UUID PK), `drive_id` (FK → `placement_drives` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `status` (TEXT NOT NULL CHECK `IN ('submitted','shortlisted','in_interview','offered','rejected','withdrawn')`), `cv_storage_key_snapshot` (TEXT NULL), `submitted_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `withdrawn_at` (TIMESTAMPTZ NULL), `withdrawal_reason` (TEXT NULL), `updated_by` (FK → `users` NULL), `created_at`, `updated_at`. UNIQUE `(drive_id, student_id)`. | `(campus_id, drive_id, status)`, `(student_id, submitted_at DESC)`. |
| `interviews` | Interview rounds linked to student applications. | `id` (UUID PK), `application_id` (FK → `applications` ON DELETE CASCADE NOT NULL), `drive_id` (FK → `placement_drives` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `round_number` (INTEGER NOT NULL CHECK `>= 1`), `round_name` (TEXT NOT NULL), `mode` (TEXT NOT NULL CHECK `IN ('in_person','virtual','hybrid')`), `scheduled_at` (TIMESTAMPTZ NOT NULL), `ends_at` (TIMESTAMPTZ NULL), `location_or_meeting_ref` (TEXT NULL), `status` (TEXT NOT NULL CHECK `IN ('scheduled','completed','no_show','rescheduled','cancelled')`), `created_at`, `updated_at`, `created_by`, `updated_by`. CHECK `ends_at IS NULL OR ends_at > scheduled_at`. | `(campus_id, scheduled_at)`, `(application_id, round_number)`, `(student_id, scheduled_at)`. |
| `offers` | Campus drive offers, PPOs, and off-campus offer declarations. | `id` (UUID PK), `application_id` (FK → `applications` UNIQUE NULL), `student_id` (FK → `student_registry` NOT NULL), `company_id` (FK → `companies` NULL), `campus_id` (FK → `campuses` NOT NULL), `offer_source` (TEXT NOT NULL CHECK `IN ('campus_drive','ppo','off_campus')`), `drive_tier` (`drive_tier` NULL), `fixed_ctc_inr` (NUMERIC(14,2) NULL CHECK `>= 0`), `offer_status` (TEXT NOT NULL CHECK `IN ('pending','accepted','declined','revoked','expired')`), `issued_at` (TIMESTAMPTZ NOT NULL), `decision_deadline` (TIMESTAMPTZ NULL), `responded_at` (TIMESTAMPTZ NULL), `is_upgrade_offer` (BOOLEAN NOT NULL DEFAULT false), `offer_letter_storage_key` (TEXT NULL), `created_at`, `updated_at`, `created_by`, `updated_by`. | `(campus_id, offer_status)`, `(student_id, issued_at DESC)`. |

---

### Domain F: Events, Attendance & Disputes

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `events` | Mandatory and opt-in placement/readiness sessions and drive events per campus. | `id` (UUID PK), `campus_id` (FK → `campuses` NOT NULL), `academic_term_id` (FK → `academic_terms` NULL), `drive_id` (FK → `placement_drives` NULL), `event_type` (TEXT NOT NULL), `title` (TEXT NOT NULL), `starts_at` (TIMESTAMPTZ NOT NULL), `ends_at` (TIMESTAMPTZ NOT NULL, CHECK `ends_at > starts_at`), `opening_check_window_minutes` (INTEGER NULL CHECK `>= 0`), `closing_check_window_minutes` (INTEGER NULL CHECK `>= 0`), `is_mandatory` (BOOLEAN NOT NULL DEFAULT true), `status` (TEXT NOT NULL CHECK `IN ('scheduled','in_progress','completed','cancelled')`), `created_at`, `updated_at`, `created_by`, `updated_by`. | `(campus_id, starts_at)`, `(drive_id)`. |
| `attendance_records` | Student attendance per event (`present`, `late_entry`, `early_exit`, `absent`). | `id` (UUID PK), `event_id` (FK → `events` ON DELETE CASCADE NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `status` (`attendance_status` NOT NULL), `opening_checked_at` (TIMESTAMPTZ NULL), `closing_checked_at` (TIMESTAMPTZ NULL), `grace_pass_applied` (BOOLEAN NOT NULL DEFAULT false), `marked_by` (FK → `users` NULL), `notes` (TEXT NULL), `created_at`, `updated_at`. UNIQUE `(event_id, student_id)`. | `(campus_id, event_id, status)`, `(student_id, created_at DESC)`. |
| `attendance_disputes` | Student attendance correction claims & valid-reason proofs (tracks verification note separately from timed medical deletion). | `id` (UUID PK), `attendance_record_id` (FK → `attendance_records` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `reason_category` (TEXT NOT NULL), `student_explanation` (TEXT NOT NULL), `evidence_storage_key` (TEXT NULL), `evidence_is_medical` (BOOLEAN NOT NULL DEFAULT false), `evidence_delete_after` (TIMESTAMPTZ NULL), `evidence_deleted_at` (TIMESTAMPTZ NULL), `verification_note` (TEXT NULL), `verified_at` (TIMESTAMPTZ NULL), `status` (TEXT NOT NULL CHECK `IN ('submitted','under_review','approved','rejected')`), `reviewed_by` (FK → `users` NULL), `reviewed_at` (TIMESTAMPTZ NULL), `resolution_notes` (TEXT NULL), `created_at`, `updated_at`. | `(campus_id, status)`, `(student_id, created_at DESC)`, partial index on `(evidence_delete_after)` `WHERE evidence_deleted_at IS NULL`. |

---

### Domain G: Trust Accounts, Append-Only Ledger & Statements

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `trust_accounts` | Current Trust Score account & standing projection per student (one per student). | `id` (UUID PK), `student_id` (FK → `student_registry` UNIQUE NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `current_score` (NUMERIC(6,2) NOT NULL), `standing` (`trust_standing` NOT NULL), `last_ledger_entry_id` (UUID NULL), `last_calculated_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `created_at`, `updated_at`. | `(campus_id, standing)`, `(student_id)`. |
| `trust_transactions` | **Append-only** immutable Trust Score ledger. Triggers block `UPDATE` and `DELETE`. | `id` (UUID PK), `trust_account_id` (FK → `trust_accounts` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `sequence_number` (BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL), `transaction_type` (TEXT NOT NULL CHECK `IN ('initial_grant','reward','deduction','recovery','appellate_adjustment','rollover','correction')`), `points_delta` (NUMERIC(6,2) NOT NULL), `balance_after` (NUMERIC(6,2) NOT NULL), `reference_entity_type` (TEXT NULL), `reference_entity_id` (UUID NULL), `policy_version_id` (FK → `policy_versions` NULL), `reason` (TEXT NOT NULL), `actor_id` (FK → `users` NOT NULL), `actor_role` (`user_role` NOT NULL), `created_at` (TIMESTAMPTZ NOT NULL DEFAULT now()). | `(trust_account_id, sequence_number DESC)`, `(student_id, created_at DESC)`, `(campus_id, created_at DESC)`. |
| `trust_statements` | Periodic (e.g. monthly/semester) Trust Score statements for student transparency. | `id` (UUID PK), `trust_account_id` (FK → `trust_accounts` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `statement_period_start` (DATE NOT NULL), `statement_period_end` (DATE NOT NULL, CHECK `statement_period_end >= statement_period_start`), `opening_balance` (NUMERIC(6,2) NOT NULL), `closing_balance` (NUMERIC(6,2) NOT NULL), `standing_at_close` (`trust_standing` NOT NULL), `generated_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `created_at`. UNIQUE `(trust_account_id, statement_period_start, statement_period_end)`. | `(student_id, statement_period_end DESC)`. |

---

### Domain H: Global Policy Versions & Acknowledgements

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `policy_versions` | Global, versioned policy documents (not campus-specific). | `id` (UUID PK), `policy_code` (TEXT NOT NULL), `version_label` (TEXT NOT NULL), `title` (TEXT NOT NULL), `summary` (TEXT NULL), `document_storage_key` (TEXT NULL), `effective_from` (TIMESTAMPTZ NOT NULL), `effective_until` (TIMESTAMPTZ NULL), `is_active` (BOOLEAN NOT NULL DEFAULT false), `published_by` (FK → `users` NOT NULL), `published_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `created_at`, `updated_at`. UNIQUE `(policy_code, version_label)`. | `(policy_code, is_active)`, `(effective_from DESC)`. |
| `policy_acknowledgements` | Timestamped student/staff acknowledgements of global policies. | `id` (UUID PK), `policy_version_id` (FK → `policy_versions` NOT NULL), `user_id` (FK → `users` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `acknowledged_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `guardian_disclosure_consented` (BOOLEAN NULL), `ip_hash` (TEXT NULL), `user_agent_summary` (TEXT NULL), `created_at`. UNIQUE `(policy_version_id, user_id)`. | `(user_id, acknowledged_at DESC)`, `(campus_id, policy_version_id)`. |

---

### Domain I: Sensitive Conduct, Governance & Welfare (Isolated)

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `incidents` | Initial reported conduct or policy incidents before or during formal case creation. | `id` (UUID PK), `campus_id` (FK → `campuses` NOT NULL), `subject_student_id` (FK → `student_registry` NOT NULL), `reported_by` (FK → `users` NOT NULL), `incident_source` (TEXT NOT NULL), `category` (TEXT NOT NULL), `severity_classification` (TEXT NOT NULL), `summary` (TEXT NOT NULL), `occurred_at` (TIMESTAMPTZ NOT NULL), `status` (TEXT NOT NULL CHECK `IN ('reported','triaged','escalated_to_case','dismissed')`), `created_at`, `updated_at`. | `(campus_id, status)`, `(subject_student_id, occurred_at DESC)`. |
| `conduct_cases` | Formal Conduct Panel case files (named `conduct_cases` to avoid SQL keyword `CASE`). | `id` (UUID PK), `campus_id` (FK → `campuses` NOT NULL), `incident_id` (FK → `incidents` NULL), `student_id` (FK → `student_registry` NOT NULL), `case_number` (TEXT UNIQUE NOT NULL), `status` (TEXT NOT NULL CHECK `IN ('open','notice_issued','awaiting_response','hearing_scheduled','decided','appealed','closed')`), `assigned_panel_lead_id` (FK → `users` NULL), `opened_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `closed_at` (TIMESTAMPTZ NULL), `created_at`, `updated_at`, `created_by`, `updated_by`. | `(campus_id, status)`, `(student_id, opened_at DESC)`. |
| `notices` | Formal notices issued to a student within a conduct case. | `id` (UUID PK), `case_id` (FK → `conduct_cases` ON DELETE CASCADE NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `notice_type` (TEXT NOT NULL), `title` (TEXT NOT NULL), `body` (TEXT NOT NULL), `issued_by` (FK → `users` NOT NULL), `issued_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `response_deadline` (TIMESTAMPTZ NULL), `acknowledged_at` (TIMESTAMPTZ NULL), `created_at`, `updated_at`. | `(case_id, issued_at DESC)`, `(student_id, issued_at DESC)`. |
| `case_responses` | Student written responses to formal notices. | `id` (UUID PK), `notice_id` (FK → `notices` ON DELETE CASCADE NOT NULL), `case_id` (FK → `conduct_cases` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `response_text` (TEXT NOT NULL), `submitted_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `created_at`, `updated_at`. | `(notice_id)`, `(case_id)`. |
| `case_evidence` | Private evidence references tied to a conduct case (never public URLs). | `id` (UUID PK), `case_id` (FK → `conduct_cases` ON DELETE CASCADE NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `submitted_by` (FK → `users` NOT NULL), `evidence_type` (TEXT NOT NULL), `storage_bucket` (TEXT NOT NULL), `storage_object_key` (TEXT UNIQUE NOT NULL), `is_medical_or_sensitive` (BOOLEAN NOT NULL DEFAULT false), `verification_note` (TEXT NULL), `verified_at` (TIMESTAMPTZ NULL), `deletion_scheduled_at` (TIMESTAMPTZ NULL), `deleted_at` (TIMESTAMPTZ NULL), `created_at`, `updated_at`. | `(case_id)`, partial index `(deletion_scheduled_at)` `WHERE deleted_at IS NULL`. |
| `case_decisions` | Formal Conduct Panel determinations and optional Trust ledger linkage. | `id` (UUID PK), `case_id` (FK → `conduct_cases` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `verdict` (TEXT NOT NULL), `rationale` (TEXT NOT NULL), `trust_impact_ledger_id` (FK → `trust_transactions` NULL), `decided_by` (FK → `users` NOT NULL), `decided_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `is_final` (BOOLEAN NOT NULL DEFAULT false), `created_at`, `updated_at`. | `(case_id, decided_at DESC)`, `(student_id)`. |
| `appeals` | Independent appellate review by Appeals Committee / Director. | `id` (UUID PK), `decision_id` (FK → `case_decisions` NOT NULL), `case_id` (FK → `conduct_cases` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `student_id` (FK → `student_registry` NOT NULL), `grounds` (TEXT NOT NULL), `supporting_storage_key` (TEXT NULL), `submitted_at` (TIMESTAMPTZ NOT NULL DEFAULT now()), `assigned_committee_member_id` (FK → `users` NULL), `appellate_outcome` (TEXT NULL CHECK `IN ('upheld','modified','overturned','remanded')`), `appellate_rationale` (TEXT NULL), `adjudicated_by` (FK → `users` NULL), `adjudicated_at` (TIMESTAMPTZ NULL), `status` (TEXT NOT NULL CHECK `IN ('submitted','under_review','adjudicated','withdrawn')`), `created_at`, `updated_at`. | `(campus_id, status)`, `(decision_id)`, `(student_id)`. |
| `welfare_checkins` | Isolated Student Success welfare check-ins & concerns (blocked from Placement Coordinators and Companies). | `id` (UUID PK), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `handled_by` (FK → `users` NULL), `category` (TEXT NOT NULL), `summary` (TEXT NOT NULL), `is_confidential` (BOOLEAN NOT NULL DEFAULT true), `status` (TEXT NOT NULL CHECK `IN ('open','in_progress','resolved')`), `created_at`, `updated_at`. | `(campus_id, status)`, `(student_id, created_at DESC)`. |

---

### Domain J: Recovery Plans & Pause Periods

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `recovery_plans` | Structured Trust Score / readiness recovery plans assigned to a student. | `id` (UUID PK), `student_id` (FK → `student_registry` NOT NULL), `trust_account_id` (FK → `trust_accounts` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `case_decision_id` (FK → `case_decisions` NULL), `title` (TEXT NOT NULL), `objectives` (JSONB NOT NULL DEFAULT `'[]'`), `status` (TEXT NOT NULL CHECK `IN ('active','completed','failed','cancelled')`), `starts_at` (TIMESTAMPTZ NOT NULL), `ends_at` (TIMESTAMPTZ NULL), `assigned_mentor_id` (FK → `users` NULL), `completed_at` (TIMESTAMPTZ NULL), `created_at`, `updated_at`, `created_by`, `updated_by`. CHECK `ends_at IS NULL OR ends_at > starts_at`. | `(campus_id, status)`, `(student_id, status)`. |
| `pause_periods` | Academic breaks, medical leaves, placement pauses, or conduct suspension windows. | `id` (UUID PK), `student_id` (FK → `student_registry` NOT NULL), `campus_id` (FK → `campuses` NOT NULL), `pause_type` (TEXT NOT NULL CHECK `IN ('academic_break','medical_leave','placement_pause','conduct_suspension')`), `reason` (TEXT NOT NULL), `starts_at` (TIMESTAMPTZ NOT NULL), `ends_at` (TIMESTAMPTZ NULL), `approved_by` (FK → `users` NOT NULL), `status` (TEXT NOT NULL CHECK `IN ('active','ended','cancelled')`), `created_at`, `updated_at`. CHECK `ends_at IS NULL OR ends_at > starts_at`. | `(campus_id, status, starts_at)`, `(student_id, status)`. |

---

### Domain K: Bulk Import Jobs, Rows & Validation Errors

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `import_jobs` | Tracks bulk CSV/XLSX ingestion jobs (students, academic records, attendance, CRM). | `id` (UUID PK), `campus_id` (FK → `campuses` NULL), `import_type` (TEXT NOT NULL CHECK `IN ('student_registry','academic_records','attendance','company_crm')`), `source_file_storage_key` (TEXT NOT NULL), `status` (TEXT NOT NULL CHECK `IN ('queued','validating','ready','importing','completed','completed_with_errors','failed')`), `total_rows` (INTEGER NOT NULL DEFAULT 0 CHECK `>= 0`), `processed_rows` (INTEGER NOT NULL DEFAULT 0 CHECK `>= 0`), `error_rows` (INTEGER NOT NULL DEFAULT 0 CHECK `>= 0`), `initiated_by` (FK → `users` NOT NULL), `started_at` (TIMESTAMPTZ NULL), `completed_at` (TIMESTAMPTZ NULL), `created_at`, `updated_at`. | `(campus_id, status, created_at DESC)`, `(initiated_by)`. |
| `import_rows` | Row-level staging records for an import job. | `id` (UUID PK), `import_job_id` (FK → `import_jobs` ON DELETE CASCADE NOT NULL), `row_number` (INTEGER NOT NULL CHECK `>= 1`), `raw_payload` (JSONB NOT NULL), `status` (TEXT NOT NULL CHECK `IN ('pending','valid','invalid','imported','skipped')`), `target_entity_id` (UUID NULL), `created_at`, `updated_at`. UNIQUE `(import_job_id, row_number)`. | `(import_job_id, status)`. |
| `import_validation_errors` | Field-level validation errors tied to staged import rows. | `id` (UUID PK), `import_job_id` (FK → `import_jobs` ON DELETE CASCADE NOT NULL), `import_row_id` (FK → `import_rows` ON DELETE CASCADE NOT NULL), `field_name` (TEXT NOT NULL), `error_code` (TEXT NOT NULL), `error_message` (TEXT NOT NULL), `created_at`. | `(import_job_id)`, `(import_row_id)`. |

---

### Domain L: Notifications & Immutable Audit Logs

| Table | Purpose | Key Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `notifications` | User-targeted in-app and email notifications. | `id` (UUID PK), `recipient_user_id` (FK → `users` NOT NULL), `campus_id` (FK → `campuses` NULL), `channel` (TEXT NOT NULL CHECK `IN ('in_app','email')`), `category` (TEXT NOT NULL), `title` (TEXT NOT NULL), `body` (TEXT NOT NULL), `action_url` (TEXT NULL), `read_at` (TIMESTAMPTZ NULL), `sent_at` (TIMESTAMPTZ NULL), `created_at` (TIMESTAMPTZ NOT NULL DEFAULT now()). | `(recipient_user_id, read_at, created_at DESC)`. |
| `audit_logs` | **Append-only** security and governance audit trail. Triggers block `UPDATE` and `DELETE`. | `id` (UUID PK), `campus_id` (FK → `campuses` NULL), `actor_user_id` (FK → `users` NULL), `actor_role` (`user_role` NULL), `action` (TEXT NOT NULL), `resource_type` (TEXT NOT NULL), `resource_id` (UUID NULL), `metadata` (JSONB NOT NULL DEFAULT `'{}'`), `ip_hash` (TEXT NULL), `created_at` (TIMESTAMPTZ NOT NULL DEFAULT now()). | `(campus_id, created_at DESC)`, `(actor_user_id, created_at DESC)`, `(resource_type, resource_id)`. |

---

## 4. Security & Row-Level Security (RLS) Considerations

1. **RLS Enabled Everywhere:** Every table in `public` must have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.
2. **Campus-Scoped Helper Functions:**
   - `current_user_campus_ids()` returns campuses from `user_role_assignments` where `revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())`.
   - `has_role_in_campus(role_code, target_campus_id)` enforces both role and campus boundary.
3. **Separation of Duties in RLS & Triggers:**
   - `conduct_cases`, `notices`, `case_responses`, `case_evidence`, and `case_decisions` are accessible only to the subject student (own notices/responses/final decisions only) and authorized `conduct_panel` / `appeals_committee` / `director` personnel in that campus.
   - `appeals` adjudication (`adjudicated_by`) must be rejected by trigger/service if `adjudicated_by = case_decisions.decided_by` (independent appellate review).
   - `Super Admin` has technical administration (`users`, `user_role_assignments`, `campuses`, `audit_logs`) without automatic write access to `case_decisions`, `appeals`, or `trust_transactions`.
4. **Private Storage Only:** `student_documents`, `attendance_disputes` evidence, `case_evidence`, and `offers` letters store private bucket object keys only; downloads require server-side RBAC + campus verification before generating short-lived signed URLs.
5. **Timezone Handling:** PostgreSQL stores `TIMESTAMPTZ` in UTC; application queries and UI format all deadlines (application deadlines, notice response deadlines, interview slots, campus schedules) in `Asia/Kolkata`.

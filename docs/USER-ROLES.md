# QUAD CSE — User Roles & Access Control Specification

This document defines the role-based access control (RBAC) model for **QUAD CSE** across Quad AI's three campuses (**Bengaluru**, **Patna**, **Mangalore**). All roles follow the **principle of least privilege**.

---

## Core Security Rules

1. **Self-Only Student Access:** Students can access their own records only; peer or cohort-wide student data is never exposed.
2. **Campus-Scoped Staff Access:** Staff members access only the records of campuses they are explicitly authorized for.
3. **Explicit Cross-Campus Permission:** Cross-campus access is denied by default and requires explicit permission grants.
4. **Restricted Conduct Records:** Conduct cases, evidence, and deliberations are strictly restricted to authorized personnel (Conduct Panel and Appeals Committee / Director).
5. **Independent Appeals Handling:** Appeals must be handled independently from the original conduct or placement decision makers.
6. **Separation of Technical & Policy Authority:** Technical `Super Admin` access does not automatically grant policy decision authority (such as overriding conduct verdicts, appeals outcomes, or Trust Score rulings).

---

## Role Definitions

### 1. Student

- **Responsibilities:**
  - Maintain an accurate personal profile and CV.
  - Discover and apply for eligible internship and job opportunities.
  - Track applications, interview schedules, and attendance.
  - Submit support requests and, when applicable, formal appeals.
- **Allowed Modules:**
  - Student Profile & CV
  - Opportunities (Internships & Jobs)
  - Applications & Interviews
  - Trust Score (read-only personal summary)
  - Attendance (personal record)
  - Student Support
  - Conduct & Appeals (own notices and appeal submission only)
- **Allowed Actions:**
  - View and update own profile and CV.
  - View eligible opportunities and submit/withdraw own applications.
  - View own interview schedules, attendance logs, and Trust Score.
  - Create and view own support tickets.
  - View own conduct notices and submit formal appeals.
- **Restricted Information:**
  - Other students' profiles, CVs, applications, Trust Scores, attendance, or conduct cases.
  - Internal Company CRM notes, recruiter contacts, and private placement deliberations.
  - Internal Conduct Panel deliberations and confidential investigative notes.
  - Campus-wide or cross-campus analytics.
- **Campus Access:**
  - Own enrolled campus only (Bengaluru, Patna, or Mangalore).
- **Data Visibility:**
  - Own records only.

---

### 2. Placement Coordinator

- **Responsibilities:**
  - Manage day-to-day campus placement drives, opportunity listings, and interview coordination.
  - Verify student readiness, shortlists, and drive attendance.
  - Coordinate with recruiters and track application progress for assigned campus(es).
- **Allowed Modules:**
  - Student Management (assigned campus)
  - Student Profiles & CVs (assigned campus)
  - Opportunities & Placement Management
  - Company CRM (drive coordination scope)
  - Applications & Interviews
  - Attendance
  - Analytics & Reporting (campus placement scope)
- **Allowed Actions:**
  - Create, publish, and manage opportunity listings and placement drives for authorized campus(es).
  - View student profiles/CVs and verify eligibility for drives.
  - Manage application statuses, shortlists, and interview schedules.
  - Record and update drive/session attendance.
  - Generate campus-level placement reports.
- **Restricted Information:**
  - Unauthorized campus student and placement records.
  - Confidential Conduct Panel investigative files and Appeals Committee deliberations.
  - Private Student Support counseling/medical/personal notes outside placement eligibility.
  - System-level infrastructure, security configuration, and audit logs.
- **Campus Access:**
  - Assigned campus(es) only; cross-campus access requires explicit permission.
- **Data Visibility:**
  - Students, opportunities, drives, applications, interviews, and attendance within authorized campus(es).

---

### 3. Head of Partnerships

- **Responsibilities:**
  - Build and manage strategic corporate and recruiter relationships across campuses.
  - Oversee Company CRM, partner onboarding, and multi-campus opportunity pipelines.
  - Review high-level placement and hiring demand analytics.
- **Allowed Modules:**
  - Company CRM
  - Opportunities & Placement Management
  - Analytics & Reporting (partnership & placement pipeline scope)
- **Allowed Actions:**
  - Create, update, and manage company/recruiter accounts, contacts, and partnership pipelines.
  - Publish or approve multi-campus or partner-sourced opportunities.
  - View aggregated placement demand, hiring funnel, and partner conversion analytics.
- **Restricted Information:**
  - Individual student disciplinary/conduct cases and appeals.
  - Individual student support tickets and private personal notes.
  - Granular academic/faculty evaluations not required for partnership coordination.
  - System administration and security settings.
- **Campus Access:**
  - Authorized campuses (may hold explicit cross-campus permission for multi-campus employer partnerships).
- **Data Visibility:**
  - Full Company CRM and opportunity pipeline for authorized campuses; aggregated placement metrics (individual student PII/CV access only where explicitly permitted for employer matching).

---

### 4. Student Success

- **Responsibilities:**
  - Support student wellbeing, career readiness, and issue resolution.
  - Monitor student engagement, attendance patterns, and Trust Score health to provide proactive support.
  - Manage student support tickets and coordinate non-disciplinary interventions.
- **Allowed Modules:**
  - Student Management (assigned campus)
  - Student Profiles & CVs (read-only)
  - Student Support
  - Attendance (view/support context)
  - Trust Score (read-only view for support)
  - Analytics & Reporting (student support & readiness scope)
- **Allowed Actions:**
  - View and respond to student support tickets; log support interventions.
  - View student profiles, attendance, and Trust Score summaries for assigned campus(es).
  - Flag readiness or support concerns to authorized stakeholders without altering conduct verdicts.
- **Restricted Information:**
  - Conduct Panel investigative deliberations and Appeals Committee rulings (beyond need-to-know support status).
  - Confidential Company CRM commercial/partnership terms.
  - Placement drive shortlisting/offer override controls.
  - System-level Super Admin configuration.
- **Campus Access:**
  - Assigned campus(es) only; cross-campus access requires explicit permission.
- **Data Visibility:**
  - Student profiles, support tickets, attendance, and Trust Score summaries within authorized campus(es).

---

### 5. Faculty / Academic Admin

- **Responsibilities:**
  - Maintain academic standing, program/cohort metadata, and academic eligibility inputs.
  - Track academic attendance and review academic/readiness analytics for assigned campus(es).
- **Allowed Modules:**
  - Student Management (academic scope, assigned campus)
  - Student Profiles & CVs (read-only academic/readiness view)
  - Attendance
  - Analytics & Reporting (academic & cohort readiness scope)
- **Allowed Actions:**
  - View and update academic standing, cohort assignments, and academic eligibility flags for authorized campus(es).
  - Record and review attendance records.
  - View cohort-level academic and placement readiness reports.
- **Restricted Information:**
  - Confidential Conduct Panel cases and Appeals Committee deliberations.
  - Private Student Support tickets and personal counseling notes.
  - Company CRM commercial/recruiter relationship details.
  - Placement offer/shortlist manipulation and system admin controls.
- **Campus Access:**
  - Assigned campus(es) only; cross-campus access requires explicit permission.
- **Data Visibility:**
  - Academic records, attendance, and readiness data for students in authorized campus(es).

---

### 6. Conduct Panel

- **Responsibilities:**
  - Investigate reported placement or platform conduct violations.
  - Review evidence, conduct hearings, and issue initial conduct determinations and Trust Score/eligibility impacts per policy.
- **Allowed Modules:**
  - Conduct & Appeals (Conduct case management scope)
  - Trust Score (conduct-related adjustment/impact logging per policy)
  - Attendance & Applications (read-only evidence lookup for active cases only)
  - Student Profiles (read-only identification for active cases only)
- **Allowed Actions:**
  - Create, investigate, update, and adjudicate conduct cases within authorized scope.
  - Request or review relevant attendance/application logs tied to an active case.
  - Record conduct outcomes and policy-defined Trust Score/eligibility actions.
- **Restricted Information:**
  - Appeals Committee deliberations and independent appellate overrides (cannot adjudicate appeals of their own decisions).
  - Unrelated student records not tied to an active conduct case.
  - Company CRM commercial/partnership records.
  - System-level infrastructure and Super Admin controls.
- **Campus Access:**
  - Authorized campus(es); cross-campus panel jurisdiction requires explicit permission.
- **Data Visibility:**
  - Conduct cases and case-relevant student/attendance/application evidence within authorized campus(es).

---

### 7. Appeals Committee / Director

- **Responsibilities:**
  - Provide independent review and final adjudication of student appeals against conduct or policy decisions.
  - Oversee institutional governance, policy compliance, and executive analytics across authorized campuses.
- **Allowed Modules:**
  - Conduct & Appeals (independent appellate review & final decisions)
  - Trust Score (appellate override/restoration per formal ruling)
  - Analytics & Reporting (executive & compliance scope)
  - Student Profiles, Attendance, Applications (read-only for appeal review)
- **Allowed Actions:**
  - Review appealed cases, original conduct records, and student submissions independently.
  - Uphold, modify, or overturn appealed conduct/Trust Score decisions with documented rationale.
  - View executive and compliance analytics across authorized campuses.
- **Restricted Information:**
  - Direct day-to-day manipulation of Company CRM or placement shortlists outside formal policy/appeal review.
  - Technical infrastructure secrets, database credentials, and low-level system administration (unless separately authorized).
- **Campus Access:**
  - Authorized campus(es) or multi-campus executive scope with explicit permission.
- **Data Visibility:**
  - Full appellate case records, relevant student/conduct context, and executive analytics for authorized campuses.

---

### 8. Super Admin

- **Responsibilities:**
  - Manage platform configuration, campus provisioning (Bengaluru, Patna, Mangalore), role assignments, and technical operations.
  - Maintain system health, integrations, and security auditability.
- **Allowed Modules:**
  - Multi-Campus Administration & System Configuration
  - User & Role Management (permission provisioning)
  - Audit Logs & System Health
  - Technical access to platform modules strictly for maintenance/support
- **Allowed Actions:**
  - Configure campuses, feature flags, and system-wide settings.
  - Provision, update, and revoke staff/student accounts and explicit cross-campus permissions.
  - Inspect system and security audit logs.
- **Restricted Information & Authority Limits:**
  - **No Automatic Policy Authority:** Technical `Super Admin` access does **not** grant authority to make, alter, or override Conduct Panel verdicts, Appeals Committee rulings, Trust Score policy decisions, or placement eligibility/offer outcomes.
  - Access to sensitive conduct, appeal, or private support payloads must remain audit-logged and restricted to explicit administrative necessity.
- **Campus Access:**
  - Platform-wide technical administration across Bengaluru, Patna, and Mangalore (explicitly scoped to technical/configuration duties).
- **Data Visibility:**
  - System configuration, role mappings, and audit logs; business/case data visibility only as required for audited technical operations, without policy decision rights.

---

## Campus & Permission Matrix Summary

| Role | Default Campus Scope | Cross-Campus Access | Conduct Cases | Appeals Adjudication | Policy Decision Authority |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Student** | Own campus | Never | Own notices only | Submit own appeal | None |
| **Placement Coordinator** | Assigned campus | Explicit permission | No | No | Operational drive execution |
| **Head of Partnerships** | Assigned campus(es) | Explicit permission | No | No | Partnership & CRM scope |
| **Student Success** | Assigned campus | Explicit permission | No (status only if needed) | No | Support & intervention scope |
| **Faculty / Academic Admin** | Assigned campus | Explicit permission | No | No | Academic standing scope |
| **Conduct Panel** | Assigned campus | Explicit permission | Full (assigned cases) | No (independent) | Initial conduct rulings |
| **Appeals Committee / Director** | Assigned / Executive | Explicit permission | Read-only (for appeals) | Full (independent) | Final appellate & executive rulings |
| **Super Admin** | Platform-wide (Technical) | Technical config only | Audited technical only | None | **None (technical only)** |

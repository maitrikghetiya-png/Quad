# QUAD CSE — Privacy & Security Architecture

**Source Policy Alignment:** *Quad AI Student Opportunities, Internships & Placement Policy, v2.0* (`Quad Placement Policy (1).pdf`, Sections 7, 14, 16, 17, 21)  
**Applicable Law:** Digital Personal Data Protection Act, 2023 (DPDPA 2023) (Section 21.6, Page 31)  
**Campuses:** Bengaluru, Patna, Mangalore

---

## 1. Role-Based Access Control (RBAC)

- **Least Privilege:** Every authenticated user is assigned a defined role from [USER-ROLES.md](./USER-ROLES.md) with access restricted strictly to the modules, actions, and records required for their duties.
- **Separation of Duties:**
  - Conduct Panel decisions and Appeals Committee / Director reviews are strictly separated (Section 17.1–17.2, Page 26).
  - Technical `Super Admin` access does not grant policy decision authority over conduct, appeals, Trust Scores, or placement outcomes.
  - Academic Administration sees **standing only** for pre-final-year reviews (Section 21.2, Page 30).
- **Access Reviews:** Staff permissions and access lists are reviewed **every month** (Section 21.7, Page 31).

---

## 2. Campus-Level Isolation

- **Default Campus Boundary:** Student and staff data is partitioned by campus (`Bengaluru`, `Patna`, `Mangalore`).
- **Staff Scoping:** Staff members access only records belonging to their authorized campus(es).
- **Explicit Cross-Campus Grants:** Cross-campus visibility is denied by default and requires an explicit, audit-logged permission grant.
- **Database Enforcement:** Row-Level Security (RLS) in PostgreSQL/Supabase must enforce both `role` and `campus_id` checks on every query and mutation.

---

## 3. Private Evidence Storage

- **Non-Public Buckets:** All student documents, valid-reason proofs, medical certificates, and governance case evidence must be stored in **private object storage buckets** with public listing and anonymous access disabled.
- **No "Anyone with the Link" Sharing:** Consistent with Section 21.7 (Page 31), no record or evidence file may ever be shared via public or "anyone with the link" URLs.
- **Case-Scoped Access:** Conduct Panel and Appeals Committee members can access evidence files **only** for active or appealed cases they are assigned to decide (Section 21.2, Page 30).

---

## 4. Sensitive Data Protection

- **Medical & Health Evidence:**
  - Students must not be required to submit diagnoses (Section 7.6, Page 10).
  - Medical documents are viewed solely to verify authenticity; Quad keeps only a verification note and date, and **deletes copies within 30 days of the final decision** (Section 21.3, Page 30).
- **Welfare & Concerns:**
  - Student welfare check-ins, concerns, and speaking-up reports are isolated from placement coordinators and companies.
  - The identity of a student raising a concern is shared only with personnel who need it to act, and with a partner only with the student's explicit consent or where required by law (Section 16.6, Page 25).
- **Parent / Guardian Disclosures:** Suspension or Serious findings are disclosed to parents/guardians only if consented in policy acknowledgement, the student is under 18, or there is a safety risk or legal requirement — with at least **2 working days' prior notice** to the student except in a safety emergency (Section 21.5, Page 30).
- **Transport & Storage Encryption:** Enforce TLS in transit and encryption at rest for database records and private file storage.

---

## 5. Audit Logs

- **Immutable Logging:** Every sensitive operation must generate an append-only audit log entry containing actor ID, role, campus, action, target resource, timestamp, and justification where applicable.
- **Covered Events:**
  - Authentication events, MFA challenges, and role/campus permission changes.
  - Viewing, downloading, or deleting private evidence and medical documents.
  - Trust Score updates, deductions, recoveries, and appellate overrides.
  - Governance actions (incidents, notices, hearings, decisions, appeals) via the Governance Audit Trail.
  - Data exports and bulk imports.

---

## 6. MFA for Privileged Staff

- **Mandatory MFA:** Multi-Factor Authentication (MFA) is required for all privileged staff roles, including:
  - `Super Admin`
  - `Appeals Committee / Director`
  - `Conduct Panel`
  - `Head of Partnerships`
  - `Placement Coordinator`
  - `Student Success`
  - `Faculty / Academic Admin` (when accessing approved records or reports)
- **Session Controls:** Short-lived privileged sessions with re-authentication required for sensitive actions (e.g., role/permission changes, evidence deletion, policy publishing).

---

## 7. Data Retention and Deletion

Verified against *Quad Placement Policy (1).pdf*, Section 21.3–21.4 (Page 30):

| Record Category | Official Policy Retention Rule | Status / Source |
| :--- | :--- | :--- |
| **Medical and other sensitive evidence** | Deleted within **30 days** after the final decision (only verification note and date retained). | Verified — Section 21.3 & 21.4 (Page 30) |
| **Trust Score sheet, notices, and decisions** | Retained until **12 months** after the student graduates or leaves, then **deleted or anonymised**. | Verified — Section 21.4 (Page 30) |
| **Offer and placement records** | Retained as long as needed for institutional placement reporting, then **anonymised**. | `INSTITUTIONAL CONFIRMATION REQUIRED` — exact reporting period marked `[period to confirm]` in Section 21.4 (Page 30) |
| **Harassment and discrimination complaints** | As set by the committee that handles them (Internal Committee / grievance committee). | `INSTITUTIONAL CONFIRMATION REQUIRED` — committee-specific retention duration not stated in Section 21.4 (Page 30) |
| **Student profiles, CVs, & non-sensitive documents** | Not explicitly specified in v2.0 policy PDF. | `INSTITUTIONAL CONFIRMATION REQUIRED` |
| **System audit logs & database backups** | Not explicitly specified in v2.0 policy PDF. | `INSTITUTIONAL CONFIRMATION REQUIRED` |

---

## 8. Secure File Uploads

- **Strict Validation:** Enforce server-side MIME-type verification, file extension allowlists (e.g., PDF, PNG, JPEG for documents/CVs), and maximum file size limits.
- **Malware & Content Safety:** Scan or quarantine uploaded files before making them available to staff reviewers; strip unsafe active content where applicable.
- **Randomized Storage Keys:** Store files under non-guessable UUID/object keys partitioned by campus and record type; never expose raw filenames in public paths.

---

## 9. Expiring Signed URLs

- **Short-Lived Access:** Whenever an authorized user views or downloads a private file (CV, verification document, case evidence), the backend must verify RBAC + campus permissions first and then issue a **short-lived, expiring signed URL**.
- **No Permanent Links:** Signed URLs must expire automatically after a short window and must not be cached publicly or shared externally.

---

## 10. Backup and Recovery

- **Automated Backups:** Automated daily encrypted backups of the PostgreSQL database and private storage metadata.
- **Point-in-Time Recovery (PITR):** Enable PITR to recover from accidental data corruption or operational incidents without violating retention/deletion rules.
- **Deletion Propagation:** Documented procedures to ensure 30-day medical evidence deletions and post-graduation deletions/anonymisations are respected across active stores and backup lifecycles (`INSTITUTIONAL CONFIRMATION REQUIRED` for exact backup retention window).

---

## 11. Student Privacy

- **Self-Only Access:** Students can access only their own profile, CV, documents, Trust Score, attendance, applications, offers, concerns, and conduct notices.
- **Transparency & Rights:** Students can view their full Trust Score record at any time on request, receive a monthly statement, request corrections to errors, and ask how their data is used (Section 4, Page 6; Section 21.2, Page 30; Section 21.6, Page 31).
- **Public Showcase Consent:** Student names/achievements are published on the public website or Quad AI LinkedIn **only with student consent** (Section 13.4, Page 22).

---

## 12. Company Data Restrictions

- **Zero Visibility into Trust Score & Conduct:** Companies must **never** see a student's Trust Score, standing (`Quad Trusted`, `Good standing`, `Caution`, `Restricted`, `Suspended`), deductions, or confidential case records (Section 21.2, Page 30).
- **Permitted Shared Data:** Companies receive only the application materials the student explicitly submits for that drive and eligibility facts the company asks Quad to confirm (such as CGPA) (Section 8.1, Page 10; Section 21.2, Page 30).
- **Internal Company-Linked Records:** Priority records and exclusion records are strictly internal and **never shared with the company**, except for the 12+ month exclusion-record review which occurs **only with the student's consent** and concerns an incident the company already knows about (Section 14.4, Page 24).

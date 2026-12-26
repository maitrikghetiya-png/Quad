# QUAD CSE — Phase 4: Entity-Relationship Diagram

This diagram visualizes the central multi-campus PostgreSQL schema for **QUAD CSE** (`Bengaluru`, `Patna`, `Mangalore`).  
See [STEP-05-DATABASE-ARCHITECTURE.md](./STEP-05-DATABASE-ARCHITECTURE.md) for full column, constraint, index, and RLS specifications.

---

## 1. Core Academic, Identity & Policy ER Diagram

```mermaid
erDiagram
    campuses ||--o{ programmes : "offers"
    campuses ||--o{ batches : "hosts"
    programmes ||--o{ batches : "groups"
    campuses ||--o{ academic_terms : "defines"
    batches ||--o{ academic_terms : "scopes"
    campuses ||--o{ campus_schedules : "schedules"
    academic_terms ||--o{ campus_schedules : "contains"

    users ||--o{ user_role_assignments : "holds"
    roles ||--o{ user_role_assignments : "assigned_via"
    campuses ||--o{ user_role_assignments : "scopes"
    roles ||--o{ role_permissions : "grants"
    permissions ||--o{ role_permissions : "included_in"

    campuses ||--o{ student_registry : "enrolls"
    programmes ||--o{ student_registry : "enrolls_in"
    batches ||--o{ student_registry : "belongs_to"
    users ||--o| student_registry : "links_to"
    student_registry ||--|| student_profiles : "has_profile"
    student_registry ||--o{ student_documents : "owns"

    policy_versions ||--o{ policy_acknowledgements : "acknowledged_by"
    users ||--o{ policy_acknowledgements : "submits"
    campuses ||--o{ policy_acknowledgements : "records"
```

---

## 2. Placements, Attendance & Append-Only Trust Ledger ER Diagram

```mermaid
erDiagram
    companies ||--o{ company_contacts : "employs"
    companies ||--o{ placement_drives : "runs"
    campuses ||--o{ placement_drives : "hosts_single_campus"
    placement_drives ||--o{ drive_target_campuses : "targets"
    campuses ||--o{ drive_target_campuses : "participates_in"

    placement_drives ||--o{ applications : "receives"
    student_registry ||--o{ applications : "submits"
    applications ||--o{ interviews : "schedules"
    applications ||--o| offers : "results_in"
    student_registry ||--o{ offers : "receives"
    companies ||--o{ offers : "issues"

    campuses ||--o{ events : "hosts"
    placement_drives ||--o{ events : "organizes"
    events ||--o{ attendance_records : "tracks"
    student_registry ||--o{ attendance_records : "logs"
    attendance_records ||--o{ attendance_disputes : "disputed_by"

    student_registry ||--|| trust_accounts : "owns"
    trust_accounts ||--o{ trust_transactions : "records_append_only"
    trust_accounts ||--o{ trust_statements : "summarizes"
    policy_versions ||--o{ trust_transactions : "governs"
```

---

## 3. Governance, Welfare, Imports & Audit ER Diagram

```mermaid
erDiagram
    student_registry ||--o{ incidents : "subject_of"
    incidents ||--o| conduct_cases : "escalates_to"
    student_registry ||--o{ conduct_cases : "party_to"
    conduct_cases ||--o{ notices : "issues"
    notices ||--o{ case_responses : "answered_by"
    conduct_cases ||--o{ case_evidence : "collects"
    conduct_cases ||--o{ case_decisions : "concludes_with"
    case_decisions ||--o{ appeals : "appealed_via"
    trust_transactions ||--o| case_decisions : "linked_impact"

    student_registry ||--o{ recovery_plans : "follows"
    trust_accounts ||--o{ recovery_plans : "tracks"
    case_decisions ||--o{ recovery_plans : "triggers"
    student_registry ||--o{ pause_periods : "placed_on"

    student_registry ||--o{ welfare_checkins : "receives_isolated"

    campuses ||--o{ import_jobs : "scopes"
    import_jobs ||--o{ import_rows : "stages"
    import_rows ||--o{ import_validation_errors : "reports"

    users ||--o{ notifications : "receives"
    users ||--o{ audit_logs : "performs"
    campuses ||--o{ audit_logs : "scopes"
```

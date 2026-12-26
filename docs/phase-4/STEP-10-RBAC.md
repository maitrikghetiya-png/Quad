# QUAD CSE — Phase 4, Step 10: Centralized Role-Based Access Control (RBAC)

**Database Migration:** [`supabase/migrations/20261226132200_010_rbac_policies_and_audit.sql`](../../supabase/migrations/20261226132200_010_rbac_policies_and_audit.sql)  
**Role & Permission Seed:** [`supabase/seed.sql`](../../supabase/seed.sql)  
**Server RBAC Module:** [`src/lib/auth/rbac.ts`](../../src/lib/auth/rbac.ts)  
**Automated Tests:** [`tests/rbac.test.ts`](../../tests/rbac.test.ts)

---

## 1. Architecture & Enforcement Principles

1. **Deny by Default:** All 45 `public` tables have `ENABLE ROW LEVEL SECURITY`; unauthenticated, unverified, revoked, or expired subjects are denied by default.
2. **Database-Backed & Never Client-Trusted:** Roles and permissions are stored in `roles`, `permissions`, `role_permissions`, and `user_role_assignments` and evaluated on the server and in PostgreSQL (`has_role`, `has_campus_access`, `has_role_in_campus`, `has_permission`, `is_assigned_conduct_panel`). Client-supplied role values are never trusted.
3. **Campus Isolation & Cross-Campus Grants:** Staff assignments are scoped to `campus_id`. Cross-campus access requires an explicit `user_role_assignments` row (`is_cross_campus_grant = true`, `grant_reason` required, optional `expires_at`).
4. **Assigned-Case & Independent Appeals Isolation:**
   - Conduct Panel (`conduct_panel`) can access **only** assigned cases (`assigned_panel_lead_id = auth.uid()`).
   - Appeals Committee (`appeals_committee`) and Director (`director`) adjudicate appeals independently; both `enforce_independent_appeal_adjudication()` (DB trigger) and `canAdjudicateAppeal()` block the original decision maker from adjudicating an appeal of their own decision.
5. **Separation of Technical & Policy Authority:** `super_admin` holds technical administration permissions (`admin.campuses.manage`, `admin.staff.read`, `admin.roles.assign`, `admin.audit.read`) and **never** holds `conduct.adjudicate`, `appeals.adjudicate`, or `trust.policy_adjust`.
6. **Privileged Role Change Auditing:** `trg_audit_role_assignment_changes` automatically records every `INSERT` or `UPDATE` (including revocations) on `user_role_assignments` into `audit_logs`.

---

## 2. Permission Matrix

| Permission Code | Student | Placement Coord. | Head of Partnerships | Student Success | Faculty Admin | Conduct Panel | Appeals Comm. | Director | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `students.read` (campus) | Self only | Yes | — | Yes | Yes | — | — | — | — |
| `students.verify` (campus) | — | Yes | — | Yes | Yes | — | — | — | — |
| `crm.read` | — | Yes | Yes | — | — | — | — | — | — |
| `crm.write` | — | — | Yes | — | — | — | — | — | — |
| `drives.manage` | — | Yes | Yes | — | — | — | — | — | — |
| `applications.manage` | Self only | Yes | — | — | — | — | — | — | — |
| `attendance.read` | Self only | Yes | — | Yes | Yes | — | — | — | — |
| `attendance.write` | — | Yes | — | — | Yes | — | — | — | — |
| `trust.read` | Self only | — | — | Yes | — | Yes | Yes | Yes | — |
| `trust.policy_adjust` | — | — | — | — | — | Yes | Yes | Yes | — |
| `welfare.read` / `write` | Self only | — | — | Yes | — | — | — | — | — |
| `conduct.read_assigned` | Own notices | — | — | — | — | Yes (assigned) | — | — | — |
| `conduct.adjudicate` | — | — | — | — | — | Yes (assigned) | — | — | — |
| `appeals.read` / `adjudicate` | Submit own | — | — | — | — | — | Yes (indep.) | Yes (indep.) | — |
| `analytics.executive` | — | — | Yes | — | — | — | — | Yes | — |
| `admin.campuses.manage` | — | — | — | — | — | — | — | — | Yes |
| `admin.staff.read` | — | — | — | — | — | — | — | — | Yes |
| `admin.roles.assign` | — | — | — | — | — | — | — | — | Yes |
| `admin.audit.read` | — | — | — | — | — | — | — | Yes | Yes |

---

## 3. Verification Results

- **Database Migration & Seed (`quad_cse_dev`):** Applied `010_rbac_policies_and_audit.sql` twice consecutively (`ON_ERROR_STOP=1`, exit code `0`) and seeded 9 roles, 21 permissions, and 39 role-permission mappings via `supabase/seed.sql`.
- **Automated RBAC Test Suite (`npm test`):** `9` of `9` tests passed (exit code `0`) covering deny-by-default, Student self-only, Placement Coordinator, Head of Partnerships cross-campus grant, Student Success welfare isolation, Faculty Admin, Conduct Panel assigned-case boundary, Appeals Committee / Director independent adjudication, and Super Admin policy-authority exclusion.
- **Lint, Typecheck & Build:** `npm run lint && npx tsc --noEmit && npm run build` passed with exit code `0`.

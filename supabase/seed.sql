-- QUAD CSE — Idempotent Campus & RBAC Seed
-- 1. Seeds the three official campuses (Bengaluru, Patna, Mangalore).
-- 2. Seeds canonical RBAC roles, permissions, and role_permissions.

INSERT INTO public.campuses (
  id,
  code,
  name,
  rollout_status,
  timezone,
  is_active
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'bengaluru',
    'Bengaluru',
    'pilot',
    'Asia/Kolkata',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'patna',
    'Patna',
    'planned',
    'Asia/Kolkata',
    false
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'mangalore',
    'Mangalore',
    'planned',
    'Asia/Kolkata',
    false
  )
ON CONFLICT (code) DO UPDATE
SET
  name = EXCLUDED.name,
  rollout_status = EXCLUDED.rollout_status,
  timezone = EXCLUDED.timezone,
  is_active = EXCLUDED.is_active;

-- Canonical Roles
INSERT INTO public.roles (code, name, description, requires_mfa, is_policy_authority)
VALUES
  ('student', 'Student', 'Self-only access to personal profile, applications, attendance, Trust Score summary, and own conduct notices/appeals.', false, false),
  ('placement_coordinator', 'Placement Coordinator', 'Campus-scoped placement drive, application, shortlist, interview, and drive attendance management.', true, false),
  ('head_of_partnerships', 'Head of Partnerships', 'Corporate CRM, recruiter relationships, and multi-campus opportunity pipeline management.', true, false),
  ('student_success', 'Student Success', 'Student wellbeing, support interventions, attendance/Trust Score monitoring, and recovery support.', true, false),
  ('faculty_admin', 'Faculty / Academic Admin', 'Academic standing, cohort/batch metadata, academic attendance, and cohort readiness reports.', true, false),
  ('conduct_panel', 'Conduct Panel', 'Investigation and initial adjudication of assigned conduct cases.', true, true),
  ('appeals_committee', 'Appeals Committee', 'Independent appellate review and final adjudication of appealed conduct/policy decisions.', true, true),
  ('director', 'Director', 'Executive institutional governance, independent appellate authority, and compliance oversight.', true, true),
  ('super_admin', 'Super Admin', 'Technical platform, campus, role assignment, and audit log administration without policy decision authority.', true, false)
ON CONFLICT (code) DO UPDATE
SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  requires_mfa = EXCLUDED.requires_mfa,
  is_policy_authority = EXCLUDED.is_policy_authority;

-- Canonical Permissions
INSERT INTO public.permissions (code, module, action, description)
VALUES
  ('students.read', 'students', 'read', 'View campus-scoped student registry and profiles'),
  ('students.verify', 'students', 'verify', 'Verify student records and approve institutional identity changes'),
  ('crm.read', 'crm', 'read', 'View Company CRM and recruiter contacts'),
  ('crm.write', 'crm', 'write', 'Create and update Company CRM records'),
  ('drives.manage', 'drives', 'manage', 'Create and manage placement drives and shortlists'),
  ('applications.manage', 'applications', 'manage', 'Manage drive applications and interview schedules'),
  ('attendance.read', 'attendance', 'read', 'View campus-scoped attendance records'),
  ('attendance.write', 'attendance', 'write', 'Record and update session/drive attendance'),
  ('trust.read', 'trust', 'read', 'Read student Trust Score summaries within authorized scope'),
  ('trust.policy_adjust', 'trust', 'policy_adjust', 'Record policy-authorized Trust Score adjustments'),
  ('welfare.read', 'welfare', 'read', 'View confidential student welfare check-ins'),
  ('welfare.write', 'welfare', 'write', 'Log student welfare check-ins and interventions'),
  ('conduct.read_assigned', 'conduct', 'read_assigned', 'View assigned conduct cases and case evidence'),
  ('conduct.adjudicate', 'conduct', 'adjudicate', 'Issue initial Conduct Panel decisions on assigned cases'),
  ('appeals.read', 'appeals', 'read', 'View appealed cases and appellate evidence'),
  ('appeals.adjudicate', 'appeals', 'adjudicate', 'Adjudicate independent appeals and issue final rulings'),
  ('analytics.executive', 'analytics', 'executive', 'View executive and compliance analytics'),
  ('admin.campuses.manage', 'admin', 'campuses_manage', 'Configure campuses and system settings'),
  ('admin.staff.read', 'admin', 'staff_read', 'View staff profiles within authorized scope'),
  ('admin.roles.assign', 'admin', 'roles_assign', 'Assign and revoke user roles and cross-campus grants'),
  ('admin.audit.read', 'admin', 'audit_read', 'Inspect immutable system and security audit logs')
ON CONFLICT (code) DO UPDATE
SET
  module = EXCLUDED.module,
  action = EXCLUDED.action,
  description = EXCLUDED.description;

-- Role-Permission Matrix
WITH mapping (role_code, perm_code) AS (
  VALUES
    -- Placement Coordinator
    ('placement_coordinator'::public.user_role, 'students.read'),
    ('placement_coordinator', 'students.verify'),
    ('placement_coordinator', 'crm.read'),
    ('placement_coordinator', 'drives.manage'),
    ('placement_coordinator', 'applications.manage'),
    ('placement_coordinator', 'attendance.read'),
    ('placement_coordinator', 'attendance.write'),
    -- Head of Partnerships
    ('head_of_partnerships', 'crm.read'),
    ('head_of_partnerships', 'crm.write'),
    ('head_of_partnerships', 'drives.manage'),
    ('head_of_partnerships', 'analytics.executive'),
    -- Student Success
    ('student_success', 'students.read'),
    ('student_success', 'students.verify'),
    ('student_success', 'attendance.read'),
    ('student_success', 'trust.read'),
    ('student_success', 'welfare.read'),
    ('student_success', 'welfare.write'),
    -- Faculty / Academic Admin
    ('faculty_admin', 'students.read'),
    ('faculty_admin', 'students.verify'),
    ('faculty_admin', 'attendance.read'),
    ('faculty_admin', 'attendance.write'),
    -- Conduct Panel
    ('conduct_panel', 'conduct.read_assigned'),
    ('conduct_panel', 'conduct.adjudicate'),
    ('conduct_panel', 'trust.read'),
    ('conduct_panel', 'trust.policy_adjust'),
    -- Appeals Committee
    ('appeals_committee', 'appeals.read'),
    ('appeals_committee', 'appeals.adjudicate'),
    ('appeals_committee', 'trust.read'),
    ('appeals_committee', 'trust.policy_adjust'),
    -- Director
    ('director', 'appeals.read'),
    ('director', 'appeals.adjudicate'),
    ('director', 'trust.read'),
    ('director', 'trust.policy_adjust'),
    ('director', 'analytics.executive'),
    ('director', 'admin.audit.read'),
    -- Super Admin (technical admin ONLY; NO conduct.adjudicate, appeals.adjudicate, or trust.policy_adjust)
    ('super_admin', 'admin.campuses.manage'),
    ('super_admin', 'admin.staff.read'),
    ('super_admin', 'admin.roles.assign'),
    ('super_admin', 'admin.audit.read')
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM mapping m
JOIN public.roles r ON r.code = m.role_code
JOIN public.permissions p ON p.code = m.perm_code
ON CONFLICT (role_id, permission_id) DO NOTHING;

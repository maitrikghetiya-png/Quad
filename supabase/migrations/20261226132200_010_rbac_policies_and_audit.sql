-- Migration 010: Database-Backed RBAC Helper Functions, RLS Policies, and Role-Change Audit Trigger
-- Enforces deny-by-default, campus scoping, student self-only access, assigned-case Conduct Panel access,
-- independent Appeals adjudication, and separation of Super Admin technical vs. policy authority.

-- 1. RBAC Helper Functions (SECURITY DEFINER with locked search_path)

CREATE OR REPLACE FUNCTION public.has_role(p_role public.user_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_role_assignments ura
    JOIN public.roles r ON r.id = ura.role_id
    WHERE ura.user_id = auth.uid()
      AND r.code = p_role
      AND ura.revoked_at IS NULL
      AND (ura.expires_at IS NULL OR ura.expires_at > now())
  );
$$;

CREATE OR REPLACE FUNCTION public.has_campus_access(p_campus_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_role_assignments ura
    WHERE ura.user_id = auth.uid()
      AND ura.campus_id = p_campus_id
      AND ura.revoked_at IS NULL
      AND (ura.expires_at IS NULL OR ura.expires_at > now())
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role_in_campus(p_role public.user_role, p_campus_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_role_assignments ura
    JOIN public.roles r ON r.id = ura.role_id
    WHERE ura.user_id = auth.uid()
      AND r.code = p_role
      AND (ura.campus_id = p_campus_id OR ura.campus_id IS NULL)
      AND ura.revoked_at IS NULL
      AND (ura.expires_at IS NULL OR ura.expires_at > now())
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(p_permission_code TEXT, p_campus_id UUID DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_role_assignments ura
    JOIN public.role_permissions rp ON rp.role_id = ura.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE ura.user_id = auth.uid()
      AND p.code = p_permission_code
      AND ura.revoked_at IS NULL
      AND (ura.expires_at IS NULL OR ura.expires_at > now())
      AND (
        p_campus_id IS NULL
        OR ura.campus_id = p_campus_id
        OR ura.campus_id IS NULL
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_conduct_panel(p_case_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conduct_cases cc
    WHERE cc.id = p_case_id
      AND cc.assigned_panel_lead_id = auth.uid()
      AND public.has_role_in_campus('conduct_panel', cc.campus_id)
  );
$$;

-- 2. Privileged Role Assignment Audit Trigger

CREATE OR REPLACE FUNCTION public.audit_role_assignment_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_action TEXT;
  v_role_code public.user_role;
BEGIN
  SELECT code INTO v_role_code FROM public.roles WHERE id = NEW.role_id;

  IF TG_OP = 'INSERT' THEN
    v_action := 'role_assignment_granted';
  ELSIF OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL THEN
    v_action := 'role_assignment_revoked';
  ELSE
    v_action := 'role_assignment_updated';
  END IF;

  INSERT INTO public.audit_logs (
    campus_id,
    actor_user_id,
    action,
    resource_type,
    resource_id,
    metadata
  )
  VALUES (
    NEW.campus_id,
    COALESCE(auth.uid(), NEW.revoked_by, NEW.granted_by),
    v_action,
    'user_role_assignment',
    NEW.id,
    jsonb_build_object(
      'target_user_id', NEW.user_id,
      'role_code', v_role_code,
      'is_cross_campus_grant', NEW.is_cross_campus_grant,
      'grant_reason', NEW.grant_reason,
      'expires_at', NEW.expires_at,
      'revoked_at', NEW.revoked_at
    )
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_role_assignment_changes ON public.user_role_assignments;
CREATE TRIGGER trg_audit_role_assignment_changes
  AFTER INSERT OR UPDATE ON public.user_role_assignments
  FOR EACH ROW EXECUTE FUNCTION public.audit_role_assignment_changes();

-- 3. Least-Privilege RLS Policies (idempotent DROP IF EXISTS + CREATE POLICY)

-- Campuses & RBAC metadata
DROP POLICY IF EXISTS campuses_select_authenticated ON public.campuses;
CREATE POLICY campuses_select_authenticated ON public.campuses
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS campuses_manage_super_admin ON public.campuses;
CREATE POLICY campuses_manage_super_admin ON public.campuses
  FOR ALL TO authenticated
  USING (public.has_permission('admin.campuses.manage'))
  WITH CHECK (public.has_permission('admin.campuses.manage'));

DROP POLICY IF EXISTS roles_select_authenticated ON public.roles;
CREATE POLICY roles_select_authenticated ON public.roles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS permissions_select_authenticated ON public.permissions;
CREATE POLICY permissions_select_authenticated ON public.permissions
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS role_permissions_select_authenticated ON public.role_permissions;
CREATE POLICY role_permissions_select_authenticated ON public.role_permissions
  FOR SELECT TO authenticated USING (true);

-- User role assignments (self-read + super_admin management; no DELETE)
DROP POLICY IF EXISTS ura_select_own_or_admin ON public.user_role_assignments;
CREATE POLICY ura_select_own_or_admin ON public.user_role_assignments
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_permission('admin.roles.assign', campus_id));

DROP POLICY IF EXISTS ura_insert_admin ON public.user_role_assignments;
CREATE POLICY ura_insert_admin ON public.user_role_assignments
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('admin.roles.assign', campus_id));

DROP POLICY IF EXISTS ura_update_admin ON public.user_role_assignments;
CREATE POLICY ura_update_admin ON public.user_role_assignments
  FOR UPDATE TO authenticated
  USING (public.has_permission('admin.roles.assign', campus_id))
  WITH CHECK (public.has_permission('admin.roles.assign', campus_id));

-- Users
DROP POLICY IF EXISTS users_select_self_or_staff ON public.users;
CREATE POLICY users_select_self_or_staff ON public.users
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.has_permission('students.read', primary_campus_id)
    OR public.has_permission('admin.roles.assign', primary_campus_id)
  );

-- Student Registry (self-only for students; campus-scoped staff read/manage)
DROP POLICY IF EXISTS student_registry_select ON public.student_registry;
CREATE POLICY student_registry_select ON public.student_registry
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_permission('students.read', campus_id)
  );

DROP POLICY IF EXISTS student_registry_manage_staff ON public.student_registry;
CREATE POLICY student_registry_manage_staff ON public.student_registry
  FOR UPDATE TO authenticated
  USING (public.has_permission('students.verify', campus_id))
  WITH CHECK (public.has_permission('students.verify', campus_id));

-- Student Profiles (self-only read/update for students; campus-scoped staff read)
DROP POLICY IF EXISTS student_profiles_select ON public.student_profiles;
CREATE POLICY student_profiles_select ON public.student_profiles
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_registry sr
      WHERE sr.id = student_profiles.student_id AND sr.user_id = auth.uid()
    )
    OR public.has_permission('students.read', campus_id)
  );

DROP POLICY IF EXISTS student_profiles_update_self ON public.student_profiles;
CREATE POLICY student_profiles_update_self ON public.student_profiles
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_registry sr
      WHERE sr.id = student_profiles.student_id AND sr.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.student_registry sr
      WHERE sr.id = student_profiles.student_id AND sr.user_id = auth.uid()
    )
  );

-- Staff Profiles
DROP POLICY IF EXISTS staff_profiles_select ON public.staff_profiles;
CREATE POLICY staff_profiles_select ON public.staff_profiles
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_permission('admin.staff.read', campus_id)
  );

-- Profile Change Requests
DROP POLICY IF EXISTS pcr_select_self_or_staff ON public.profile_change_requests;
CREATE POLICY pcr_select_self_or_staff ON public.profile_change_requests
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_permission('students.verify', campus_id)
  );

DROP POLICY IF EXISTS pcr_insert_self ON public.profile_change_requests;
CREATE POLICY pcr_insert_self ON public.profile_change_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Trust Accounts & Append-Only Ledger (student self-only read; policy staff read; no super_admin override)
DROP POLICY IF EXISTS trust_accounts_select ON public.trust_accounts;
CREATE POLICY trust_accounts_select ON public.trust_accounts
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_registry sr
      WHERE sr.id = trust_accounts.student_id AND sr.user_id = auth.uid()
    )
    OR public.has_permission('trust.read', campus_id)
  );

DROP POLICY IF EXISTS trust_transactions_select ON public.trust_transactions;
CREATE POLICY trust_transactions_select ON public.trust_transactions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_registry sr
      WHERE sr.id = trust_transactions.student_id AND sr.user_id = auth.uid()
    )
    OR public.has_permission('trust.read', campus_id)
  );

-- Conduct Cases (assigned Conduct Panel lead only; Appeals Committee/Director for appellate review; never Super Admin)
DROP POLICY IF EXISTS conduct_cases_select ON public.conduct_cases;
CREATE POLICY conduct_cases_select ON public.conduct_cases
  FOR SELECT TO authenticated
  USING (
    public.is_assigned_conduct_panel(id)
    OR public.has_permission('appeals.read', campus_id)
  );

DROP POLICY IF EXISTS notices_select ON public.notices;
CREATE POLICY notices_select ON public.notices
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_registry sr
      WHERE sr.id = notices.student_id AND sr.user_id = auth.uid()
    )
    OR public.is_assigned_conduct_panel(case_id)
    OR public.has_permission('appeals.read', campus_id)
  );

DROP POLICY IF EXISTS case_decisions_select ON public.case_decisions;
CREATE POLICY case_decisions_select ON public.case_decisions
  FOR SELECT TO authenticated
  USING (
    (
      is_final = true
      AND EXISTS (
        SELECT 1 FROM public.student_registry sr
        WHERE sr.id = case_decisions.student_id AND sr.user_id = auth.uid()
      )
    )
    OR public.is_assigned_conduct_panel(case_id)
    OR public.has_permission('appeals.read', campus_id)
  );

DROP POLICY IF EXISTS appeals_select ON public.appeals;
CREATE POLICY appeals_select ON public.appeals
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_registry sr
      WHERE sr.id = appeals.student_id AND sr.user_id = auth.uid()
    )
    OR public.has_permission('appeals.read', campus_id)
  );

-- Welfare Check-ins (strictly Student Success within campus + subject student; blocked from coordinators & super_admin)
DROP POLICY IF EXISTS welfare_checkins_select ON public.welfare_checkins;
CREATE POLICY welfare_checkins_select ON public.welfare_checkins
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_registry sr
      WHERE sr.id = welfare_checkins.student_id AND sr.user_id = auth.uid()
    )
    OR public.has_permission('welfare.read', campus_id)
  );

-- Audit Logs (read-only for authorized audit reviewers)
DROP POLICY IF EXISTS audit_logs_select ON public.audit_logs;
CREATE POLICY audit_logs_select ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.has_permission('admin.audit.read', campus_id));

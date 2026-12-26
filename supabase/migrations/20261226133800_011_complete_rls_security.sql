-- Migration 011: Complete Production-Minded RLS Policies Across All 45 Tables
-- Enforces deny-by-default, non-recursive SECURITY DEFINER helpers, campus isolation,
-- student self-only access, assigned Conduct Panel access, independent Appeals access,
-- zero company access to Trust/Conduct, and anti-self-escalation controls.

-- 1. Non-recursive SECURITY DEFINER helpers (locked search_path)

CREATE OR REPLACE FUNCTION public.current_student_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT id
  FROM public.student_registry
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_student_campus_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT campus_id
  FROM public.student_registry
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.can_access_campus_or_student(p_campus_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_campus_access(p_campus_id)
    OR public.current_student_campus_id() = p_campus_id;
$$;

-- 2. Harden user_role_assignments against self-escalation
DROP POLICY IF EXISTS ura_insert_admin ON public.user_role_assignments;
CREATE POLICY ura_insert_admin ON public.user_role_assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id <> auth.uid()
    AND public.has_permission('admin.roles.assign', campus_id)
  );

DROP POLICY IF EXISTS ura_update_admin ON public.user_role_assignments;
CREATE POLICY ura_update_admin ON public.user_role_assignments
  FOR UPDATE TO authenticated
  USING (
    user_id <> auth.uid()
    AND public.has_permission('admin.roles.assign', campus_id)
  )
  WITH CHECK (
    user_id <> auth.uid()
    AND public.has_permission('admin.roles.assign', campus_id)
  );

-- 3. Public-approved read policies (anon + authenticated)
DROP POLICY IF EXISTS campuses_select_public ON public.campuses;
CREATE POLICY campuses_select_public ON public.campuses
  FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS policy_versions_select_public ON public.policy_versions;
CREATE POLICY policy_versions_select_public ON public.policy_versions
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR public.has_permission('admin.campuses.manage')
    OR public.has_permission('analytics.executive')
  );

DROP POLICY IF EXISTS policy_versions_manage_admin ON public.policy_versions;
CREATE POLICY policy_versions_manage_admin ON public.policy_versions
  FOR ALL TO authenticated
  USING (public.has_permission('admin.campuses.manage'))
  WITH CHECK (public.has_permission('admin.campuses.manage'));

-- 4. Academic structure (programmes, batches, academic_terms, campus_schedules)
DROP POLICY IF EXISTS programmes_select ON public.programmes;
CREATE POLICY programmes_select ON public.programmes
  FOR SELECT TO authenticated
  USING (public.can_access_campus_or_student(campus_id));

DROP POLICY IF EXISTS programmes_manage ON public.programmes;
CREATE POLICY programmes_manage ON public.programmes
  FOR ALL TO authenticated
  USING (public.has_permission('admin.campuses.manage', campus_id) OR public.has_permission('students.verify', campus_id))
  WITH CHECK (public.has_permission('admin.campuses.manage', campus_id) OR public.has_permission('students.verify', campus_id));

DROP POLICY IF EXISTS batches_select ON public.batches;
CREATE POLICY batches_select ON public.batches
  FOR SELECT TO authenticated
  USING (public.can_access_campus_or_student(campus_id));

DROP POLICY IF EXISTS batches_manage ON public.batches;
CREATE POLICY batches_manage ON public.batches
  FOR ALL TO authenticated
  USING (public.has_permission('admin.campuses.manage', campus_id) OR public.has_permission('students.verify', campus_id))
  WITH CHECK (public.has_permission('admin.campuses.manage', campus_id) OR public.has_permission('students.verify', campus_id));

DROP POLICY IF EXISTS academic_terms_select ON public.academic_terms;
CREATE POLICY academic_terms_select ON public.academic_terms
  FOR SELECT TO authenticated
  USING (public.can_access_campus_or_student(campus_id));

DROP POLICY IF EXISTS academic_terms_manage ON public.academic_terms;
CREATE POLICY academic_terms_manage ON public.academic_terms
  FOR ALL TO authenticated
  USING (public.has_permission('admin.campuses.manage', campus_id) OR public.has_permission('students.verify', campus_id))
  WITH CHECK (public.has_permission('admin.campuses.manage', campus_id) OR public.has_permission('students.verify', campus_id));

DROP POLICY IF EXISTS campus_schedules_select ON public.campus_schedules;
CREATE POLICY campus_schedules_select ON public.campus_schedules
  FOR SELECT TO authenticated
  USING (public.can_access_campus_or_student(campus_id));

DROP POLICY IF EXISTS campus_schedules_manage ON public.campus_schedules;
CREATE POLICY campus_schedules_manage ON public.campus_schedules
  FOR ALL TO authenticated
  USING (public.has_permission('admin.campuses.manage', campus_id) OR public.has_permission('drives.manage', campus_id))
  WITH CHECK (public.has_permission('admin.campuses.manage', campus_id) OR public.has_permission('drives.manage', campus_id));

-- 5. Student documents & policy acknowledgements
DROP POLICY IF EXISTS student_documents_select ON public.student_documents;
CREATE POLICY student_documents_select ON public.student_documents
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('students.read', campus_id)
  );

DROP POLICY IF EXISTS student_documents_insert_self ON public.student_documents;
CREATE POLICY student_documents_insert_self ON public.student_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = public.current_student_id()
    AND verification_status = 'pending'
  );

DROP POLICY IF EXISTS student_documents_verify_staff ON public.student_documents;
CREATE POLICY student_documents_verify_staff ON public.student_documents
  FOR UPDATE TO authenticated
  USING (public.has_permission('students.verify', campus_id))
  WITH CHECK (public.has_permission('students.verify', campus_id));

DROP POLICY IF EXISTS policy_acknowledgements_select ON public.policy_acknowledgements;
CREATE POLICY policy_acknowledgements_select ON public.policy_acknowledgements
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_permission('students.read', campus_id)
  );

DROP POLICY IF EXISTS policy_acknowledgements_insert_self ON public.policy_acknowledgements;
CREATE POLICY policy_acknowledgements_insert_self ON public.policy_acknowledgements
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- 6. Companies, Contacts, Drives, Applications, Interviews, Offers
-- Companies & contacts are strictly CRM/staff scoped; students & anon cannot read internal_crm_notes.
DROP POLICY IF EXISTS companies_select_staff ON public.companies;
CREATE POLICY companies_select_staff ON public.companies
  FOR SELECT TO authenticated
  USING (public.has_permission('crm.read'));

DROP POLICY IF EXISTS companies_manage_partnerships ON public.companies;
CREATE POLICY companies_manage_partnerships ON public.companies
  FOR ALL TO authenticated
  USING (public.has_permission('crm.write'))
  WITH CHECK (public.has_permission('crm.write'));

DROP POLICY IF EXISTS company_contacts_select_staff ON public.company_contacts;
CREATE POLICY company_contacts_select_staff ON public.company_contacts
  FOR SELECT TO authenticated
  USING (public.has_permission('crm.read'));

DROP POLICY IF EXISTS company_contacts_manage_partnerships ON public.company_contacts;
CREATE POLICY company_contacts_manage_partnerships ON public.company_contacts
  FOR ALL TO authenticated
  USING (public.has_permission('crm.write'))
  WITH CHECK (public.has_permission('crm.write'));

DROP POLICY IF EXISTS placement_drives_select ON public.placement_drives;
CREATE POLICY placement_drives_select ON public.placement_drives
  FOR SELECT TO authenticated
  USING (
    public.has_permission('drives.manage', campus_id)
    OR public.has_permission('crm.read')
    OR (
      status = 'published'
      AND (
        campus_id = public.current_student_campus_id()
        OR EXISTS (
          SELECT 1 FROM public.drive_target_campuses dtc
          WHERE dtc.drive_id = placement_drives.id
            AND dtc.campus_id = public.current_student_campus_id()
        )
      )
    )
  );

DROP POLICY IF EXISTS placement_drives_manage ON public.placement_drives;
CREATE POLICY placement_drives_manage ON public.placement_drives
  FOR ALL TO authenticated
  USING (public.has_permission('drives.manage', campus_id))
  WITH CHECK (public.has_permission('drives.manage', campus_id));

DROP POLICY IF EXISTS drive_target_campuses_select ON public.drive_target_campuses;
CREATE POLICY drive_target_campuses_select ON public.drive_target_campuses
  FOR SELECT TO authenticated
  USING (public.can_access_campus_or_student(campus_id));

DROP POLICY IF EXISTS drive_target_campuses_manage ON public.drive_target_campuses;
CREATE POLICY drive_target_campuses_manage ON public.drive_target_campuses
  FOR ALL TO authenticated
  USING (public.has_permission('drives.manage', campus_id))
  WITH CHECK (public.has_permission('drives.manage', campus_id));

DROP POLICY IF EXISTS applications_select ON public.applications;
CREATE POLICY applications_select ON public.applications
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('applications.manage', campus_id)
  );

DROP POLICY IF EXISTS applications_insert_self ON public.applications;
CREATE POLICY applications_insert_self ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = public.current_student_id()
    AND campus_id = public.current_student_campus_id()
  );

DROP POLICY IF EXISTS applications_update ON public.applications;
CREATE POLICY applications_update ON public.applications
  FOR UPDATE TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('applications.manage', campus_id)
  )
  WITH CHECK (
    student_id = public.current_student_id()
    OR public.has_permission('applications.manage', campus_id)
  );

DROP POLICY IF EXISTS interviews_select ON public.interviews;
CREATE POLICY interviews_select ON public.interviews
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('applications.manage', campus_id)
  );

DROP POLICY IF EXISTS interviews_manage ON public.interviews;
CREATE POLICY interviews_manage ON public.interviews
  FOR ALL TO authenticated
  USING (public.has_permission('applications.manage', campus_id))
  WITH CHECK (public.has_permission('applications.manage', campus_id));

DROP POLICY IF EXISTS offers_select ON public.offers;
CREATE POLICY offers_select ON public.offers
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('applications.manage', campus_id)
  );

DROP POLICY IF EXISTS offers_manage ON public.offers;
CREATE POLICY offers_manage ON public.offers
  FOR ALL TO authenticated
  USING (public.has_permission('applications.manage', campus_id))
  WITH CHECK (public.has_permission('applications.manage', campus_id));

-- 7. Events, Attendance, Disputes, Trust Statements
DROP POLICY IF EXISTS events_select ON public.events;
CREATE POLICY events_select ON public.events
  FOR SELECT TO authenticated
  USING (public.can_access_campus_or_student(campus_id));

DROP POLICY IF EXISTS events_manage ON public.events;
CREATE POLICY events_manage ON public.events
  FOR ALL TO authenticated
  USING (public.has_permission('attendance.write', campus_id) OR public.has_permission('drives.manage', campus_id))
  WITH CHECK (public.has_permission('attendance.write', campus_id) OR public.has_permission('drives.manage', campus_id));

DROP POLICY IF EXISTS attendance_records_select ON public.attendance_records;
CREATE POLICY attendance_records_select ON public.attendance_records
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('attendance.read', campus_id)
  );

DROP POLICY IF EXISTS attendance_records_write ON public.attendance_records;
CREATE POLICY attendance_records_write ON public.attendance_records
  FOR ALL TO authenticated
  USING (public.has_permission('attendance.write', campus_id))
  WITH CHECK (public.has_permission('attendance.write', campus_id));

DROP POLICY IF EXISTS attendance_disputes_select ON public.attendance_disputes;
CREATE POLICY attendance_disputes_select ON public.attendance_disputes
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('attendance.read', campus_id)
  );

DROP POLICY IF EXISTS attendance_disputes_insert_self ON public.attendance_disputes;
CREATE POLICY attendance_disputes_insert_self ON public.attendance_disputes
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = public.current_student_id()
    AND campus_id = public.current_student_campus_id()
  );

DROP POLICY IF EXISTS attendance_disputes_review ON public.attendance_disputes;
CREATE POLICY attendance_disputes_review ON public.attendance_disputes
  FOR UPDATE TO authenticated
  USING (public.has_permission('attendance.write', campus_id))
  WITH CHECK (public.has_permission('attendance.write', campus_id));

DROP POLICY IF EXISTS trust_statements_select ON public.trust_statements;
CREATE POLICY trust_statements_select ON public.trust_statements
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('trust.read', campus_id)
  );

-- 8. Governance: Incidents, Case Responses, Case Evidence, Recovery Plans, Pause Periods
DROP POLICY IF EXISTS incidents_select ON public.incidents;
CREATE POLICY incidents_select ON public.incidents
  FOR SELECT TO authenticated
  USING (
    reported_by = auth.uid()
    OR public.has_permission('conduct.read_assigned', campus_id)
    OR public.has_permission('appeals.read', campus_id)
  );

DROP POLICY IF EXISTS incidents_insert_authenticated ON public.incidents;
CREATE POLICY incidents_insert_authenticated ON public.incidents
  FOR INSERT TO authenticated
  WITH CHECK (reported_by = auth.uid());

DROP POLICY IF EXISTS case_responses_select ON public.case_responses;
CREATE POLICY case_responses_select ON public.case_responses
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.is_assigned_conduct_panel(case_id)
    OR public.has_permission('appeals.read', campus_id)
  );

DROP POLICY IF EXISTS case_responses_insert_self ON public.case_responses;
CREATE POLICY case_responses_insert_self ON public.case_responses
  FOR INSERT TO authenticated
  WITH CHECK (student_id = public.current_student_id());

DROP POLICY IF EXISTS case_evidence_select ON public.case_evidence;
CREATE POLICY case_evidence_select ON public.case_evidence
  FOR SELECT TO authenticated
  USING (
    public.is_assigned_conduct_panel(case_id)
    OR public.has_permission('appeals.read', campus_id)
  );

DROP POLICY IF EXISTS recovery_plans_select ON public.recovery_plans;
CREATE POLICY recovery_plans_select ON public.recovery_plans
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('trust.read', campus_id)
    OR public.has_permission('welfare.read', campus_id)
  );

DROP POLICY IF EXISTS pause_periods_select ON public.pause_periods;
CREATE POLICY pause_periods_select ON public.pause_periods
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('students.read', campus_id)
    OR public.has_permission('trust.read', campus_id)
  );

-- 9. Imports & Notifications
DROP POLICY IF EXISTS import_jobs_select ON public.import_jobs;
CREATE POLICY import_jobs_select ON public.import_jobs
  FOR SELECT TO authenticated
  USING (
    public.has_permission('students.verify', campus_id)
    OR public.has_permission('admin.campuses.manage', campus_id)
  );

DROP POLICY IF EXISTS import_rows_select ON public.import_rows;
CREATE POLICY import_rows_select ON public.import_rows
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.import_jobs ij
      WHERE ij.id = import_rows.import_job_id
        AND (
          public.has_permission('students.verify', ij.campus_id)
          OR public.has_permission('admin.campuses.manage', ij.campus_id)
        )
    )
  );

DROP POLICY IF EXISTS import_validation_errors_select ON public.import_validation_errors;
CREATE POLICY import_validation_errors_select ON public.import_validation_errors
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.import_jobs ij
      WHERE ij.id = import_validation_errors.import_job_id
        AND (
          public.has_permission('students.verify', ij.campus_id)
          OR public.has_permission('admin.campuses.manage', ij.campus_id)
        )
    )
  );

DROP POLICY IF EXISTS notifications_select_self ON public.notifications;
CREATE POLICY notifications_select_self ON public.notifications
  FOR SELECT TO authenticated
  USING (recipient_user_id = auth.uid());

DROP POLICY IF EXISTS notifications_update_self ON public.notifications;
CREATE POLICY notifications_update_self ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_user_id = auth.uid())
  WITH CHECK (recipient_user_id = auth.uid());

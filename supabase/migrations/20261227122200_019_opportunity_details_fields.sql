-- Migration 019: Opportunity Details Fields & Hardened Student Application RLS
-- Repeatable and non-destructive.

ALTER TABLE public.placement_drives
  ADD COLUMN IF NOT EXISTS description TEXT NULL,
  ADD COLUMN IF NOT EXISTS required_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS selection_stages JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS required_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS application_instructions TEXT NULL;

-- Tighten applications_update so students can only withdraw their own applications,
-- while authorized placement staff can manage full application statuses.
DROP POLICY IF EXISTS applications_update ON public.applications;
CREATE POLICY applications_update ON public.applications
  FOR UPDATE TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('applications.manage', campus_id)
  )
  WITH CHECK (
    (
      student_id = public.current_student_id()
      AND status = 'withdrawn'
    )
    OR public.has_permission('applications.manage', campus_id)
  );

-- Migration 023: Student Concerns & Appeals Scoped Insert RLS
-- Repeatable and non-destructive.

-- Students can submit their own confidential welfare concerns (never altering handled_by or status)
DROP POLICY IF EXISTS welfare_checkins_insert_self ON public.welfare_checkins;
CREATE POLICY welfare_checkins_insert_self ON public.welfare_checkins
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = public.current_student_id()
    AND campus_id = public.current_student_campus_id()
    AND status = 'open'
    AND handled_by IS NULL
  );

-- Students can submit appeals only against their own finalized case_decisions
DROP POLICY IF EXISTS appeals_insert_self ON public.appeals;
CREATE POLICY appeals_insert_self ON public.appeals
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = public.current_student_id()
    AND campus_id = public.current_student_campus_id()
    AND status = 'submitted'
    AND adjudicated_by IS NULL
    AND adjudicated_at IS NULL
    AND appellate_outcome IS NULL
    AND EXISTS (
      SELECT 1 FROM public.case_decisions cd
      WHERE cd.id = decision_id
        AND cd.case_id = case_id
        AND cd.student_id = public.current_student_id()
    )
  );

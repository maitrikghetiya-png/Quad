-- Migration 021: Student Achievements Module & Campus-Aware Verification
-- Repeatable and non-destructive.

CREATE TABLE IF NOT EXISTS public.student_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  category TEXT NOT NULL CHECK (category IN (
    'hackathon_participation',
    'hackathon_win',
    'certification',
    'technical_project',
    'internship',
    'competition',
    'leadership',
    'research_publication'
  )),
  title TEXT NOT NULL,
  issuer_or_organizer TEXT NULL,
  achieved_on DATE NOT NULL,
  description TEXT NULL,
  external_url TEXT NULL,
  proof_storage_key TEXT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ NULL,
  review_notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_achievements_student_created
  ON public.student_achievements (student_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_student_achievements_campus_status_cat
  ON public.student_achievements (campus_id, verification_status, category);

DROP TRIGGER IF EXISTS trg_student_achievements_updated_at ON public.student_achievements;
CREATE TRIGGER trg_student_achievements_updated_at
  BEFORE UPDATE ON public.student_achievements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.student_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS student_achievements_select ON public.student_achievements;
CREATE POLICY student_achievements_select ON public.student_achievements
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('students.read', campus_id)
  );

DROP POLICY IF EXISTS student_achievements_insert_self ON public.student_achievements;
CREATE POLICY student_achievements_insert_self ON public.student_achievements
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = public.current_student_id()
    AND campus_id = public.current_student_campus_id()
    AND verification_status = 'pending'
    AND verified_by IS NULL
    AND verified_at IS NULL
  );

DROP POLICY IF EXISTS student_achievements_update_self_pending ON public.student_achievements;
CREATE POLICY student_achievements_update_self_pending ON public.student_achievements
  FOR UPDATE TO authenticated
  USING (
    (
      student_id = public.current_student_id()
      AND verification_status = 'pending'
    )
    OR public.has_permission('students.verify', campus_id)
  )
  WITH CHECK (
    (
      student_id = public.current_student_id()
      AND verification_status = 'pending'
      AND verified_by IS NULL
      AND verified_at IS NULL
    )
    OR public.has_permission('students.verify', campus_id)
  );

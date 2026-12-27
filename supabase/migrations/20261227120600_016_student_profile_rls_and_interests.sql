-- Migration 016: Student Profile Career Interests, Avatar Storage Key & Self-Insert RLS
-- Repeatable and non-destructive.

ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS career_interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS avatar_storage_key TEXT NULL;

DROP POLICY IF EXISTS student_profiles_insert_self ON public.student_profiles;
CREATE POLICY student_profiles_insert_self ON public.student_profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = public.current_student_id()
    AND campus_id = public.current_student_campus_id()
  );

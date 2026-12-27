-- Migration 018: Student Opportunities Board Extensions & Bookmarks
-- Repeatable and non-destructive.

ALTER TABLE public.placement_drives
  ADD COLUMN IF NOT EXISTS employment_type TEXT NOT NULL DEFAULT 'full_time',
  ADD COLUMN IF NOT EXISTS location TEXT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_placement_drives_employment_type'
  ) THEN
    ALTER TABLE public.placement_drives
      ADD CONSTRAINT chk_placement_drives_employment_type
      CHECK (employment_type IN ('internship', 'full_time', 'ppo_conversion'));
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.opportunity_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE CASCADE,
  drive_id UUID NOT NULL REFERENCES public.placement_drives(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_opportunity_bookmarks_student_drive UNIQUE (student_id, drive_id)
);

CREATE INDEX IF NOT EXISTS idx_opportunity_bookmarks_student
  ON public.opportunity_bookmarks (student_id, created_at DESC);

ALTER TABLE public.opportunity_bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS opportunity_bookmarks_select_self ON public.opportunity_bookmarks;
CREATE POLICY opportunity_bookmarks_select_self ON public.opportunity_bookmarks
  FOR SELECT TO authenticated
  USING (student_id = public.current_student_id());

DROP POLICY IF EXISTS opportunity_bookmarks_insert_self ON public.opportunity_bookmarks;
CREATE POLICY opportunity_bookmarks_insert_self ON public.opportunity_bookmarks
  FOR INSERT TO authenticated
  WITH CHECK (student_id = public.current_student_id());

DROP POLICY IF EXISTS opportunity_bookmarks_delete_self ON public.opportunity_bookmarks;
CREATE POLICY opportunity_bookmarks_delete_self ON public.opportunity_bookmarks
  FOR DELETE TO authenticated
  USING (student_id = public.current_student_id());

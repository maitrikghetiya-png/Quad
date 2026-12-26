-- Migration 014: Private Storage Buckets & Configurable Retention Controls
-- Repeatable and non-destructive.

-- 1. Configurable retention controls (no invented retention periods; NULL until institutionally approved)
CREATE TABLE IF NOT EXISTS public.document_retention_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL UNIQUE CHECK (category IN (
    'student_cv',
    'certificate',
    'academic_document',
    'placement_document',
    'case_evidence',
    'medical_evidence'
  )),
  bucket_name TEXT NOT NULL,
  retention_days INTEGER NULL CHECK (retention_days IS NULL OR retention_days > 0),
  policy_version_id UUID NULL REFERENCES public.policy_versions(id) ON DELETE SET NULL,
  notes TEXT NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_document_retention_policies_updated_at ON public.document_retention_policies;
CREATE TRIGGER trg_document_retention_policies_updated_at
  BEFORE UPDATE ON public.document_retention_policies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.document_retention_policies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS retention_policies_select_authenticated ON public.document_retention_policies;
CREATE POLICY retention_policies_select_authenticated ON public.document_retention_policies
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS retention_policies_manage_admin ON public.document_retention_policies;
CREATE POLICY retention_policies_manage_admin ON public.document_retention_policies
  FOR ALL TO authenticated
  USING (public.has_permission('admin.campuses.manage'))
  WITH CHECK (public.has_permission('admin.campuses.manage'));

-- Seed configurable category rows with NULL retention_days (pending institutional confirmation)
INSERT INTO public.document_retention_policies (category, bucket_name, retention_days, notes)
VALUES
  ('student_cv', 'student-cvs', NULL, 'Configurable; pending institutional retention approval'),
  ('certificate', 'student-certificates', NULL, 'Configurable; pending institutional retention approval'),
  ('academic_document', 'student-academic-docs', NULL, 'Configurable; pending institutional retention approval'),
  ('placement_document', 'placement-documents', NULL, 'Configurable; pending institutional retention approval'),
  ('case_evidence', 'governance-evidence', NULL, 'Restricted case evidence; separate from student documents')
ON CONFLICT (category) DO NOTHING;

-- 2. Provision private Supabase Storage buckets when storage schema is present (public = false)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'buckets') THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES
      ('student-cvs', 'student-cvs', false),
      ('student-certificates', 'student-certificates', false),
      ('student-academic-docs', 'student-academic-docs', false),
      ('placement-documents', 'placement-documents', false),
      ('governance-evidence', 'governance-evidence', false),
      ('student-imports', 'student-imports', false)
    ON CONFLICT (id) DO UPDATE SET public = false;
  END IF;
END
$$;

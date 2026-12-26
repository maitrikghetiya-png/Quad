-- Migration 013: Secure Student Excel/CSV Import Staging & Reconciliation
-- Repeatable and non-destructive.

-- 1. Extend import_jobs for column mapping, approval, file metadata, and reconciliation
ALTER TABLE public.import_jobs
  ADD COLUMN IF NOT EXISTS source_file_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS source_mime_type TEXT NULL,
  ADD COLUMN IF NOT EXISTS source_file_size_bytes BIGINT NULL,
  ADD COLUMN IF NOT EXISTS warning_rows INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS column_mapping JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS reconciliation_summary JSONB NULL,
  ADD COLUMN IF NOT EXISTS approved_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ NULL;

ALTER TABLE public.import_jobs
  DROP CONSTRAINT IF EXISTS import_jobs_status_check;

ALTER TABLE public.import_jobs
  ADD CONSTRAINT import_jobs_status_check
  CHECK (status IN ('uploaded', 'queued', 'validating', 'ready', 'approved', 'importing', 'completed', 'completed_with_errors', 'failed', 'rejected'));

-- 2. Extend import_rows for mapped payloads, severity, and row-level rejection/reconciliation
ALTER TABLE public.import_rows
  ADD COLUMN IF NOT EXISTS mapped_payload JSONB NULL,
  ADD COLUMN IF NOT EXISTS validation_severity TEXT NOT NULL DEFAULT 'valid',
  ADD COLUMN IF NOT EXISTS reconciliation_action TEXT NULL,
  ADD COLUMN IF NOT EXISTS rejected_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_import_rows_severity'
  ) THEN
    ALTER TABLE public.import_rows
      ADD CONSTRAINT chk_import_rows_severity
      CHECK (validation_severity IN ('valid', 'warning', 'error'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_import_rows_reconciliation'
  ) THEN
    ALTER TABLE public.import_rows
      ADD CONSTRAINT chk_import_rows_reconciliation
      CHECK (reconciliation_action IS NULL OR reconciliation_action IN ('create', 'update', 'skip', 'reject'));
  END IF;
END
$$;

-- 3. Staff-only RLS policies for import staging tables
DROP POLICY IF EXISTS import_jobs_insert_staff ON public.import_jobs;
CREATE POLICY import_jobs_insert_staff ON public.import_jobs
  FOR INSERT TO authenticated
  WITH CHECK (
    initiated_by = auth.uid()
    AND (
      public.has_permission('students.verify', campus_id)
      OR public.has_permission('admin.campuses.manage', campus_id)
    )
  );

DROP POLICY IF EXISTS import_jobs_update_staff ON public.import_jobs;
CREATE POLICY import_jobs_update_staff ON public.import_jobs
  FOR UPDATE TO authenticated
  USING (
    public.has_permission('students.verify', campus_id)
    OR public.has_permission('admin.campuses.manage', campus_id)
  )
  WITH CHECK (
    public.has_permission('students.verify', campus_id)
    OR public.has_permission('admin.campuses.manage', campus_id)
  );

DROP POLICY IF EXISTS import_rows_manage_staff ON public.import_rows;
CREATE POLICY import_rows_manage_staff ON public.import_rows
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.import_jobs ij
      WHERE ij.id = import_rows.import_job_id
        AND (
          public.has_permission('students.verify', ij.campus_id)
          OR public.has_permission('admin.campuses.manage', ij.campus_id)
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.import_jobs ij
      WHERE ij.id = import_rows.import_job_id
        AND (
          public.has_permission('students.verify', ij.campus_id)
          OR public.has_permission('admin.campuses.manage', ij.campus_id)
        )
    )
  );

DROP POLICY IF EXISTS import_validation_errors_manage_staff ON public.import_validation_errors;
CREATE POLICY import_validation_errors_manage_staff ON public.import_validation_errors
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.import_jobs ij
      WHERE ij.id = import_validation_errors.import_job_id
        AND (
          public.has_permission('students.verify', ij.campus_id)
          OR public.has_permission('admin.campuses.manage', ij.campus_id)
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.import_jobs ij
      WHERE ij.id = import_validation_errors.import_job_id
        AND (
          public.has_permission('students.verify', ij.campus_id)
          OR public.has_permission('admin.campuses.manage', ij.campus_id)
        )
    )
  );

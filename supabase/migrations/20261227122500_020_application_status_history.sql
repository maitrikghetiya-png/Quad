-- Migration 020: Append-Only Application Status History
-- Preserves full status timeline for every student application.
-- Repeatable and non-destructive.

CREATE TABLE IF NOT EXISTS public.application_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  previous_status TEXT NULL,
  new_status TEXT NOT NULL,
  changed_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ash_application_changed
  ON public.application_status_history (application_id, changed_at ASC);

CREATE OR REPLACE FUNCTION public.record_application_status_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.application_status_history (
      application_id,
      student_id,
      campus_id,
      previous_status,
      new_status,
      changed_by
    )
    VALUES (
      NEW.id,
      NEW.student_id,
      NEW.campus_id,
      NULL,
      NEW.status,
      COALESCE(auth.uid(), NEW.updated_by)
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.application_status_history (
      application_id,
      student_id,
      campus_id,
      previous_status,
      new_status,
      changed_by
    )
    VALUES (
      NEW.id,
      NEW.student_id,
      NEW.campus_id,
      OLD.status,
      NEW.status,
      COALESCE(auth.uid(), NEW.updated_by)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_applications_status_history ON public.applications;
CREATE TRIGGER trg_applications_status_history
  AFTER INSERT OR UPDATE OF status ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.record_application_status_history();

DROP TRIGGER IF EXISTS trg_ash_immutable ON public.application_status_history;
CREATE TRIGGER trg_ash_immutable
  BEFORE UPDATE OR DELETE ON public.application_status_history
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ash_select ON public.application_status_history;
CREATE POLICY ash_select ON public.application_status_history
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('applications.manage', campus_id)
  );

-- Migration 012: Student Registry Backend Hardening & Verification History
-- Repeatable and non-destructive.

-- 1. Support pending, verified, rejected, and inactive verification states cleanly
ALTER TABLE public.student_registry
  DROP CONSTRAINT IF EXISTS chk_student_registry_verification_status;

UPDATE public.student_registry
SET verification_status = 'pending'
WHERE verification_status IN ('unverified', 'pending_review');

ALTER TABLE public.student_registry
  ALTER COLUMN verification_status SET DEFAULT 'pending';

ALTER TABLE public.student_registry
  ADD CONSTRAINT chk_student_registry_verification_status
  CHECK (verification_status IN ('pending', 'verified', 'rejected', 'inactive'));

-- 2. Prevent case-insensitive duplicate student identities per campus
CREATE UNIQUE INDEX IF NOT EXISTS uq_student_registry_campus_roll_lower
  ON public.student_registry (campus_id, lower(roll_number));

CREATE UNIQUE INDEX IF NOT EXISTS uq_student_registry_campus_email_lower
  ON public.student_registry (campus_id, lower(official_email));

-- 3. Verification action history (immutable record of verification & correction actions)
CREATE TABLE IF NOT EXISTS public.student_registry_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  action TEXT NOT NULL CHECK (action IN ('created', 'verified', 'rejected', 'deactivated', 'reactivated', 'corrected')),
  previous_status TEXT NULL,
  new_status TEXT NOT NULL CHECK (new_status IN ('pending', 'verified', 'rejected', 'inactive')),
  changed_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT NULL,
  acted_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  acted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_srv_student_acted
  ON public.student_registry_verifications (student_id, acted_at DESC);
CREATE INDEX IF NOT EXISTS idx_srv_campus_acted
  ON public.student_registry_verifications (campus_id, acted_at DESC);

DROP TRIGGER IF EXISTS trg_srv_immutable ON public.student_registry_verifications;
CREATE TRIGGER trg_srv_immutable
  BEFORE UPDATE OR DELETE ON public.student_registry_verifications
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

ALTER TABLE public.student_registry_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS srv_select ON public.student_registry_verifications;
CREATE POLICY srv_select ON public.student_registry_verifications
  FOR SELECT TO authenticated
  USING (
    student_id = public.current_student_id()
    OR public.has_permission('students.read', campus_id)
  );

DROP POLICY IF EXISTS srv_insert_staff ON public.student_registry_verifications;
CREATE POLICY srv_insert_staff ON public.student_registry_verifications
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('students.verify', campus_id));

-- Allow authorized staff to insert into student_registry within their campus
DROP POLICY IF EXISTS student_registry_insert_staff ON public.student_registry;
CREATE POLICY student_registry_insert_staff ON public.student_registry
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('students.verify', campus_id));

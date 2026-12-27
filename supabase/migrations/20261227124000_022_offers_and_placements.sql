-- Migration 022: Student Offers & Placements Extensions
-- Separates fixed & variable compensation, tracks verbal vs. staff-verified outcomes,
-- and enables scoped student off-campus declarations & offer responses under RLS.

ALTER TABLE public.offers
  ADD COLUMN IF NOT EXISTS offer_type TEXT NOT NULL DEFAULT 'final_placement',
  ADD COLUMN IF NOT EXISTS role_title TEXT NULL,
  ADD COLUMN IF NOT EXISTS declared_company_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS variable_ctc_inr NUMERIC(14, 2) NULL,
  ADD COLUMN IF NOT EXISTS is_verbal_only BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS outcome_verification_status TEXT NOT NULL DEFAULT 'pending_verification',
  ADD COLUMN IF NOT EXISTS verified_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS joining_date DATE NULL,
  ADD COLUMN IF NOT EXISTS joining_location TEXT NULL,
  ADD COLUMN IF NOT EXISTS declaration_deadline TIMESTAMPTZ NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_offers_offer_type'
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT chk_offers_offer_type
      CHECK (offer_type IN ('internship', 'ppo', 'final_placement', 'off_campus'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_offers_variable_ctc'
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT chk_offers_variable_ctc
      CHECK (variable_ctc_inr IS NULL OR variable_ctc_inr >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_offers_outcome_verification'
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT chk_offers_outcome_verification
      CHECK (outcome_verification_status IN ('unconfirmed', 'pending_verification', 'verified', 'rejected'));
  END IF;
END
$$;

-- Students can declare off-campus offers only (never self-verify)
DROP POLICY IF EXISTS offers_insert_self_offcampus ON public.offers;
CREATE POLICY offers_insert_self_offcampus ON public.offers
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = public.current_student_id()
    AND campus_id = public.current_student_campus_id()
    AND offer_source = 'off_campus'
    AND offer_type = 'off_campus'
    AND verified_by IS NULL
    AND verified_at IS NULL
    AND outcome_verification_status IN ('unconfirmed', 'pending_verification')
  );

-- Students can only accept/decline their own pending non-verbal offers
DROP POLICY IF EXISTS offers_update_self_decision ON public.offers;
CREATE POLICY offers_update_self_decision ON public.offers
  FOR UPDATE TO authenticated
  USING (
    student_id = public.current_student_id()
    AND offer_status = 'pending'
    AND is_verbal_only = false
  )
  WITH CHECK (
    student_id = public.current_student_id()
    AND offer_status IN ('accepted', 'declined')
    AND verified_by IS NULL
    AND verified_at IS NULL
  );

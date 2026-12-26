-- Migration 005: Companies, Contacts, Placement Drives, Applications, Interviews, and Offers

CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  legal_name TEXT NULL,
  website_url TEXT NULL,
  industry TEXT NULL,
  hq_location TEXT NULL,
  partnership_status TEXT NOT NULL DEFAULT 'prospect' CHECK (partnership_status IN ('prospect', 'active', 'paused', 'archived')),
  account_owner_id UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  internal_crm_notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.company_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NULL,
  designation TEXT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT uq_company_contacts_company_email UNIQUE (company_id, email)
);

CREATE TABLE IF NOT EXISTS public.placement_drives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  campus_id UUID NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  academic_term_id UUID NULL REFERENCES public.academic_terms(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  drive_tier public.drive_tier NOT NULL,
  opportunity_category public.opportunity_category NOT NULL,
  role_title TEXT NOT NULL,
  fixed_ctc_inr NUMERIC(14, 2) NULL CHECK (fixed_ctc_inr IS NULL OR fixed_ctc_inr >= 0),
  eligibility_criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
  application_deadline TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.drive_target_campuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drive_id UUID NOT NULL REFERENCES public.placement_drives(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  local_coordinator_id UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_drive_target_campuses_pair UNIQUE (drive_id, campus_id)
);

CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drive_id UUID NOT NULL REFERENCES public.placement_drives(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'shortlisted', 'in_interview', 'offered', 'rejected', 'withdrawn')),
  cv_storage_key_snapshot TEXT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  withdrawn_at TIMESTAMPTZ NULL,
  withdrawal_reason TEXT NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_applications_drive_student UNIQUE (drive_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  drive_id UUID NOT NULL REFERENCES public.placement_drives(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  round_number INTEGER NOT NULL CHECK (round_number >= 1),
  round_name TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('in_person', 'virtual', 'hybrid')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NULL,
  location_or_meeting_ref TEXT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'no_show', 'rescheduled', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_interviews_window CHECK (ends_at IS NULL OR ends_at > scheduled_at)
);

CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NULL UNIQUE REFERENCES public.applications(id) ON DELETE SET NULL,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  company_id UUID NULL REFERENCES public.companies(id) ON DELETE SET NULL,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  offer_source TEXT NOT NULL CHECK (offer_source IN ('campus_drive', 'ppo', 'off_campus')),
  drive_tier public.drive_tier NULL,
  fixed_ctc_inr NUMERIC(14, 2) NULL CHECK (fixed_ctc_inr IS NULL OR fixed_ctc_inr >= 0),
  offer_status TEXT NOT NULL DEFAULT 'pending' CHECK (offer_status IN ('pending', 'accepted', 'declined', 'revoked', 'expired')),
  issued_at TIMESTAMPTZ NOT NULL,
  decision_deadline TIMESTAMPTZ NULL,
  responded_at TIMESTAMPTZ NULL,
  is_upgrade_offer BOOLEAN NOT NULL DEFAULT false,
  offer_letter_storage_key TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_companies_status ON public.companies (partnership_status);
CREATE INDEX IF NOT EXISTS idx_companies_name ON public.companies (name);
CREATE INDEX IF NOT EXISTS idx_company_contacts_company_active ON public.company_contacts (company_id, is_active);
CREATE INDEX IF NOT EXISTS idx_placement_drives_status_deadline ON public.placement_drives (status, application_deadline);
CREATE INDEX IF NOT EXISTS idx_placement_drives_company ON public.placement_drives (company_id);
CREATE INDEX IF NOT EXISTS idx_placement_drives_campus_status ON public.placement_drives (campus_id, status);
CREATE INDEX IF NOT EXISTS idx_drive_target_campuses_campus ON public.drive_target_campuses (campus_id, drive_id);
CREATE INDEX IF NOT EXISTS idx_applications_campus_drive_status ON public.applications (campus_id, drive_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_student_submitted ON public.applications (student_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_interviews_campus_scheduled ON public.interviews (campus_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_interviews_application_round ON public.interviews (application_id, round_number);
CREATE INDEX IF NOT EXISTS idx_interviews_student_scheduled ON public.interviews (student_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_offers_campus_status ON public.offers (campus_id, offer_status);
CREATE INDEX IF NOT EXISTS idx_offers_student_issued ON public.offers (student_id, issued_at DESC);

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_company_contacts_updated_at ON public.company_contacts;
CREATE TRIGGER trg_company_contacts_updated_at BEFORE UPDATE ON public.company_contacts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_placement_drives_updated_at ON public.placement_drives;
CREATE TRIGGER trg_placement_drives_updated_at BEFORE UPDATE ON public.placement_drives FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_interviews_updated_at ON public.interviews;
CREATE TRIGGER trg_interviews_updated_at BEFORE UPDATE ON public.interviews FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_offers_updated_at ON public.offers;
CREATE TRIGGER trg_offers_updated_at BEFORE UPDATE ON public.offers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_drives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_target_campuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;

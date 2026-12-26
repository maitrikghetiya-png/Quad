-- Migration 002: Campuses, Programmes, Batches, Academic Terms, and Campus Schedules
-- Multi-campus foundation serving Bengaluru, Patna, Mangalore, and future campuses.

CREATE TABLE IF NOT EXISTS public.campuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code public.campus_code NOT NULL UNIQUE,
  name TEXT NOT NULL,
  rollout_status public.campus_rollout_status NOT NULL DEFAULT 'planned',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL,
  updated_by UUID NULL
);

CREATE TABLE IF NOT EXISTS public.programmes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  degree_level TEXT NOT NULL,
  duration_years SMALLINT NOT NULL CHECK (duration_years > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL,
  updated_by UUID NULL,
  CONSTRAINT uq_programmes_campus_code UNIQUE (campus_id, code)
);

CREATE TABLE IF NOT EXISTS public.batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  programme_id UUID NOT NULL REFERENCES public.programmes(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  intake_year SMALLINT NOT NULL,
  graduation_year SMALLINT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL,
  updated_by UUID NULL,
  CONSTRAINT chk_batches_years CHECK (graduation_year >= intake_year),
  CONSTRAINT uq_batches_campus_programme_code UNIQUE (campus_id, programme_id, code)
);

CREATE TABLE IF NOT EXISTS public.academic_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  batch_id UUID NULL REFERENCES public.batches(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  term_number SMALLINT NOT NULL CHECK (term_number > 0),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL,
  updated_by UUID NULL,
  CONSTRAINT chk_academic_terms_dates CHECK (end_date > start_date)
);

CREATE TABLE IF NOT EXISTS public.campus_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  academic_term_id UUID NULL REFERENCES public.academic_terms(id) ON DELETE SET NULL,
  schedule_type TEXT NOT NULL,
  title TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  display_timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL,
  updated_by UUID NULL,
  CONSTRAINT chk_campus_schedules_window CHECK (ends_at > starts_at)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_programmes_campus_active ON public.programmes (campus_id, is_active);
CREATE INDEX IF NOT EXISTS idx_batches_campus_programme ON public.batches (campus_id, programme_id);
CREATE INDEX IF NOT EXISTS idx_batches_campus_grad_year ON public.batches (campus_id, graduation_year);
CREATE INDEX IF NOT EXISTS idx_academic_terms_campus_current ON public.academic_terms (campus_id, is_current);
CREATE INDEX IF NOT EXISTS idx_academic_terms_campus_dates ON public.academic_terms (campus_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_campus_schedules_campus_starts ON public.campus_schedules (campus_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_campus_schedules_term ON public.campus_schedules (academic_term_id);

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_campuses_updated_at ON public.campuses;
CREATE TRIGGER trg_campuses_updated_at BEFORE UPDATE ON public.campuses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_programmes_updated_at ON public.programmes;
CREATE TRIGGER trg_programmes_updated_at BEFORE UPDATE ON public.programmes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_batches_updated_at ON public.batches;
CREATE TRIGGER trg_batches_updated_at BEFORE UPDATE ON public.batches FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_academic_terms_updated_at ON public.academic_terms;
CREATE TRIGGER trg_academic_terms_updated_at BEFORE UPDATE ON public.academic_terms FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_campus_schedules_updated_at ON public.campus_schedules;
CREATE TRIGGER trg_campus_schedules_updated_at BEFORE UPDATE ON public.campus_schedules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS (deny-all default until explicit policies are applied)
ALTER TABLE public.campuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_schedules ENABLE ROW LEVEL SECURITY;

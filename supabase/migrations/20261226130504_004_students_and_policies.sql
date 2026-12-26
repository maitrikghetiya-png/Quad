-- Migration 004: Student Registry, Student Profiles, Documents, and Global Policy Versions

CREATE TABLE IF NOT EXISTS public.student_registry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  programme_id UUID NOT NULL REFERENCES public.programmes(id) ON DELETE RESTRICT,
  batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE RESTRICT,
  user_id UUID NULL UNIQUE REFERENCES public.users(id) ON DELETE SET NULL,
  roll_number TEXT NOT NULL,
  official_email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  enrollment_status TEXT NOT NULL DEFAULT 'enrolled' CHECK (enrollment_status IN ('enrolled', 'on_leave', 'graduated', 'withdrawn')),
  academic_standing TEXT NOT NULL DEFAULT 'good',
  cgpa_verified NUMERIC(4, 2) NULL CHECK (cgpa_verified IS NULL OR (cgpa_verified >= 0 AND cgpa_verified <= 10)),
  active_backlogs_count INTEGER NOT NULL DEFAULT 0 CHECK (active_backlogs_count >= 0),
  is_final_year BOOLEAN NOT NULL DEFAULT false,
  is_placement_eligible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT uq_student_registry_campus_roll UNIQUE (campus_id, roll_number),
  CONSTRAINT uq_student_registry_campus_email UNIQUE (campus_id, official_email)
);

CREATE TABLE IF NOT EXISTS public.student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES public.student_registry(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  preferred_name TEXT NULL,
  bio TEXT NULL,
  linkedin_url TEXT NULL,
  github_url TEXT NULL,
  portfolio_url TEXT NULL,
  skills_summary JSONB NOT NULL DEFAULT '[]'::jsonb,
  public_showcase_consent BOOLEAN NOT NULL DEFAULT false,
  guardian_disclosure_consent BOOLEAN NOT NULL DEFAULT false,
  is_minor BOOLEAN NOT NULL DEFAULT false,
  active_cv_storage_key TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.student_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  document_type TEXT NOT NULL,
  storage_bucket TEXT NOT NULL,
  storage_object_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.policy_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_code TEXT NOT NULL,
  version_label TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NULL,
  document_storage_key TEXT NULL,
  effective_from TIMESTAMPTZ NOT NULL,
  effective_until TIMESTAMPTZ NULL,
  is_active BOOLEAN NOT NULL DEFAULT false,
  published_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_policy_versions_dates CHECK (effective_until IS NULL OR effective_until > effective_from),
  CONSTRAINT uq_policy_versions_code_label UNIQUE (policy_code, version_label)
);

CREATE TABLE IF NOT EXISTS public.policy_acknowledgements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_version_id UUID NOT NULL REFERENCES public.policy_versions(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  guardian_disclosure_consented BOOLEAN NULL,
  ip_hash TEXT NULL,
  user_agent_summary TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_policy_ack_version_user UNIQUE (policy_version_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_student_registry_campus_batch ON public.student_registry (campus_id, batch_id);
CREATE INDEX IF NOT EXISTS idx_student_registry_campus_eligible ON public.student_registry (campus_id, is_placement_eligible);
CREATE INDEX IF NOT EXISTS idx_student_profiles_campus_student ON public.student_profiles (campus_id, student_id);
CREATE INDEX IF NOT EXISTS idx_student_documents_student_type ON public.student_documents (student_id, document_type);
CREATE INDEX IF NOT EXISTS idx_student_documents_campus_status ON public.student_documents (campus_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_policy_versions_code_active ON public.policy_versions (policy_code, is_active);
CREATE INDEX IF NOT EXISTS idx_policy_versions_effective_from ON public.policy_versions (effective_from DESC);
CREATE INDEX IF NOT EXISTS idx_policy_ack_user_time ON public.policy_acknowledgements (user_id, acknowledged_at DESC);
CREATE INDEX IF NOT EXISTS idx_policy_ack_campus_version ON public.policy_acknowledgements (campus_id, policy_version_id);

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_student_registry_updated_at ON public.student_registry;
CREATE TRIGGER trg_student_registry_updated_at BEFORE UPDATE ON public.student_registry FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON public.student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at BEFORE UPDATE ON public.student_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_documents_updated_at ON public.student_documents;
CREATE TRIGGER trg_student_documents_updated_at BEFORE UPDATE ON public.student_documents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_policy_versions_updated_at ON public.policy_versions;
CREATE TRIGGER trg_policy_versions_updated_at BEFORE UPDATE ON public.policy_versions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.student_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy_acknowledgements ENABLE ROW LEVEL SECURITY;

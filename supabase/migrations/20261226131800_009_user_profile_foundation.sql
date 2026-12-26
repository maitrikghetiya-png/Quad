-- Migration 009: User Profile Foundation (Student & Staff Profiles + Institutional Change Requests)
-- Repeatable and non-destructive.

-- 1. Extend student_registry with academic_year and institutional verification status
ALTER TABLE public.student_registry
  ADD COLUMN IF NOT EXISTS academic_year SMALLINT NULL,
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verified_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_student_registry_academic_year'
  ) THEN
    ALTER TABLE public.student_registry
      ADD CONSTRAINT chk_student_registry_academic_year
      CHECK (academic_year IS NULL OR (academic_year >= 1 AND academic_year <= 6));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_student_registry_verification_status'
  ) THEN
    ALTER TABLE public.student_registry
      ADD CONSTRAINT chk_student_registry_verification_status
      CHECK (verification_status IN ('unverified', 'pending_review', 'verified', 'rejected'));
  END IF;
END
$$;

-- 2. Extend student_profiles with permitted personal contact info and completion tracking
ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS contact_phone TEXT NULL,
  ADD COLUMN IF NOT EXISTS alternate_email TEXT NULL,
  ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT NULL,
  ADD COLUMN IF NOT EXISTS profile_completion_status TEXT NOT NULL DEFAULT 'incomplete',
  ADD COLUMN IF NOT EXISTS profile_completion_percentage SMALLINT NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_student_profiles_completion_status'
  ) THEN
    ALTER TABLE public.student_profiles
      ADD CONSTRAINT chk_student_profiles_completion_status
      CHECK (profile_completion_status IN ('incomplete', 'in_progress', 'complete'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_student_profiles_completion_pct'
  ) THEN
    ALTER TABLE public.student_profiles
      ADD CONSTRAINT chk_student_profiles_completion_pct
      CHECK (profile_completion_percentage >= 0 AND profile_completion_percentage <= 100);
  END IF;
END
$$;

-- 3. Staff profiles supporting Placement Staff, Faculty, and Administrative Staff
CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  campus_id UUID NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  staff_category TEXT NOT NULL CHECK (staff_category IN ('placement_staff', 'faculty', 'administrative_staff')),
  employee_code TEXT NULL,
  designation TEXT NULL,
  department TEXT NULL,
  office_location TEXT NULL,
  work_phone TEXT NULL,
  bio TEXT NULL,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending_review', 'verified', 'rejected')),
  verified_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ NULL,
  is_public_directory_visible BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL
);

-- 4. Institutional identity change requests (requires authorized staff approval)
CREATE TABLE IF NOT EXISTS public.profile_change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  target_profile_type TEXT NOT NULL CHECK (target_profile_type IN ('student', 'staff')),
  requested_changes JSONB NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  review_notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_student_registry_verification ON public.student_registry (campus_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_campus_category ON public.staff_profiles (campus_id, staff_category);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_verification ON public.staff_profiles (verification_status);
CREATE INDEX IF NOT EXISTS idx_profile_change_requests_campus_status ON public.profile_change_requests (campus_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profile_change_requests_user ON public.profile_change_requests (user_id, created_at DESC);

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_staff_profiles_updated_at ON public.staff_profiles;
CREATE TRIGGER trg_staff_profiles_updated_at BEFORE UPDATE ON public.staff_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profile_change_requests_updated_at ON public.profile_change_requests;
CREATE TRIGGER trg_profile_change_requests_updated_at BEFORE UPDATE ON public.profile_change_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_change_requests ENABLE ROW LEVEL SECURITY;

-- Migration 006: Events, Attendance, Disputes, and Append-Only Trust Ledger

CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  academic_term_id UUID NULL REFERENCES public.academic_terms(id) ON DELETE SET NULL,
  drive_id UUID NULL REFERENCES public.placement_drives(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  opening_check_window_minutes INTEGER NULL CHECK (opening_check_window_minutes IS NULL OR opening_check_window_minutes >= 0),
  closing_check_window_minutes INTEGER NULL CHECK (closing_check_window_minutes IS NULL OR closing_check_window_minutes >= 0),
  is_mandatory BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_events_window CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  status public.attendance_status NOT NULL,
  opening_checked_at TIMESTAMPTZ NULL,
  closing_checked_at TIMESTAMPTZ NULL,
  grace_pass_applied BOOLEAN NOT NULL DEFAULT false,
  marked_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_attendance_records_event_student UNIQUE (event_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.attendance_disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_record_id UUID NOT NULL REFERENCES public.attendance_records(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  reason_category TEXT NOT NULL,
  student_explanation TEXT NOT NULL,
  evidence_storage_key TEXT NULL,
  evidence_is_medical BOOLEAN NOT NULL DEFAULT false,
  evidence_delete_after TIMESTAMPTZ NULL,
  evidence_deleted_at TIMESTAMPTZ NULL,
  verification_note TEXT NULL,
  verified_at TIMESTAMPTZ NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected')),
  reviewed_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  resolution_notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trust_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  current_score NUMERIC(6, 2) NOT NULL,
  standing public.trust_standing NOT NULL,
  last_ledger_entry_id UUID NULL,
  last_calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trust_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trust_account_id UUID NOT NULL REFERENCES public.trust_accounts(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  sequence_number BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('initial_grant', 'reward', 'deduction', 'recovery', 'appellate_adjustment', 'rollover', 'correction')),
  points_delta NUMERIC(6, 2) NOT NULL,
  balance_after NUMERIC(6, 2) NOT NULL,
  reference_entity_type TEXT NULL,
  reference_entity_id UUID NULL,
  policy_version_id UUID NULL REFERENCES public.policy_versions(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  actor_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  actor_role public.user_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trust_statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trust_account_id UUID NOT NULL REFERENCES public.trust_accounts(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  statement_period_start DATE NOT NULL,
  statement_period_end DATE NOT NULL,
  opening_balance NUMERIC(6, 2) NOT NULL,
  closing_balance NUMERIC(6, 2) NOT NULL,
  standing_at_close public.trust_standing NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_trust_statements_period CHECK (statement_period_end >= statement_period_start),
  CONSTRAINT uq_trust_statements_account_period UNIQUE (trust_account_id, statement_period_start, statement_period_end)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_events_campus_starts ON public.events (campus_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_events_drive ON public.events (drive_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_campus_event_status ON public.attendance_records (campus_id, event_id, status);
CREATE INDEX IF NOT EXISTS idx_attendance_records_student_created ON public.attendance_records (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_disputes_campus_status ON public.attendance_disputes (campus_id, status);
CREATE INDEX IF NOT EXISTS idx_attendance_disputes_student_created ON public.attendance_disputes (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_disputes_medical_cleanup ON public.attendance_disputes (evidence_delete_after) WHERE evidence_deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_trust_accounts_campus_standing ON public.trust_accounts (campus_id, standing);
CREATE INDEX IF NOT EXISTS idx_trust_transactions_account_seq ON public.trust_transactions (trust_account_id, sequence_number DESC);
CREATE INDEX IF NOT EXISTS idx_trust_transactions_student_created ON public.trust_transactions (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trust_transactions_campus_created ON public.trust_transactions (campus_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trust_statements_student_end ON public.trust_statements (student_id, statement_period_end DESC);

-- updated_at triggers for mutable tables
DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_attendance_records_updated_at ON public.attendance_records;
CREATE TRIGGER trg_attendance_records_updated_at BEFORE UPDATE ON public.attendance_records FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_attendance_disputes_updated_at ON public.attendance_disputes;
CREATE TRIGGER trg_attendance_disputes_updated_at BEFORE UPDATE ON public.attendance_disputes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_trust_accounts_updated_at ON public.trust_accounts;
CREATE TRIGGER trg_trust_accounts_updated_at BEFORE UPDATE ON public.trust_accounts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Append-only enforcement on trust_transactions
DROP TRIGGER IF EXISTS trg_trust_transactions_immutable ON public.trust_transactions;
CREATE TRIGGER trg_trust_transactions_immutable
  BEFORE UPDATE OR DELETE ON public.trust_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

-- Enable RLS
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_statements ENABLE ROW LEVEL SECURITY;

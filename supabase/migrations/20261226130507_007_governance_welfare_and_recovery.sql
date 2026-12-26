-- Migration 007: Governance (Incidents, Cases, Notices, Responses, Evidence, Decisions, Appeals),
-- Welfare Check-ins, Recovery Plans, and Pause Periods

CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  subject_student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  reported_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  incident_source TEXT NOT NULL,
  category TEXT NOT NULL,
  severity_classification TEXT NOT NULL,
  summary TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'triaged', 'escalated_to_case', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conduct_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  incident_id UUID NULL REFERENCES public.incidents(id) ON DELETE SET NULL,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  case_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'notice_issued', 'awaiting_response', 'hearing_scheduled', 'decided', 'appealed', 'closed')),
  assigned_panel_lead_id UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.conduct_cases(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  notice_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  issued_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  response_deadline TIMESTAMPTZ NULL,
  acknowledged_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.case_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id UUID NOT NULL REFERENCES public.notices(id) ON DELETE CASCADE,
  case_id UUID NOT NULL REFERENCES public.conduct_cases(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  response_text TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.case_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.conduct_cases(id) ON DELETE CASCADE,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  submitted_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  evidence_type TEXT NOT NULL,
  storage_bucket TEXT NOT NULL,
  storage_object_key TEXT NOT NULL UNIQUE,
  is_medical_or_sensitive BOOLEAN NOT NULL DEFAULT false,
  verification_note TEXT NULL,
  verified_at TIMESTAMPTZ NULL,
  deletion_scheduled_at TIMESTAMPTZ NULL,
  deleted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.case_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.conduct_cases(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  verdict TEXT NOT NULL,
  rationale TEXT NOT NULL,
  trust_impact_ledger_id UUID NULL REFERENCES public.trust_transactions(id) ON DELETE SET NULL,
  decided_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_final BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.appeals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  decision_id UUID NOT NULL REFERENCES public.case_decisions(id) ON DELETE RESTRICT,
  case_id UUID NOT NULL REFERENCES public.conduct_cases(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  grounds TEXT NOT NULL,
  supporting_storage_key TEXT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assigned_committee_member_id UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  appellate_outcome TEXT NULL CHECK (appellate_outcome IS NULL OR appellate_outcome IN ('upheld', 'modified', 'overturned', 'remanded')),
  appellate_rationale TEXT NULL,
  adjudicated_by UUID NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  adjudicated_at TIMESTAMPTZ NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'adjudicated', 'withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enforce independent appellate review: original decision maker cannot adjudicate the appeal
CREATE OR REPLACE FUNCTION public.enforce_independent_appeal_adjudication()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_original_decider UUID;
BEGIN
  IF NEW.adjudicated_by IS NOT NULL THEN
    SELECT decided_by INTO v_original_decider
    FROM public.case_decisions
    WHERE id = NEW.decision_id;

    IF v_original_decider IS NOT NULL AND NEW.adjudicated_by = v_original_decider THEN
      RAISE EXCEPTION 'Independent appeals rule violation: original decision maker cannot adjudicate the appeal.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_appeals_independent_adjudication ON public.appeals;
CREATE TRIGGER trg_appeals_independent_adjudication
  BEFORE INSERT OR UPDATE OF adjudicated_by ON public.appeals
  FOR EACH ROW EXECUTE FUNCTION public.enforce_independent_appeal_adjudication();

CREATE TABLE IF NOT EXISTS public.welfare_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  handled_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  is_confidential BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recovery_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  trust_account_id UUID NOT NULL REFERENCES public.trust_accounts(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  case_decision_id UUID NULL REFERENCES public.case_decisions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'failed', 'cancelled')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NULL,
  assigned_mentor_id UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  completed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_recovery_plans_window CHECK (ends_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.pause_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.student_registry(id) ON DELETE RESTRICT,
  campus_id UUID NOT NULL REFERENCES public.campuses(id) ON DELETE RESTRICT,
  pause_type TEXT NOT NULL CHECK (pause_type IN ('academic_break', 'medical_leave', 'placement_pause', 'conduct_suspension')),
  reason TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NULL,
  approved_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_pause_periods_window CHECK (ends_at IS NULL OR ends_at > starts_at)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_incidents_campus_status ON public.incidents (campus_id, status);
CREATE INDEX IF NOT EXISTS idx_incidents_student_occurred ON public.incidents (subject_student_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_conduct_cases_campus_status ON public.conduct_cases (campus_id, status);
CREATE INDEX IF NOT EXISTS idx_conduct_cases_student_opened ON public.conduct_cases (student_id, opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_notices_case_issued ON public.notices (case_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_notices_student_issued ON public.notices (student_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_case_responses_notice ON public.case_responses (notice_id);
CREATE INDEX IF NOT EXISTS idx_case_responses_case ON public.case_responses (case_id);
CREATE INDEX IF NOT EXISTS idx_case_evidence_case ON public.case_evidence (case_id);
CREATE INDEX IF NOT EXISTS idx_case_evidence_deletion ON public.case_evidence (deletion_scheduled_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_case_decisions_case_decided ON public.case_decisions (case_id, decided_at DESC);
CREATE INDEX IF NOT EXISTS idx_case_decisions_student ON public.case_decisions (student_id);
CREATE INDEX IF NOT EXISTS idx_appeals_campus_status ON public.appeals (campus_id, status);
CREATE INDEX IF NOT EXISTS idx_appeals_decision ON public.appeals (decision_id);
CREATE INDEX IF NOT EXISTS idx_appeals_student ON public.appeals (student_id);
CREATE INDEX IF NOT EXISTS idx_welfare_checkins_campus_status ON public.welfare_checkins (campus_id, status);
CREATE INDEX IF NOT EXISTS idx_welfare_checkins_student_created ON public.welfare_checkins (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recovery_plans_campus_status ON public.recovery_plans (campus_id, status);
CREATE INDEX IF NOT EXISTS idx_recovery_plans_student_status ON public.recovery_plans (student_id, status);
CREATE INDEX IF NOT EXISTS idx_pause_periods_campus_status ON public.pause_periods (campus_id, status, starts_at);
CREATE INDEX IF NOT EXISTS idx_pause_periods_student_status ON public.pause_periods (student_id, status);

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_incidents_updated_at ON public.incidents;
CREATE TRIGGER trg_incidents_updated_at BEFORE UPDATE ON public.incidents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_conduct_cases_updated_at ON public.conduct_cases;
CREATE TRIGGER trg_conduct_cases_updated_at BEFORE UPDATE ON public.conduct_cases FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_notices_updated_at ON public.notices;
CREATE TRIGGER trg_notices_updated_at BEFORE UPDATE ON public.notices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_case_responses_updated_at ON public.case_responses;
CREATE TRIGGER trg_case_responses_updated_at BEFORE UPDATE ON public.case_responses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_case_evidence_updated_at ON public.case_evidence;
CREATE TRIGGER trg_case_evidence_updated_at BEFORE UPDATE ON public.case_evidence FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_case_decisions_updated_at ON public.case_decisions;
CREATE TRIGGER trg_case_decisions_updated_at BEFORE UPDATE ON public.case_decisions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_appeals_updated_at ON public.appeals;
CREATE TRIGGER trg_appeals_updated_at BEFORE UPDATE ON public.appeals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_welfare_checkins_updated_at ON public.welfare_checkins;
CREATE TRIGGER trg_welfare_checkins_updated_at BEFORE UPDATE ON public.welfare_checkins FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_recovery_plans_updated_at ON public.recovery_plans;
CREATE TRIGGER trg_recovery_plans_updated_at BEFORE UPDATE ON public.recovery_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pause_periods_updated_at ON public.pause_periods;
CREATE TRIGGER trg_pause_periods_updated_at BEFORE UPDATE ON public.pause_periods FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conduct_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.welfare_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pause_periods ENABLE ROW LEVEL SECURITY;

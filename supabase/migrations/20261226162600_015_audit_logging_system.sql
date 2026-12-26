-- Migration 015: Secure Append-Only Audit Logging System
-- Adds correlation_id support and automatic DB audit triggers for critical domain actions.
-- Repeatable and non-destructive.

ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS correlation_id UUID NULL;

CREATE INDEX IF NOT EXISTS idx_audit_logs_correlation_id
  ON public.audit_logs (correlation_id)
  WHERE correlation_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_audit_logs_action_created
  ON public.audit_logs (action, created_at DESC);

-- Generic trigger helper for critical domain tables (never stores passwords/tokens/raw PII)
CREATE OR REPLACE FUNCTION public.audit_domain_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_campus_id UUID;
  v_actor_id UUID;
  v_action TEXT;
BEGIN
  v_action := TG_ARGV[0] || '_' || lower(TG_OP);
  v_actor_id := auth.uid();

  IF TG_TABLE_NAME IN ('campuses') THEN
    v_campus_id := NEW.id;
  ELSIF TG_TABLE_NAME IN ('policy_versions') THEN
    v_campus_id := NULL;
  ELSE
    v_campus_id := NEW.campus_id;
  END IF;

  IF v_actor_id IS NULL THEN
    IF TG_TABLE_NAME = 'trust_transactions' THEN
      v_actor_id := NEW.actor_id;
    ELSIF TG_TABLE_NAME = 'case_decisions' THEN
      v_actor_id := NEW.decided_by;
    ELSIF TG_TABLE_NAME = 'policy_versions' THEN
      v_actor_id := NEW.published_by;
    ELSIF TG_TABLE_NAME IN ('placement_drives', 'conduct_cases') THEN
      v_actor_id := COALESCE(NEW.updated_by, NEW.created_by);
    ELSIF TG_TABLE_NAME = 'attendance_disputes' THEN
      v_actor_id := NEW.reviewed_by;
    ELSIF TG_TABLE_NAME = 'appeals' THEN
      v_actor_id := NEW.adjudicated_by;
    ELSIF TG_TABLE_NAME = 'campuses' THEN
      v_actor_id := COALESCE(NEW.updated_by, NEW.created_by);
    END IF;
  END IF;

  INSERT INTO public.audit_logs (
    campus_id,
    actor_user_id,
    action,
    resource_type,
    resource_id,
    metadata
  )
  VALUES (
    v_campus_id,
    v_actor_id,
    v_action,
    TG_TABLE_NAME,
    NEW.id,
    jsonb_build_object('operation', TG_OP)
  );

  RETURN NEW;
END;
$$;

-- Attach triggers to critical tables
DROP TRIGGER IF EXISTS trg_audit_placement_drives ON public.placement_drives;
CREATE TRIGGER trg_audit_placement_drives
  AFTER INSERT OR UPDATE ON public.placement_drives
  FOR EACH ROW EXECUTE FUNCTION public.audit_domain_event('placement_drive');

DROP TRIGGER IF EXISTS trg_audit_attendance_disputes ON public.attendance_disputes;
CREATE TRIGGER trg_audit_attendance_disputes
  AFTER INSERT OR UPDATE ON public.attendance_disputes
  FOR EACH ROW EXECUTE FUNCTION public.audit_domain_event('attendance_correction');

DROP TRIGGER IF EXISTS trg_audit_trust_transactions ON public.trust_transactions;
CREATE TRIGGER trg_audit_trust_transactions
  AFTER INSERT ON public.trust_transactions
  FOR EACH ROW EXECUTE FUNCTION public.audit_domain_event('trust_ledger_transaction');

DROP TRIGGER IF EXISTS trg_audit_conduct_cases ON public.conduct_cases;
CREATE TRIGGER trg_audit_conduct_cases
  AFTER INSERT OR UPDATE ON public.conduct_cases
  FOR EACH ROW EXECUTE FUNCTION public.audit_domain_event('conduct_case');

DROP TRIGGER IF EXISTS trg_audit_case_decisions ON public.case_decisions;
CREATE TRIGGER trg_audit_case_decisions
  AFTER INSERT OR UPDATE ON public.case_decisions
  FOR EACH ROW EXECUTE FUNCTION public.audit_domain_event('case_decision');

DROP TRIGGER IF EXISTS trg_audit_appeals ON public.appeals;
CREATE TRIGGER trg_audit_appeals
  AFTER INSERT OR UPDATE ON public.appeals
  FOR EACH ROW EXECUTE FUNCTION public.audit_domain_event('appeal');

DROP TRIGGER IF EXISTS trg_audit_campuses_config ON public.campuses;
CREATE TRIGGER trg_audit_campuses_config
  AFTER INSERT OR UPDATE ON public.campuses
  FOR EACH ROW EXECUTE FUNCTION public.audit_domain_event('admin_campus_config');

DROP TRIGGER IF EXISTS trg_audit_policy_versions ON public.policy_versions;
CREATE TRIGGER trg_audit_policy_versions
  AFTER INSERT OR UPDATE ON public.policy_versions
  FOR EACH ROW EXECUTE FUNCTION public.audit_domain_event('admin_policy_version');

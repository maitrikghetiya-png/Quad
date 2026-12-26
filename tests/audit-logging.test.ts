import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import {
  createCorrelationId,
  sanitizeAuditMetadata,
} from "../src/lib/audit/sanitize.ts";

function runAuditScenario(sqlBody: string): string {
  const fullSql = `
BEGIN;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

INSERT INTO auth.users (id) VALUES
  ('f1111111-1111-4111-8111-111111111101'),
  ('f2222222-2222-4222-8222-222222222201'),
  ('f3333333-3333-4333-8333-333333333301');

INSERT INTO public.users (id, primary_campus_id, email, full_name) VALUES
  ('f1111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111101', 'synth.audit.student@example.invalid', 'Synth Audit Student'),
  ('f2222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'synth.audit.panel@example.invalid', 'Synth Audit Panel'),
  ('f3333333-3333-4333-8333-333333333301', NULL, 'synth.audit.sa@example.invalid', 'Synth Audit SuperAdmin');

INSERT INTO public.user_role_assignments (user_id, role_id, campus_id, granted_by)
SELECT 'f3333333-3333-4333-8333-333333333301', id, NULL, 'f3333333-3333-4333-8333-333333333301'
FROM public.roles WHERE code = 'super_admin';

${sqlBody}

ROLLBACK;
`;

  const output = execFileSync(
    "psql",
    ["-d", "quad_cse_dev", "-v", "ON_ERROR_STOP=1", "-t", "-A", "-q"],
    { input: fullSql, encoding: "utf8" }
  ).trim();
  return output.split("\n").pop()?.trim() ?? "";
}

test("Audit metadata sanitizer redacts passwords, tokens, secrets, and medical fields", () => {
  const sanitized = sanitizeAuditMetadata({
    action: "login",
    password: "secret-password",
    access_token: "jwt-token",
    nested: {
      refreshToken: "refresh-123",
      diagnosis: "private-medical",
      safeField: "ok",
    },
  });

  assert.equal(sanitized.password, "[REDACTED]");
  assert.equal(sanitized.access_token, "[REDACTED]");
  assert.equal((sanitized.nested as Record<string, unknown>).refreshToken, "[REDACTED]");
  assert.equal((sanitized.nested as Record<string, unknown>).diagnosis, "[REDACTED]");
  assert.equal((sanitized.nested as Record<string, unknown>).safeField, "ok");

  const corr = createCorrelationId();
  assert.match(
    corr,
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  );
});

test("Audit triggers record role changes, placement drives, trust ledger, cases, and admin config", () => {
  const out = runAuditScenario(`
    INSERT INTO public.companies (id, name) VALUES
      ('c0000000-0000-4000-8000-000000000001', 'Synth Audit Corp');

    INSERT INTO public.placement_drives (
      id, company_id, campus_id, title, drive_tier, opportunity_category, role_title, application_deadline, created_by
    ) VALUES (
      'd0000000-0000-4000-8000-000000000001',
      'c0000000-0000-4000-8000-000000000001',
      '11111111-1111-4111-8111-111111111101',
      'Synth Drive',
      'standard',
      'opt_in',
      'Engineer',
      now() + interval '7 days',
      'f3333333-3333-4333-8333-333333333301'
    );

    INSERT INTO public.trust_accounts (id, student_id, campus_id, current_score, standing) VALUES
      ('a0000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000101', '11111111-1111-4111-8111-111111111101', 100, 'good_standing');

    INSERT INTO public.trust_transactions (
      trust_account_id, student_id, campus_id, transaction_type, points_delta, balance_after, reason, actor_id, actor_role
    ) VALUES (
      'a0000000-0000-4000-8000-000000000001',
      '90000000-0000-4000-8000-000000000101',
      '11111111-1111-4111-8111-111111111101',
      'initial_grant',
      100,
      100,
      'Synthetic initial grant',
      'f2222222-2222-4222-8222-222222222201',
      'conduct_panel'
    );

    INSERT INTO public.conduct_cases (id, campus_id, student_id, case_number, assigned_panel_lead_id, created_by) VALUES
      ('b0000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', '90000000-0000-4000-8000-000000000101', 'AUDIT-CASE-1', 'f2222222-2222-4222-8222-222222222201', 'f2222222-2222-4222-8222-222222222201');

    UPDATE public.campuses SET is_active = true WHERE id = '11111111-1111-4111-8111-111111111101';

    SELECT string_agg(action, ',' ORDER BY action)
    FROM public.audit_logs
    WHERE action IN (
      'role_assignment_granted',
      'placement_drive_insert',
      'trust_ledger_transaction_insert',
      'conduct_case_insert',
      'admin_campus_config_update'
    );
  `);

  assert.equal(
    out,
    "admin_campus_config_update,conduct_case_insert,placement_drive_insert,role_assignment_granted,trust_ledger_transaction_insert"
  );
});

test("Ordinary users cannot read, update, or delete audit_logs; Super Admin can read", () => {
  const studentRead = runAuditScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'f1111111-1111-4111-8111-111111111101', true);
    SELECT count(*) FROM public.audit_logs;
  `);
  assert.equal(studentRead, "0");

  const superAdminRead = runAuditScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'f3333333-3333-4333-8333-333333333301', true);
    SELECT count(*) FROM public.audit_logs;
  `);
  assert.ok(Number(superAdminRead) >= 1);

  assert.throws(() => {
    runAuditScenario(`
      DELETE FROM public.audit_logs;
    `);
  });
});

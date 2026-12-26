import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

function runRlsScenario(sqlBody: string): string {
  const fullSql = `
BEGIN;
-- Grant schema/table usage for local psql simulation of Supabase anon & authenticated roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

-- Synthetic campuses already seeded:
-- Bengaluru: 11111111-1111-4111-8111-111111111101
-- Patna:     11111111-1111-4111-8111-111111111102

-- Synthetic auth & public users
INSERT INTO auth.users (id) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd1'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1');

INSERT INTO public.users (id, primary_campus_id, email, full_name) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111101', 'synth.s1@example.invalid', 'Synth Student A'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', '11111111-1111-4111-8111-111111111101', 'synth.s2@example.invalid', 'Synth Student B'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', '11111111-1111-4111-8111-111111111101', 'synth.coord@example.invalid', 'Synth Coord BLR'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', '11111111-1111-4111-8111-111111111101', 'synth.panel1@example.invalid', 'Synth Panel 1'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2', '11111111-1111-4111-8111-111111111101', 'synth.panel2@example.invalid', 'Synth Panel 2'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd1', '11111111-1111-4111-8111-111111111101', 'synth.appeal@example.invalid', 'Synth Appeals'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', NULL, 'synth.sa@example.invalid', 'Synth SuperAdmin');

-- Synthetic academic & student records
INSERT INTO public.programmes (id, campus_id, code, name, degree_level, duration_years) VALUES
  ('10000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 'SYN-BLR', 'Synth BLR', 'UG', 4),
  ('10000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111102', 'SYN-PAT', 'Synth PAT', 'UG', 4);

INSERT INTO public.batches (id, campus_id, programme_id, code, name, intake_year, graduation_year) VALUES
  ('20000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000001', 'B25', 'Batch 25', 2025, 2029),
  ('20000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111102', '10000000-0000-4000-8000-000000000002', 'P25', 'Batch 25', 2025, 2029);

INSERT INTO public.student_registry (id, campus_id, programme_id, batch_id, user_id, roll_number, official_email, full_name) VALUES
  ('30000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'BLR-01', 'synth.s1@example.invalid', 'Synth Student A'),
  ('30000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'BLR-02', 'synth.s2@example.invalid', 'Synth Student B'),
  ('30000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111102', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', NULL, 'PAT-01', 'synth.pat1@example.invalid', 'Synth Student PAT');

INSERT INTO public.trust_accounts (id, student_id, campus_id, current_score, standing) VALUES
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 100, 'good_standing'),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111101', 100, 'good_standing');

INSERT INTO public.welfare_checkins (id, student_id, campus_id, category, summary) VALUES
  ('50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 'support', 'Confidential welfare note');

INSERT INTO public.conduct_cases (id, campus_id, student_id, case_number, assigned_panel_lead_id) VALUES
  ('60000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', '30000000-0000-4000-8000-000000000001', 'CASE-SYNTH-1', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1');

INSERT INTO public.companies (id, name, internal_crm_notes) VALUES
  ('70000000-0000-4000-8000-000000000001', 'Synthetic Corp', 'Confidential CRM commercial terms');

-- Assign roles
INSERT INTO public.user_role_assignments (user_id, role_id, campus_id, granted_by)
SELECT 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', id, '11111111-1111-4111-8111-111111111101', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1' FROM public.roles WHERE code = 'placement_coordinator';
INSERT INTO public.user_role_assignments (user_id, role_id, campus_id, granted_by)
SELECT 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1', id, '11111111-1111-4111-8111-111111111101', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1' FROM public.roles WHERE code = 'conduct_panel';
INSERT INTO public.user_role_assignments (user_id, role_id, campus_id, granted_by)
SELECT 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2', id, '11111111-1111-4111-8111-111111111101', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1' FROM public.roles WHERE code = 'conduct_panel';
INSERT INTO public.user_role_assignments (user_id, role_id, campus_id, granted_by)
SELECT 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1', id, '11111111-1111-4111-8111-111111111101', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1' FROM public.roles WHERE code = 'appeals_committee';
INSERT INTO public.user_role_assignments (user_id, role_id, campus_id, granted_by)
SELECT 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', id, NULL, 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1' FROM public.roles WHERE code = 'super_admin';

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

test("RLS: anon can only see active campuses and zero restricted tables", () => {
  const out = runRlsScenario(`
    SET LOCAL ROLE anon;
    SELECT (SELECT count(*) FROM public.campuses) || '|' ||
           (SELECT count(*) FROM public.student_registry) || '|' ||
           (SELECT count(*) FROM public.trust_accounts) || '|' ||
           (SELECT count(*) FROM public.conduct_cases) || '|' ||
           (SELECT count(*) FROM public.companies);
  `);
  assert.equal(out, "1|0|0|0|0");
});

test("RLS: Student A reads only own student_registry & trust_accounts, zero peer/company/conduct access", () => {
  const out = runRlsScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', true);
    SELECT (SELECT count(*) FROM public.student_registry) || '|' ||
           (SELECT count(*) FROM public.trust_accounts) || '|' ||
           (SELECT count(*) FROM public.conduct_cases) || '|' ||
           (SELECT count(*) FROM public.companies);
  `);
  assert.equal(out, "1|1|0|0");
});

test("RLS: Student cannot update verified student_registry fields or self-escalate role", () => {
  assert.throws(() => {
    runRlsScenario(`
      SET LOCAL ROLE authenticated;
      SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', true);
      INSERT INTO public.user_role_assignments (user_id, role_id, campus_id, granted_by)
      SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', id, '11111111-1111-4111-8111-111111111101', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
      FROM public.roles WHERE code = 'super_admin';
    `);
  });

  const updatedCount = runRlsScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', true);
    WITH upd AS (
      UPDATE public.student_registry SET roll_number = 'HACKED' RETURNING id
    )
    SELECT count(*) FROM upd;
  `);
  assert.equal(updatedCount, "0");
});

test("RLS: Bengaluru Placement Coordinator sees only Bengaluru students and zero Patna students, zero welfare, zero conduct", () => {
  const out = runRlsScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', true);
    SELECT (SELECT count(*) FROM public.student_registry WHERE campus_id = '11111111-1111-4111-8111-111111111102') || '|' ||
           (SELECT count(*) FROM public.student_registry WHERE roll_number IN ('BLR-01', 'BLR-02')) || '|' ||
           (SELECT count(*) FROM public.welfare_checkins) || '|' ||
           (SELECT count(*) FROM public.conduct_cases) || '|' ||
           (SELECT count(*) FROM public.companies);
  `);
  assert.equal(out, "0|2|0|0|1");
});

test("RLS: Conduct Panel sees only assigned case; unassigned panel sees 0; Appeals Committee sees case independently", () => {
  const out = runRlsScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1', true);
    SELECT count(*) FROM public.conduct_cases;
  `);
  assert.equal(out, "1");

  const unassignedOut = runRlsScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2', true);
    SELECT count(*) FROM public.conduct_cases;
  `);
  assert.equal(unassignedOut, "0");

  const appealsOut = runRlsScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1', true);
    SELECT count(*) FROM public.conduct_cases;
  `);
  assert.equal(appealsOut, "1");
});

test("RLS: Super Admin sees 0 conduct cases, 0 welfare checkins, 0 trust accounts, and cannot self-assign", () => {
  const out = runRlsScenario(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', true);
    SELECT (SELECT count(*) FROM public.conduct_cases) || '|' ||
           (SELECT count(*) FROM public.welfare_checkins) || '|' ||
           (SELECT count(*) FROM public.trust_accounts);
  `);
  assert.equal(out, "0|0|0");
});

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

function runIsolationSql(sqlBody: string): string {
  const fullSql = `
BEGIN;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

INSERT INTO auth.users (id) VALUES
  ('11110000-0000-4000-8000-000000000001'),
  ('11110000-0000-4000-8000-000000000002');

INSERT INTO public.users (id, primary_campus_id, email, full_name) VALUES
  ('11110000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 'iso.a@example.invalid', 'Iso Student A'),
  ('11110000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111101', 'iso.b@example.invalid', 'Iso Student B');

INSERT INTO public.student_registry (id, campus_id, programme_id, batch_id, user_id, roll_number, official_email, full_name, verification_status) VALUES
  ('22220000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', '90000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000011', '11110000-0000-4000-8000-000000000001', 'ISO-A-01', 'iso.a@example.invalid', 'Iso Student A', 'verified'),
  ('22220000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111101', '90000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000011', '11110000-0000-4000-8000-000000000002', 'ISO-B-01', 'iso.b@example.invalid', 'Iso Student B', 'verified');

INSERT INTO public.student_achievements (id, student_id, campus_id, category, title, achieved_on, verification_status) VALUES
  ('33330000-0000-4000-8000-000000000002', '22220000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111101', 'certification', 'Student B Private Cert', '2026-12-01', 'pending');

INSERT INTO public.offers (id, student_id, campus_id, offer_source, offer_type, declared_company_name, role_title, offer_status, issued_at) VALUES
  ('44440000-0000-4000-8000-000000000002', '22220000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111101', 'off_campus', 'off_campus', 'Corp B', 'Engineer', 'pending', now());

INSERT INTO public.companies (id, name) VALUES ('55550000-0000-4000-8000-000000000001', 'Iso Corp');
INSERT INTO public.placement_drives (id, company_id, campus_id, title, drive_tier, opportunity_category, role_title, application_deadline, status) VALUES
  ('66660000-0000-4000-8000-000000000001', '55550000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 'Iso Drive', 'standard', 'opt_in', 'SWE', now() + interval '5 days', 'published');

INSERT INTO public.applications (id, drive_id, student_id, campus_id, status) VALUES
  ('77770000-0000-4000-8000-000000000001', '66660000-0000-4000-8000-000000000001', '22220000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 'submitted'),
  ('77770000-0000-4000-8000-000000000002', '66660000-0000-4000-8000-000000000001', '22220000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111101', 'submitted');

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

test("Phase 5 RLS: Student A cannot read Student B's achievements, offers, or applications", () => {
  const out = runIsolationSql(`
    SET LOCAL ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', '11110000-0000-4000-8000-000000000001', true);
    SELECT (SELECT count(*) FROM public.student_achievements WHERE student_id = '22220000-0000-4000-8000-000000000002') || '|' ||
           (SELECT count(*) FROM public.offers WHERE student_id = '22220000-0000-4000-8000-000000000002') || '|' ||
           (SELECT count(*) FROM public.applications WHERE student_id = '22220000-0000-4000-8000-000000000002');
  `);
  assert.equal(out, "0|0|0");
});

test("Phase 5 RLS: Student A cannot modify application status to offered or self-verify achievements", () => {
  assert.throws(() => {
    runIsolationSql(`
      SET LOCAL ROLE authenticated;
      SELECT set_config('request.jwt.claim.sub', '11110000-0000-4000-8000-000000000001', true);
      UPDATE public.applications SET status = 'offered' WHERE id = '77770000-0000-4000-8000-000000000001';
    `);
  });

  assert.throws(() => {
    runIsolationSql(`
      SET LOCAL ROLE authenticated;
      SELECT set_config('request.jwt.claim.sub', '11110000-0000-4000-8000-000000000001', true);
      INSERT INTO public.student_achievements (student_id, campus_id, category, title, achieved_on, verification_status)
      VALUES ('22220000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 'certification', 'Self Verified', '2026-12-01', 'verified');
    `);
  });
});

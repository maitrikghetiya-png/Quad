-- QUAD CSE — Synthetic Bengaluru Student Registry Test Seed
-- Uses ONLY clearly synthetic placeholder names, IDs, and RFC 2606 `.example.invalid` emails.
-- Safe to re-run (idempotent via ON CONFLICT).

-- 1. Synthetic Bengaluru Programme & Batch
INSERT INTO public.programmes (id, campus_id, code, name, degree_level, duration_years)
VALUES (
  '90000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111101',
  'SYNTH-BTECH-CS',
  'Synthetic Computer Science Programme',
  'UG',
  4
)
ON CONFLICT (campus_id, code) DO NOTHING;

INSERT INTO public.batches (id, campus_id, programme_id, code, name, intake_year, graduation_year)
VALUES (
  '90000000-0000-4000-8000-000000000011',
  '11111111-1111-4111-8111-111111111101',
  '90000000-0000-4000-8000-000000000001',
  'SYNTH-BLR-2025',
  'Synthetic Bengaluru 2025 Cohort',
  2025,
  2029
)
ON CONFLICT (campus_id, programme_id, code) DO NOTHING;

-- 2. Synthetic Student Registry Records (covering pending, verified, rejected, inactive)
INSERT INTO public.student_registry (
  id,
  campus_id,
  programme_id,
  batch_id,
  roll_number,
  official_email,
  full_name,
  academic_year,
  enrollment_status,
  verification_status
)
VALUES
  (
    '90000000-0000-4000-8000-000000000101',
    '11111111-1111-4111-8111-111111111101',
    '90000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000011',
    'SYNTH-BLR-001',
    'synth.student.001@example.invalid',
    'Synthetic Student One',
    2,
    'enrolled',
    'verified'
  ),
  (
    '90000000-0000-4000-8000-000000000102',
    '11111111-1111-4111-8111-111111111101',
    '90000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000011',
    'SYNTH-BLR-002',
    'synth.student.002@example.invalid',
    'Synthetic Student Two',
    2,
    'enrolled',
    'pending'
  ),
  (
    '90000000-0000-4000-8000-000000000103',
    '11111111-1111-4111-8111-111111111101',
    '90000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000011',
    'SYNTH-BLR-003',
    'synth.student.003@example.invalid',
    'Synthetic Student Three',
    1,
    'enrolled',
    'rejected'
  ),
  (
    '90000000-0000-4000-8000-000000000104',
    '11111111-1111-4111-8111-111111111101',
    '90000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000011',
    'SYNTH-BLR-004',
    'synth.student.004@example.invalid',
    'Synthetic Student Four',
    3,
    'withdrawn',
    'inactive'
  )
ON CONFLICT (campus_id, roll_number) DO NOTHING;

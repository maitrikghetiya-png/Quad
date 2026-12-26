import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import {
  inferColumnMapping,
  parseSpreadsheetBuffer,
  validateImportRows,
  type ImportReferenceCatalog,
} from "../src/lib/imports/student-import.ts";
import { clampSignedUrlTtl } from "../src/lib/storage/private-storage.ts";
import { evaluatePermission, type RbacSubject } from "../src/lib/auth/rbac.ts";

const BLR = "11111111-1111-4111-8111-111111111101";
const PROG = "90000000-0000-4000-8000-000000000001";
const BATCH = "90000000-0000-4000-8000-000000000011";

test("Database: foreign key and unique constraints reject invalid or duplicate student records", () => {
  // Foreign key violation (non-existent campus_id)
  assert.throws(() => {
    execFileSync(
      "psql",
      ["-d", "quad_cse_dev", "-v", "ON_ERROR_STOP=1", "-q"],
      {
        input: `
          BEGIN;
          INSERT INTO public.student_registry (
            campus_id, programme_id, batch_id, roll_number, official_email, full_name
          ) VALUES (
            '00000000-0000-4000-8000-000000000999',
            '${PROG}',
            '${BATCH}',
            'FK-TEST-01',
            'fk.test@example.invalid',
            'FK Test'
          );
          ROLLBACK;
        `,
        encoding: "utf8",
      }
    );
  });

  // Unique constraint violation (case-insensitive duplicate roll_number in Bengaluru)
  assert.throws(() => {
    execFileSync(
      "psql",
      ["-d", "quad_cse_dev", "-v", "ON_ERROR_STOP=1", "-q"],
      {
        input: `
          BEGIN;
          INSERT INTO public.student_registry (
            campus_id, programme_id, batch_id, roll_number, official_email, full_name
          ) VALUES (
            '${BLR}',
            '${PROG}',
            '${BATCH}',
            'synth-blr-001',
            'dup.roll@example.invalid',
            'Dup Roll'
          );
          ROLLBACK;
        `,
        encoding: "utf8",
      }
    );
  });
});

test("Import: detects incorrect campus, missing required fields, and unauthorized approval", async () => {
  const csv = [
    "roll_number,official_email,full_name,campus_code,programme_code,batch_code,academic_year",
    "SYNTH-BAD-01,bad.campus@example.invalid,Bad Campus Student,unknown_campus,SYNTH-BTECH-CS,SYNTH-BLR-2025,2",
    ",missing.roll@example.invalid,Missing Roll,bengaluru,SYNTH-BTECH-CS,SYNTH-BLR-2025,2",
  ].join("\n");

  const parsed = await parseSpreadsheetBuffer(Buffer.from(csv), "csv");
  const mapping = inferColumnMapping(parsed.headers);
  const catalog: ImportReferenceCatalog = {
    campusesByCode: new Map([["bengaluru", { id: BLR, code: "bengaluru" }]]),
    programmesByCampusAndCode: new Map([
      [`${BLR}:synth-btech-cs`, { id: PROG, campusId: BLR }],
    ]),
    batchesByCampusProgrammeAndCode: new Map([
      [`${BLR}:${PROG}:synth-blr-2025`, { id: BATCH, campusId: BLR, programmeId: PROG }],
    ]),
    existingByCampusAndRoll: new Map(),
    existingByCampusAndEmail: new Map(),
    allowedEmailDomains: [],
  };

  const validated = validateImportRows(parsed.rows, mapping, catalog);
  assert.equal(validated[0].reconciliationAction, "reject");
  assert.equal(validated[0].issues.some((i) => i.errorCode === "UNKNOWN_CAMPUS"), true);
  assert.equal(validated[1].reconciliationAction, "reject");
  assert.equal(validated[1].issues.some((i) => i.errorCode === "REQUIRED_FIELD"), true);

  const studentSubject: RbacSubject = {
    userId: "student-1",
    isEmailVerified: true,
    assignments: [],
  };
  assert.equal(evaluatePermission(studentSubject, "students.verify", BLR), false);
});

test("Storage: signed URL TTL clamps invalid/zero/excessive values to safe short-lived bounds", () => {
  assert.equal(clampSignedUrlTtl(0), 60);
  assert.equal(clampSignedUrlTtl(-10), 60);
  assert.equal(clampSignedUrlTtl(120), 120);
  assert.equal(clampSignedUrlTtl(86400), 300);
});

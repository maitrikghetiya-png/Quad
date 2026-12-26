import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import ExcelJS from "exceljs";
import {
  buildReconciliationCsv,
  inferColumnMapping,
  parseSpreadsheetBuffer,
  sanitizeSpreadsheetCell,
  validateImportFile,
  validateImportRows,
  type ImportReferenceCatalog,
} from "../src/lib/imports/student-import.ts";

const BLR_CAMPUS_ID = "11111111-1111-4111-8111-111111111101";
const PROG_ID = "90000000-0000-4000-8000-000000000001";
const BATCH_ID = "90000000-0000-4000-8000-000000000011";

function buildSyntheticCatalog(allowedEmailDomains: string[] = []): ImportReferenceCatalog {
  return {
    campusesByCode: new Map([["bengaluru", { id: BLR_CAMPUS_ID, code: "bengaluru" }]]),
    programmesByCampusAndCode: new Map([
      [`${BLR_CAMPUS_ID}:synth-btech-cs`, { id: PROG_ID, campusId: BLR_CAMPUS_ID }],
    ]),
    batchesByCampusProgrammeAndCode: new Map([
      [
        `${BLR_CAMPUS_ID}:${PROG_ID}:synth-blr-2025`,
        { id: BATCH_ID, campusId: BLR_CAMPUS_ID, programmeId: PROG_ID },
      ],
    ]),
    existingByCampusAndRoll: new Map([
      [
        `${BLR_CAMPUS_ID}:synth-blr-001`,
        {
          id: "90000000-0000-4000-8000-000000000101",
          campusId: BLR_CAMPUS_ID,
          rollNumber: "SYNTH-BLR-001",
          officialEmail: "synth.student.001@example.invalid",
          verificationStatus: "verified",
        },
      ],
    ]),
    existingByCampusAndEmail: new Map([
      [
        `${BLR_CAMPUS_ID}:synth.student.001@example.invalid`,
        {
          id: "90000000-0000-4000-8000-000000000101",
          campusId: BLR_CAMPUS_ID,
          rollNumber: "SYNTH-BLR-001",
          officialEmail: "synth.student.001@example.invalid",
          verificationStatus: "verified",
        },
      ],
    ]),
    allowedEmailDomains,
  };
}

test("Import file validation rejects disallowed extensions, empty files, and bad XLSX signatures", () => {
  assert.equal(
    validateImportFile("students.exe", "application/octet-stream", Buffer.from("abc")).ok,
    false
  );
  assert.equal(validateImportFile("students.csv", "text/csv", Buffer.alloc(0)).ok, false);
  assert.equal(
    validateImportFile(
      "fake.xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      Buffer.from("not-a-zip")
    ).ok,
    false
  );
  assert.equal(
    validateImportFile("synthetic.csv", "text/csv", Buffer.from("a,b\n1,2\n")).ok,
    true
  );
});

test("CSV fixture parsing, duplicate detection, and verified-record protection", async () => {
  const csvBuffer = fs.readFileSync(
    path.join(process.cwd(), "tests/fixtures/synthetic-students.csv")
  );
  const parsed = await parseSpreadsheetBuffer(csvBuffer, "csv");
  assert.equal(parsed.rows.length, 4);

  const mapping = inferColumnMapping(parsed.headers);
  assert.equal(mapping.rollNumber, "roll_number");
  assert.equal(mapping.officialEmail, "official_email");

  const validated = validateImportRows(parsed.rows, mapping, buildSyntheticCatalog());

  // Row 1 & 2: valid (warning only because domain allowlist is unconfigured)
  assert.equal(validated[0].reconciliationAction, "create");
  assert.equal(validated[0].severity, "warning");
  assert.equal(validated[1].reconciliationAction, "create");

  // Row 3: duplicate roll_number in file -> rejected
  assert.equal(validated[2].reconciliationAction, "reject");
  assert.equal(validated[2].severity, "error");

  // Row 4: matches verified student -> protected & skipped
  assert.equal(validated[3].reconciliationAction, "skip");
  assert.equal(validated[3].severity, "warning");
});

test("XLSX buffer parsing & configurable email domain allowlist enforcement", async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Students");
  ws.addRow([
    "Student ID",
    "Email",
    "Name",
    "Campus",
    "Programme",
    "Batch",
    "Year",
  ]);
  ws.addRow([
    "SYNTH-XLSX-01",
    "synth.xlsx@allowed.example.invalid",
    "Synthetic Excel Student",
    "bengaluru",
    "SYNTH-BTECH-CS",
    "SYNTH-BLR-2025",
    2,
  ]);
  ws.addRow([
    "SYNTH-XLSX-02",
    "synth.xlsx@blocked.example.invalid",
    "Synthetic Blocked Domain",
    "bengaluru",
    "SYNTH-BTECH-CS",
    "SYNTH-BLR-2025",
    2,
  ]);

  const buffer = Buffer.from(await wb.xlsx.writeBuffer());
  assert.equal(
    validateImportFile(
      "synthetic.xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer
    ).ok,
    true
  );

  const parsed = await parseSpreadsheetBuffer(buffer, "xlsx");
  const mapping = inferColumnMapping(parsed.headers);
  const validated = validateImportRows(
    parsed.rows,
    mapping,
    buildSyntheticCatalog(["allowed.example.invalid"])
  );

  assert.equal(validated[0].reconciliationAction, "create");
  assert.equal(validated[0].severity, "valid");
  assert.equal(validated[1].reconciliationAction, "reject");
  assert.equal(validated[1].issues[0]?.errorCode, "DISALLOWED_EMAIL_DOMAIN");
});

test("Spreadsheet formula injection is neutralized in reconciliation exports", () => {
  assert.equal(sanitizeSpreadsheetCell("=CMD|'/C calc'!A0"), "'=CMD|'/C calc'!A0");
  assert.equal(sanitizeSpreadsheetCell("+1+1"), "'+1+1");
  assert.equal(sanitizeSpreadsheetCell("-2+3"), "'-2+3");
  assert.equal(sanitizeSpreadsheetCell("@SUM(A1:A2)"), "'@SUM(A1:A2)");

  const csv = buildReconciliationCsv([
    {
      rowNumber: 2,
      rollNumber: "=1+1",
      officialEmail: "synth@example.invalid",
      fullName: "@Malicious",
      campusCode: "bengaluru",
      reconciliationAction: "reject",
      severity: "error",
      issues: "Invalid",
    },
  ]);
  assert.ok(csv.includes("'=1+1"));
  assert.ok(csv.includes("'@Malicious"));
});

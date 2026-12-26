import ExcelJS from "exceljs";
import { Readable } from "node:stream";

export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ROWS = 5000;

export const ALLOWED_IMPORT_EXTENSIONS = [".csv", ".xlsx"] as const;
export const ALLOWED_IMPORT_MIME_TYPES = new Set([
  "text/csv",
  "application/csv",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/octet-stream",
]);

export type CanonicalStudentField =
  | "rollNumber"
  | "officialEmail"
  | "fullName"
  | "campusCode"
  | "programmeCode"
  | "batchCode"
  | "academicYear";

export type ColumnMapping = Partial<Record<CanonicalStudentField, string>>;

export const DEFAULT_COLUMN_ALIASES: Record<CanonicalStudentField, string[]> = {
  rollNumber: ["roll_number", "rollnumber", "student_id", "studentid", "id"],
  officialEmail: ["official_email", "email", "institutional_email"],
  fullName: ["full_name", "fullname", "name", "student_name"],
  campusCode: ["campus_code", "campus", "campus_name"],
  programmeCode: ["programme_code", "programme", "program", "program_code"],
  batchCode: ["batch_code", "batch", "cohort"],
  academicYear: ["academic_year", "year", "academicyear"],
};

export interface ParsedSpreadsheet {
  format: "csv" | "xlsx";
  headers: string[];
  rows: Array<{ rowNumber: number; rawPayload: Record<string, string> }>;
}

export interface ValidationIssue {
  fieldName: string;
  errorCode: string;
  errorMessage: string;
  severity: "warning" | "error";
}

export interface MappedStudentRow {
  rollNumber: string;
  officialEmail: string;
  fullName: string;
  campusCode: string;
  programmeCode: string;
  batchCode: string;
  academicYear: number | null;
}

export interface ExistingRegistrySnapshot {
  id: string;
  campusId: string;
  rollNumber: string;
  officialEmail: string;
  verificationStatus: "pending" | "verified" | "rejected" | "inactive";
}

export interface ImportReferenceCatalog {
  campusesByCode: Map<string, { id: string; code: string }>;
  programmesByCampusAndCode: Map<string, { id: string; campusId: string }>;
  batchesByCampusProgrammeAndCode: Map<
    string,
    { id: string; campusId: string; programmeId: string }
  >;
  existingByCampusAndRoll: Map<string, ExistingRegistrySnapshot>;
  existingByCampusAndEmail: Map<string, ExistingRegistrySnapshot>;
  allowedEmailDomains: string[];
}

export interface ValidatedImportRow {
  rowNumber: number;
  mappedPayload: MappedStudentRow;
  severity: "valid" | "warning" | "error";
  status: "valid" | "invalid";
  reconciliationAction: "create" | "update" | "skip" | "reject";
  issues: ValidationIssue[];
  resolvedIds: {
    campusId?: string;
    programmeId?: string;
    batchId?: string;
    existingStudentId?: string;
  };
}

export function getConfiguredEmailDomains(): string[] {
  const raw = process.env.ALLOWED_INSTITUTIONAL_EMAIL_DOMAINS;
  if (!raw) return [];
  return raw
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Validates file extension, MIME type, size, and magic bytes.
 */
export function validateImportFile(
  fileName: string,
  mimeType: string,
  buffer: Buffer
): { ok: true; format: "csv" | "xlsx" } | { ok: false; error: string } {
  const lowerName = fileName.trim().toLowerCase();
  const isCsv = lowerName.endsWith(".csv");
  const isXlsx = lowerName.endsWith(".xlsx");

  if (!isCsv && !isXlsx) {
    return {
      ok: false,
      error: "Only .csv and .xlsx files are supported for student imports.",
    };
  }

  if (mimeType && !ALLOWED_IMPORT_MIME_TYPES.has(mimeType.toLowerCase())) {
    return {
      ok: false,
      error: `Unsupported file MIME type: ${mimeType}.`,
    };
  }

  if (buffer.byteLength === 0) {
    return { ok: false, error: "Uploaded spreadsheet is empty." };
  }

  if (buffer.byteLength > MAX_IMPORT_FILE_BYTES) {
    return {
      ok: false,
      error: "Uploaded file exceeds the 5 MB maximum size limit.",
    };
  }

  if (isXlsx) {
    // ZIP/OOXML magic header: PK\x03\x04
    if (
      buffer.byteLength < 4 ||
      buffer[0] !== 0x50 ||
      buffer[1] !== 0x4b ||
      buffer[2] !== 0x03 ||
      buffer[3] !== 0x04
    ) {
      return {
        ok: false,
        error: "Invalid .xlsx file signature.",
      };
    }
    return { ok: true, format: "xlsx" };
  }

  // Reject binary NUL bytes in CSV uploads
  if (buffer.includes(0x00)) {
    return { ok: false, error: "Invalid CSV file content." };
  }

  return { ok: true, format: "csv" };
}

function cellValueToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
    if ("result" in value && value.result !== undefined) {
      return String(value.result).trim();
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
  }
  return String(value).trim();
}

/**
 * Parses CSV or XLSX buffers using ExcelJS without executing formulas.
 */
export async function parseSpreadsheetBuffer(
  buffer: Buffer,
  format: "csv" | "xlsx"
): Promise<ParsedSpreadsheet> {
  const workbook = new ExcelJS.Workbook();
  let worksheet: ExcelJS.Worksheet | undefined;

  if (format === "xlsx") {
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    worksheet = workbook.worksheets[0];
  } else {
    worksheet = await workbook.csv.read(Readable.from(buffer));
  }

  if (!worksheet) {
    return { format, headers: [], rows: [] };
  }

  const headers: string[] = [];
  const headerRow = worksheet.getRow(1);
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber - 1] = cellValueToString(cell.value);
  });

  const cleanHeaders = headers.filter((h) => Boolean(h && h.length > 0));
  if (cleanHeaders.length === 0) {
    return { format, headers: [], rows: [] };
  }

  const rows: Array<{ rowNumber: number; rawPayload: Record<string, string> }> =
    [];

  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    if (rows.length >= MAX_IMPORT_ROWS) return;

    const rawPayload: Record<string, string> = {};
    let hasAnyValue = false;

    for (let i = 0; i < headers.length; i++) {
      const header = headers[i];
      if (!header) continue;
      const val = cellValueToString(row.getCell(i + 1).value);
      if (val.length > 0) hasAnyValue = true;
      rawPayload[header] = val;
    }

    if (hasAnyValue) {
      rows.push({ rowNumber, rawPayload });
    }
  });

  return { format, headers: cleanHeaders, rows };
}

/**
 * Infers an initial column mapping from spreadsheet headers.
 */
export function inferColumnMapping(headers: string[]): ColumnMapping {
  const normalizedToActual = new Map<string, string>();
  for (const h of headers) {
    normalizedToActual.set(h.trim().toLowerCase().replace(/\s+/g, "_"), h);
  }

  const mapping: ColumnMapping = {};
  for (const [field, aliases] of Object.entries(DEFAULT_COLUMN_ALIASES) as Array<
    [CanonicalStudentField, string[]]
  >) {
    for (const alias of aliases) {
      const match = normalizedToActual.get(alias);
      if (match) {
        mapping[field] = match;
        break;
      }
    }
  }
  return mapping;
}

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates staged rows against required fields, institutional references,
 * duplicate/conflicting identities, and verified-record protection.
 */
export function validateImportRows(
  rows: Array<{ rowNumber: number; rawPayload: Record<string, string> }>,
  mapping: ColumnMapping,
  catalog: ImportReferenceCatalog
): ValidatedImportRow[] {
  const seenRollsInFile = new Map<string, number>();
  const seenEmailsInFile = new Map<string, number>();

  return rows.map((row) => {
    const getVal = (field: CanonicalStudentField): string => {
      const col = mapping[field];
      return col ? (row.rawPayload[col] ?? "").trim() : "";
    };

    const rollNumber = getVal("rollNumber");
    const officialEmail = getVal("officialEmail").toLowerCase();
    const fullName = getVal("fullName");
    const campusCode = getVal("campusCode").toLowerCase();
    const programmeCode = getVal("programmeCode");
    const batchCode = getVal("batchCode");
    const yearRaw = getVal("academicYear");
    const academicYear = yearRaw ? Number(yearRaw) : null;

    const mappedPayload: MappedStudentRow = {
      rollNumber,
      officialEmail,
      fullName,
      campusCode,
      programmeCode,
      batchCode,
      academicYear:
        academicYear !== null && Number.isInteger(academicYear)
          ? academicYear
          : null,
    };

    const issues: ValidationIssue[] = [];

    if (!rollNumber) {
      issues.push({
        fieldName: "rollNumber",
        errorCode: "REQUIRED_FIELD",
        errorMessage: "Student ID / roll number is required.",
        severity: "error",
      });
    }
    if (!officialEmail || !BASIC_EMAIL_REGEX.test(officialEmail)) {
      issues.push({
        fieldName: "officialEmail",
        errorCode: "INVALID_EMAIL",
        errorMessage: "A valid institutional email address is required.",
        severity: "error",
      });
    } else if (catalog.allowedEmailDomains.length === 0) {
      issues.push({
        fieldName: "officialEmail",
        errorCode: "EMAIL_DOMAIN_ALLOWLIST_UNCONFIGURED",
        errorMessage:
          "Official institutional email domain allowlist is not yet configured; domain check deferred.",
        severity: "warning",
      });
    } else {
      const domain = officialEmail.split("@")[1] ?? "";
      if (!catalog.allowedEmailDomains.includes(domain)) {
        issues.push({
          fieldName: "officialEmail",
          errorCode: "DISALLOWED_EMAIL_DOMAIN",
          errorMessage: `Email domain "${domain}" is not in the configured institutional allowlist.`,
          severity: "error",
        });
      }
    }

    if (!fullName || fullName.length < 2) {
      issues.push({
        fieldName: "fullName",
        errorCode: "REQUIRED_FIELD",
        errorMessage: "Full name (at least 2 characters) is required.",
        severity: "error",
      });
    }

    if (
      yearRaw &&
      (academicYear === null ||
        !Number.isInteger(academicYear) ||
        academicYear < 1 ||
        academicYear > 6)
    ) {
      issues.push({
        fieldName: "academicYear",
        errorCode: "INVALID_ACADEMIC_YEAR",
        errorMessage: "Academic year must be an integer between 1 and 6.",
        severity: "error",
      });
    }

    const campus = catalog.campusesByCode.get(campusCode);
    if (!campus) {
      issues.push({
        fieldName: "campusCode",
        errorCode: "UNKNOWN_CAMPUS",
        errorMessage: `Campus "${campusCode || "(empty)"}" was not found.`,
        severity: "error",
      });
    }

    const programme = campus
      ? catalog.programmesByCampusAndCode.get(
          `${campus.id}:${programmeCode.toLowerCase()}`
        )
      : undefined;
    if (!programme) {
      issues.push({
        fieldName: "programmeCode",
        errorCode: "UNKNOWN_PROGRAMME",
        errorMessage: `Programme "${programmeCode || "(empty)"}" was not found for campus.`,
        severity: "error",
      });
    }

    const batch =
      campus && programme
        ? catalog.batchesByCampusProgrammeAndCode.get(
            `${campus.id}:${programme.id}:${batchCode.toLowerCase()}`
          )
        : undefined;
    if (!batch) {
      issues.push({
        fieldName: "batchCode",
        errorCode: "UNKNOWN_BATCH",
        errorMessage: `Batch "${batchCode || "(empty)"}" was not found for programme.`,
        severity: "error",
      });
    }

    // Within-file duplicate checks
    if (campus && rollNumber) {
      const rollKey = `${campus.id}:${rollNumber.toLowerCase()}`;
      const prevRow = seenRollsInFile.get(rollKey);
      if (prevRow !== undefined) {
        issues.push({
          fieldName: "rollNumber",
          errorCode: "DUPLICATE_IN_FILE",
          errorMessage: `Duplicate student ID in file (first seen at row ${prevRow}).`,
          severity: "error",
        });
      } else {
        seenRollsInFile.set(rollKey, row.rowNumber);
      }
    }

    if (campus && officialEmail) {
      const emailKey = `${campus.id}:${officialEmail}`;
      const prevRow = seenEmailsInFile.get(emailKey);
      if (prevRow !== undefined) {
        issues.push({
          fieldName: "officialEmail",
          errorCode: "DUPLICATE_EMAIL_IN_FILE",
          errorMessage: `Duplicate email in file (first seen at row ${prevRow}).`,
          severity: "error",
        });
      } else {
        seenEmailsInFile.set(emailKey, row.rowNumber);
      }
    }

    // Existing registry conflict & verified-record protection
    let reconciliationAction: "create" | "update" | "skip" | "reject" =
      "create";
    let existingStudentId: string | undefined;

    if (campus && rollNumber && officialEmail) {
      const existingByRoll = catalog.existingByCampusAndRoll.get(
        `${campus.id}:${rollNumber.toLowerCase()}`
      );
      const existingByEmail = catalog.existingByCampusAndEmail.get(
        `${campus.id}:${officialEmail}`
      );

      if (
        existingByRoll &&
        existingByRoll.officialEmail.toLowerCase() !== officialEmail
      ) {
        issues.push({
          fieldName: "officialEmail",
          errorCode: "CONFLICTING_IDENTITY",
          errorMessage:
            "Student ID already exists in registry with a different official email.",
          severity: "error",
        });
      } else if (
        existingByEmail &&
        existingByEmail.rollNumber.toLowerCase() !== rollNumber.toLowerCase()
      ) {
        issues.push({
          fieldName: "rollNumber",
          errorCode: "CONFLICTING_IDENTITY",
          errorMessage:
            "Official email already exists in registry with a different student ID.",
          severity: "error",
        });
      } else if (existingByRoll) {
        existingStudentId = existingByRoll.id;
        if (existingByRoll.verificationStatus === "verified") {
          reconciliationAction = "skip";
          issues.push({
            fieldName: "rollNumber",
            errorCode: "VERIFIED_RECORD_PROTECTED",
            errorMessage:
              "Verified student record cannot be overwritten by bulk import; row will be skipped.",
            severity: "warning",
          });
        } else {
          reconciliationAction = "update";
          issues.push({
            fieldName: "rollNumber",
            errorCode: "EXISTING_UNVERIFIED_UPDATE",
            errorMessage:
              "Matches existing unverified/pending record; will update idempotently.",
            severity: "warning",
          });
        }
      }
    }

    const hasErrors = issues.some((i) => i.severity === "error");
    const hasWarnings = issues.some((i) => i.severity === "warning");

    if (hasErrors) {
      reconciliationAction = "reject";
    }

    return {
      rowNumber: row.rowNumber,
      mappedPayload,
      severity: hasErrors ? "error" : hasWarnings ? "warning" : "valid",
      status: hasErrors ? "invalid" : "valid",
      reconciliationAction,
      issues,
      resolvedIds: {
        campusId: campus?.id,
        programmeId: programme?.id,
        batchId: batch?.id,
        existingStudentId,
      },
    };
  });
}

/**
 * Prevents spreadsheet formula injection (CSV/Excel CWE-1236) in exported reports.
 */
export function sanitizeSpreadsheetCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildReconciliationCsv(
  rows: Array<{
    rowNumber: number;
    rollNumber: string;
    officialEmail: string;
    fullName: string;
    campusCode: string;
    reconciliationAction: string;
    severity: string;
    issues: string;
  }>
): string {
  const header = [
    "row_number",
    "roll_number",
    "official_email",
    "full_name",
    "campus_code",
    "reconciliation_action",
    "validation_severity",
    "notes",
  ].join(",");

  const lines = rows.map((r) =>
    [
      sanitizeSpreadsheetCell(r.rowNumber),
      sanitizeSpreadsheetCell(r.rollNumber),
      sanitizeSpreadsheetCell(r.officialEmail),
      sanitizeSpreadsheetCell(r.fullName),
      sanitizeSpreadsheetCell(r.campusCode),
      sanitizeSpreadsheetCell(r.reconciliationAction),
      sanitizeSpreadsheetCell(r.severity),
      sanitizeSpreadsheetCell(r.issues),
    ].join(",")
  );

  return [header, ...lines].join("\n");
}

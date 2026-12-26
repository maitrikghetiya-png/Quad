import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getUserAccessContext,
} from "@/lib/supabase";
import {
  getConfiguredEmailDomains,
  inferColumnMapping,
  parseSpreadsheetBuffer,
  validateImportFile,
  validateImportRows,
  type ImportReferenceCatalog,
} from "@/lib/imports/student-import";
import type { UserRole } from "@/types";

const IMPORT_ALLOWED_ROLES: readonly UserRole[] = [
  "placement_coordinator",
  "student_success",
  "faculty_admin",
  "super_admin",
];

export async function loadReferenceCatalog(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>
): Promise<ImportReferenceCatalog> {
  const [
    { data: campuses },
    { data: programmes },
    { data: batches },
    { data: registry },
  ] = await Promise.all([
    supabase.from("campuses").select("id, code"),
    supabase.from("programmes").select("id, campus_id, code"),
    supabase.from("batches").select("id, campus_id, programme_id, code"),
    supabase
      .from("student_registry")
      .select("id, campus_id, roll_number, official_email, verification_status"),
  ]);

  const campusesByCode = new Map<string, { id: string; code: string }>();
  for (const c of (campuses ?? []) as Array<{ id: string; code: string }>) {
    campusesByCode.set(c.code.toLowerCase(), c);
  }

  const programmesByCampusAndCode = new Map<
    string,
    { id: string; campusId: string }
  >();
  for (const p of (programmes ?? []) as Array<{
    id: string;
    campus_id: string;
    code: string;
  }>) {
    programmesByCampusAndCode.set(`${p.campus_id}:${p.code.toLowerCase()}`, {
      id: p.id,
      campusId: p.campus_id,
    });
  }

  const batchesByCampusProgrammeAndCode = new Map<
    string,
    { id: string; campusId: string; programmeId: string }
  >();
  for (const b of (batches ?? []) as Array<{
    id: string;
    campus_id: string;
    programme_id: string;
    code: string;
  }>) {
    batchesByCampusProgrammeAndCode.set(
      `${b.campus_id}:${b.programme_id}:${b.code.toLowerCase()}`,
      { id: b.id, campusId: b.campus_id, programmeId: b.programme_id }
    );
  }

  const existingByCampusAndRoll = new Map<
    string,
    {
      id: string;
      campusId: string;
      rollNumber: string;
      officialEmail: string;
      verificationStatus: "pending" | "verified" | "rejected" | "inactive";
    }
  >();
  const existingByCampusAndEmail = new Map<
    string,
    {
      id: string;
      campusId: string;
      rollNumber: string;
      officialEmail: string;
      verificationStatus: "pending" | "verified" | "rejected" | "inactive";
    }
  >();

  for (const s of (registry ?? []) as Array<{
    id: string;
    campus_id: string;
    roll_number: string;
    official_email: string;
    verification_status: "pending" | "verified" | "rejected" | "inactive";
  }>) {
    const snap = {
      id: s.id,
      campusId: s.campus_id,
      rollNumber: s.roll_number,
      officialEmail: s.official_email,
      verificationStatus: s.verification_status,
    };
    existingByCampusAndRoll.set(
      `${s.campus_id}:${s.roll_number.toLowerCase()}`,
      snap
    );
    existingByCampusAndEmail.set(
      `${s.campus_id}:${s.official_email.toLowerCase()}`,
      snap
    );
  }

  return {
    campusesByCode,
    programmesByCampusAndCode,
    batchesByCampusProgrammeAndCode,
    existingByCampusAndRoll,
    existingByCampusAndEmail,
    allowedEmailDomains: getConfiguredEmailDomains(),
  };
}

export async function GET() {
  const access = await getUserAccessContext();
  if (!access) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  if (
    !access.isEmailVerified ||
    !access.roles.some((r) => IMPORT_ALLOWED_ROLES.includes(r))
  ) {
    return NextResponse.json(
      { error: "Authorized staff access required." },
      { status: 403 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("import_jobs")
    .select(
      "id, campus_id, import_type, source_file_name, status, total_rows, processed_rows, warning_rows, error_rows, reconciliation_summary, created_at, completed_at"
    )
    .eq("import_type", "student_registry")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json(
      { error: "Unable to load import jobs." },
      { status: 400 }
    );
  }

  return NextResponse.json({ jobs: data ?? [] });
}

/**
 * POST /api/imports/students
 * Uploads a CSV/XLSX file to private staging, parses and validates rows into `import_rows`
 * (NEVER directly into `student_registry`), and returns a preview for staff review & approval.
 */
export async function POST(request: Request) {
  const access = await getUserAccessContext();
  if (!access) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  const staffRole = access.roles.find((r) => IMPORT_ALLOWED_ROLES.includes(r));
  if (!access.isEmailVerified || !staffRole) {
    return NextResponse.json(
      { error: "Only authorized staff can stage student imports." },
      { status: 403 }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const campusIdRaw = formData.get("campusId");
  const campusId =
    typeof campusIdRaw === "string" && campusIdRaw.length > 0
      ? campusIdRaw
      : access.campusIds[0] ?? null;

  if (!campusId || (!access.campusIds.includes(campusId) && staffRole !== "super_admin")) {
    return NextResponse.json(
      { error: "A valid authorized campusId is required." },
      { status: 403 }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "A CSV or XLSX file is required." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileCheck = validateImportFile(file.name, file.type, buffer);
  if (!fileCheck.ok) {
    return NextResponse.json({ error: fileCheck.error }, { status: 400 });
  }

  const parsed = await parseSpreadsheetBuffer(buffer, fileCheck.format);
  if (parsed.rows.length === 0) {
    return NextResponse.json(
      { error: "No data rows found in the uploaded spreadsheet." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const storageKey = `imports/${campusId}/${randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  // Upload to private `student-imports` bucket (never public).
  await supabase.storage
    .from("student-imports")
    .upload(storageKey, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    })
    .catch(() => null);

  const mapping = inferColumnMapping(parsed.headers);
  const catalog = await loadReferenceCatalog(supabase);
  const validatedRows = validateImportRows(parsed.rows, mapping, catalog);

  const warningRows = validatedRows.filter(
    (r) => r.severity === "warning"
  ).length;
  const errorRows = validatedRows.filter((r) => r.severity === "error").length;

  const { data: job, error: jobError } = await supabase
    .from("import_jobs")
    .insert({
      campus_id: campusId,
      import_type: "student_registry",
      source_file_storage_key: storageKey,
      source_file_name: file.name,
      source_mime_type: file.type || "application/octet-stream",
      source_file_size_bytes: buffer.byteLength,
      status: "ready",
      total_rows: validatedRows.length,
      processed_rows: 0,
      warning_rows: warningRows,
      error_rows: errorRows,
      column_mapping: mapping,
      initiated_by: access.user.id,
    } as never)
    .select("*")
    .single();

  if (jobError || !job) {
    return NextResponse.json(
      { error: "Unable to create import staging job." },
      { status: 400 }
    );
  }

  const jobId = (job as { id: string }).id;
  const rowInserts = validatedRows.map((vr, idx) => ({
    import_job_id: jobId,
    row_number: vr.rowNumber,
    raw_payload: parsed.rows[idx]?.rawPayload ?? {},
    mapped_payload: vr.mappedPayload,
    validation_severity: vr.severity,
    reconciliation_action: vr.reconciliationAction,
    status: vr.status,
  }));

  const { data: insertedRows } = await supabase
    .from("import_rows")
    .insert(rowInserts as never)
    .select("id, row_number");

  const rowIdByNumber = new Map<number, string>();
  for (const r of (insertedRows ?? []) as Array<{
    id: string;
    row_number: number;
  }>) {
    rowIdByNumber.set(r.row_number, r.id);
  }

  const errorInserts = validatedRows.flatMap((vr) => {
    const importRowId = rowIdByNumber.get(vr.rowNumber);
    if (!importRowId) return [];
    return vr.issues.map((issue) => ({
      import_job_id: jobId,
      import_row_id: importRowId,
      field_name: issue.fieldName,
      error_code: issue.errorCode,
      error_message: `[${issue.severity}] ${issue.errorMessage}`,
    }));
  });

  if (errorInserts.length > 0) {
    await supabase
      .from("import_validation_errors")
      .insert(errorInserts as never);
  }

  await supabase.from("audit_logs").insert({
    campus_id: campusId,
    actor_user_id: access.user.id,
    actor_role: staffRole,
    action: "student_import_staged",
    resource_type: "import_job",
    resource_id: jobId,
    metadata: {
      file_name: file.name,
      total_rows: validatedRows.length,
      warning_rows: warningRows,
      error_rows: errorRows,
    },
  } as never);

  return NextResponse.json(
    {
      ok: true,
      jobId,
      headers: parsed.headers,
      columnMapping: mapping,
      summary: {
        totalRows: validatedRows.length,
        validRows: validatedRows.filter((r) => r.severity === "valid").length,
        warningRows,
        errorRows,
      },
      preview: validatedRows.slice(0, 100),
    },
    { status: 201 }
  );
}

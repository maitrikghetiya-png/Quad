import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  getUserAccessContext,
} from "@/lib/supabase";
import {
  buildReconciliationCsv,
  validateImportRows,
  type ColumnMapping,
} from "@/lib/imports/student-import";
import { loadReferenceCatalog } from "../route";
import type { UserRole } from "@/types";

const IMPORT_ALLOWED_ROLES: readonly UserRole[] = [
  "placement_coordinator",
  "student_success",
  "faculty_admin",
  "super_admin",
];

const patchImportSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("remap"),
    columnMapping: z.record(z.string(), z.string()),
  }),
  z.object({
    action: z.literal("reject_rows"),
    rowIds: z.array(z.string().uuid()).min(1),
    reason: z.string().trim().min(3).max(500),
  }),
  z.object({
    action: z.literal("approve"),
  }),
]);

export async function GET(
  request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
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

  const { jobId } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: job } = await supabase
    .from("import_jobs")
    .select("*")
    .eq("id", jobId)
    .maybeSingle();

  if (!job) {
    return NextResponse.json(
      { error: "Import job not found." },
      { status: 404 }
    );
  }

  const [{ data: rows }, { data: errors }] = await Promise.all([
    supabase
      .from("import_rows")
      .select("*")
      .eq("import_job_id", jobId)
      .order("row_number", { ascending: true }),
    supabase
      .from("import_validation_errors")
      .select("*")
      .eq("import_job_id", jobId),
  ]);

  const url = new URL(request.url);
  if (url.searchParams.get("format") === "csv") {
    const errorsByRow = new Map<string, string[]>();
    for (const e of (errors ?? []) as Array<{
      import_row_id: string;
      error_message: string;
    }>) {
      const list = errorsByRow.get(e.import_row_id) ?? [];
      list.push(e.error_message);
      errorsByRow.set(e.import_row_id, list);
    }

    const csv = buildReconciliationCsv(
      ((rows ?? []) as Array<{
        id: string;
        row_number: number;
        mapped_payload: Record<string, string> | null;
        reconciliation_action: string | null;
        validation_severity: string;
      }>).map((r) => ({
        rowNumber: r.row_number,
        rollNumber: r.mapped_payload?.rollNumber ?? "",
        officialEmail: r.mapped_payload?.officialEmail ?? "",
        fullName: r.mapped_payload?.fullName ?? "",
        campusCode: r.mapped_payload?.campusCode ?? "",
        reconciliationAction: r.reconciliation_action ?? "skip",
        severity: r.validation_severity,
        issues: (errorsByRow.get(r.id) ?? []).join("; "),
      }))
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="import-reconciliation-${jobId}.csv"`,
      },
    });
  }

  return NextResponse.json({
    job,
    rows: rows ?? [],
    errors: errors ?? [],
  });
}

/**
 * PATCH /api/imports/students/[jobId]
 * - remap: updates column mapping and re-validates staged rows
 * - reject_rows: marks selected rows as rejected
 * - approve: explicitly approves and executes idempotent import into `student_registry`
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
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
      { error: "Authorized staff access required." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = patchImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid import action payload." },
      { status: 400 }
    );
  }

  const { jobId } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: job } = await supabase
    .from("import_jobs")
    .select("*")
    .eq("id", jobId)
    .maybeSingle();

  if (!job) {
    return NextResponse.json(
      { error: "Import job not found." },
      { status: 404 }
    );
  }

  const jobRow = job as { id: string; campus_id: string; status: string };

  if (parsed.data.action === "reject_rows") {
    const nowIso = new Date().toISOString();
    await supabase
      .from("import_rows")
      .update({
        status: "skipped",
        reconciliation_action: "reject",
        rejected_by: access.user.id,
        rejected_at: nowIso,
        rejection_reason: parsed.data.reason,
      } as never)
      .eq("import_job_id", jobId)
      .in("id", parsed.data.rowIds);

    return NextResponse.json({ ok: true, rejectedCount: parsed.data.rowIds.length });
  }

  const { data: stagedRows } = await supabase
    .from("import_rows")
    .select("*")
    .eq("import_job_id", jobId)
    .order("row_number", { ascending: true });

  const catalog = await loadReferenceCatalog(supabase);

  if (parsed.data.action === "remap") {
    const mapping = parsed.data.columnMapping as ColumnMapping;
    const rawInputs = ((stagedRows ?? []) as Array<{
      row_number: number;
      raw_payload: Record<string, string>;
    }>).map((r) => ({
      rowNumber: r.row_number,
      rawPayload: r.raw_payload,
    }));

    const validated = validateImportRows(rawInputs, mapping, catalog);
    await supabase
      .from("import_validation_errors")
      .delete()
      .eq("import_job_id", jobId);

    for (let i = 0; i < validated.length; i++) {
      const vr = validated[i];
      const existingRow = (stagedRows ?? [])[i] as { id: string };
      await supabase
        .from("import_rows")
        .update({
          mapped_payload: vr.mappedPayload,
          validation_severity: vr.severity,
          reconciliation_action: vr.reconciliationAction,
          status: vr.status,
        } as never)
        .eq("id", existingRow.id);

      if (vr.issues.length > 0) {
        await supabase.from("import_validation_errors").insert(
          vr.issues.map((issue) => ({
            import_job_id: jobId,
            import_row_id: existingRow.id,
            field_name: issue.fieldName,
            error_code: issue.errorCode,
            error_message: `[${issue.severity}] ${issue.errorMessage}`,
          })) as never
        );
      }
    }

    const warningRows = validated.filter((r) => r.severity === "warning").length;
    const errorRows = validated.filter((r) => r.severity === "error").length;

    await supabase
      .from("import_jobs")
      .update({
        column_mapping: mapping,
        warning_rows: warningRows,
        error_rows: errorRows,
      } as never)
      .eq("id", jobId);

    return NextResponse.json({
      ok: true,
      warningRows,
      errorRows,
      preview: validated.slice(0, 100),
    });
  }

  // action === "approve": explicit approval required before idempotent import
  if (jobRow.status === "completed") {
    return NextResponse.json({
      ok: true,
      alreadyImported: true,
      reconciliation: (job as { reconciliation_summary?: unknown })
        .reconciliation_summary,
    });
  }

  const nowIso = new Date().toISOString();
  await supabase
    .from("import_jobs")
    .update({
      status: "importing",
      approved_by: access.user.id,
      approved_at: nowIso,
      started_at: nowIso,
    } as never)
    .eq("id", jobId);

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let rejectedCount = 0;

  const jobMapping = (job as { column_mapping?: ColumnMapping }).column_mapping ?? {};
  const activeRows = (stagedRows ?? []) as Array<{
    id: string;
    row_number: number;
    raw_payload: Record<string, string>;
    reconciliation_action: string | null;
    status: string;
  }>;

  const validated = validateImportRows(
    activeRows.map((r) => ({
      rowNumber: r.row_number,
      rawPayload: r.raw_payload,
    })),
    jobMapping,
    catalog
  );

  for (let i = 0; i < activeRows.length; i++) {
    const rowRecord = activeRows[i];
    const vr = validated[i];

    if (
      rowRecord.reconciliation_action === "reject" ||
      rowRecord.status === "invalid" ||
      vr.severity === "error" ||
      !vr.resolvedIds.campusId ||
      !vr.resolvedIds.programmeId ||
      !vr.resolvedIds.batchId
    ) {
      rejectedCount += 1;
      await supabase
        .from("import_rows")
        .update({ status: "skipped", reconciliation_action: "reject" } as never)
        .eq("id", rowRecord.id);
      continue;
    }

    if (vr.reconciliationAction === "skip") {
      skippedCount += 1;
      await supabase
        .from("import_rows")
        .update({
          status: "skipped",
          reconciliation_action: "skip",
          target_entity_id: vr.resolvedIds.existingStudentId ?? null,
        } as never)
        .eq("id", rowRecord.id);
      continue;
    }

    if (
      vr.reconciliationAction === "update" &&
      vr.resolvedIds.existingStudentId
    ) {
      // Only update non-verified records; verified records were marked 'skip' above.
      const { error: updErr } = await supabase
        .from("student_registry")
        .update({
          full_name: vr.mappedPayload.fullName,
          programme_id: vr.resolvedIds.programmeId,
          batch_id: vr.resolvedIds.batchId,
          academic_year: vr.mappedPayload.academicYear,
          updated_by: access.user.id,
        } as never)
        .eq("id", vr.resolvedIds.existingStudentId)
        .neq("verification_status", "verified");

      if (updErr) {
        rejectedCount += 1;
      } else {
        updatedCount += 1;
        await supabase
          .from("import_rows")
          .update({
            status: "imported",
            target_entity_id: vr.resolvedIds.existingStudentId,
          } as never)
          .eq("id", rowRecord.id);
      }
      continue;
    }

    // Create new pending student_registry record
    const { data: createdStudent, error: insErr } = await supabase
      .from("student_registry")
      .insert({
        campus_id: vr.resolvedIds.campusId,
        programme_id: vr.resolvedIds.programmeId,
        batch_id: vr.resolvedIds.batchId,
        roll_number: vr.mappedPayload.rollNumber,
        official_email: vr.mappedPayload.officialEmail,
        full_name: vr.mappedPayload.fullName,
        academic_year: vr.mappedPayload.academicYear,
        verification_status: "pending",
        created_by: access.user.id,
        updated_by: access.user.id,
      } as never)
      .select("id")
      .single();

    if (insErr || !createdStudent) {
      rejectedCount += 1;
      await supabase
        .from("import_rows")
        .update({ status: "invalid", reconciliation_action: "reject" } as never)
        .eq("id", rowRecord.id);
    } else {
      const targetId = (createdStudent as { id: string }).id;
      createdCount += 1;
      await supabase
        .from("import_rows")
        .update({
          status: "imported",
          target_entity_id: targetId,
        } as never)
        .eq("id", rowRecord.id);
      await supabase.from("student_registry_verifications").insert({
        student_id: targetId,
        campus_id: vr.resolvedIds.campusId,
        action: "created",
        previous_status: null,
        new_status: "pending",
        changed_fields: { import_job_id: jobId },
        notes: "Created via approved bulk student import",
        acted_by: access.user.id,
      } as never);
    }
  }

  const reconciliation = {
    created: createdCount,
    updated: updatedCount,
    skipped: skippedCount,
    rejected: rejectedCount,
  };

  await supabase
    .from("import_jobs")
    .update({
      status: rejectedCount > 0 ? "completed_with_errors" : "completed",
      processed_rows: createdCount + updatedCount + skippedCount,
      error_rows: rejectedCount,
      reconciliation_summary: reconciliation,
      completed_at: new Date().toISOString(),
    } as never)
    .eq("id", jobId);

  await supabase.from("audit_logs").insert({
    campus_id: jobRow.campus_id,
    actor_user_id: access.user.id,
    actor_role: staffRole,
    action: "student_import_approved_and_executed",
    resource_type: "import_job",
    resource_id: jobId,
    metadata: reconciliation,
  } as never);

  return NextResponse.json({
    ok: true,
    reconciliation,
  });
}

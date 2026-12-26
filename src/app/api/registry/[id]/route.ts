import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getUserAccessContext,
} from "@/lib/supabase";
import { updateStudentRegistrySchema } from "@/lib/validations/registry";

/**
 * GET /api/registry/[id]
 * Returns a single student registry record and its verification history.
 * Protected by RLS: only the owning student or authorized campus staff (`students.read`) can view.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const access = await getUserAccessContext();
  if (!access) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  if (!access.isEmailVerified) {
    return NextResponse.json(
      { error: "Email verification required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: record, error } = await supabase
    .from("student_registry")
    .select(
      "id, campus_id, programme_id, batch_id, user_id, roll_number, official_email, full_name, academic_year, enrollment_status, academic_standing, cgpa_verified, active_backlogs_count, is_final_year, is_placement_eligible, verification_status, verified_by, verified_at, created_at, updated_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !record) {
    return NextResponse.json(
      { error: "Student registry record not found or access denied." },
      { status: 404 }
    );
  }

  const { data: history } = await supabase
    .from("student_registry_verifications")
    .select(
      "id, action, previous_status, new_status, changed_fields, notes, acted_by, acted_at"
    )
    .eq("student_id", id)
    .order("acted_at", { ascending: false });

  return NextResponse.json({
    record,
    verificationHistory: history ?? [],
  });
}

/**
 * PATCH /api/registry/[id]
 * Authorized staff (`students.verify` in the student's campus) updates verification status
 * or applies institutional record corrections, recording the action in `student_registry_verifications`.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const access = await getUserAccessContext();
  if (!access) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  if (!access.isEmailVerified) {
    return NextResponse.json(
      { error: "Email verification required." },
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

  const parsed = updateStudentRegistrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid student registry update payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: existing, error: fetchError } = await supabase
    .from("student_registry")
    .select("id, campus_id, verification_status")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json(
      { error: "Student registry record not found or access denied." },
      { status: 404 }
    );
  }

  const currentRow = existing as {
    id: string;
    campus_id: string;
    verification_status: "pending" | "verified" | "rejected" | "inactive";
  };

  const nowIso = new Date().toISOString();
  const updatePayload: Record<string, unknown> = {
    updated_by: access.user.id,
  };

  if (parsed.data.fullName !== undefined) {
    updatePayload.full_name = parsed.data.fullName;
  }
  if (parsed.data.rollNumber !== undefined) {
    updatePayload.roll_number = parsed.data.rollNumber;
  }
  if (parsed.data.officialEmail !== undefined) {
    updatePayload.official_email = parsed.data.officialEmail.toLowerCase();
  }
  if (parsed.data.campusId !== undefined) {
    updatePayload.campus_id = parsed.data.campusId;
  }
  if (parsed.data.programmeId !== undefined) {
    updatePayload.programme_id = parsed.data.programmeId;
  }
  if (parsed.data.batchId !== undefined) {
    updatePayload.batch_id = parsed.data.batchId;
  }
  if (parsed.data.academicYear !== undefined) {
    updatePayload.academic_year = parsed.data.academicYear;
  }
  if (parsed.data.enrollmentStatus !== undefined) {
    updatePayload.enrollment_status = parsed.data.enrollmentStatus;
  }
  if (parsed.data.academicStanding !== undefined) {
    updatePayload.academic_standing = parsed.data.academicStanding;
  }
  if (parsed.data.cgpaVerified !== undefined) {
    updatePayload.cgpa_verified = parsed.data.cgpaVerified;
  }
  if (parsed.data.activeBacklogsCount !== undefined) {
    updatePayload.active_backlogs_count = parsed.data.activeBacklogsCount;
  }
  if (parsed.data.isFinalYear !== undefined) {
    updatePayload.is_final_year = parsed.data.isFinalYear;
  }
  if (parsed.data.isPlacementEligible !== undefined) {
    updatePayload.is_placement_eligible = parsed.data.isPlacementEligible;
  }
  if (parsed.data.verificationStatus !== undefined) {
    updatePayload.verification_status = parsed.data.verificationStatus;
    if (parsed.data.verificationStatus === "verified") {
      updatePayload.verified_by = access.user.id;
      updatePayload.verified_at = nowIso;
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from("student_registry")
    .update(updatePayload as never)
    .eq("id", id)
    .select("*")
    .single();

  if (updateError || !updated) {
    const code = (updateError as { code?: string } | null)?.code;
    if (code === "23505") {
      return NextResponse.json(
        {
          error:
            "Duplicate student identity: roll number or official email already exists in this campus.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Unable to update student registry record (check permissions)." },
      { status: 403 }
    );
  }

  const nextStatus =
    parsed.data.verificationStatus ?? currentRow.verification_status;
  let action:
    | "verified"
    | "rejected"
    | "deactivated"
    | "reactivated"
    | "corrected" = "corrected";

  if (parsed.data.verificationStatus && parsed.data.verificationStatus !== currentRow.verification_status) {
    if (parsed.data.verificationStatus === "verified") {
      action =
        currentRow.verification_status === "inactive"
          ? "reactivated"
          : "verified";
    } else if (parsed.data.verificationStatus === "rejected") {
      action = "rejected";
    } else if (parsed.data.verificationStatus === "inactive") {
      action = "deactivated";
    }
  }

  await supabase.from("student_registry_verifications").insert({
    student_id: id,
    campus_id: currentRow.campus_id,
    action,
    previous_status: currentRow.verification_status,
    new_status: nextStatus,
    changed_fields: updatePayload,
    notes: parsed.data.notes ?? null,
    acted_by: access.user.id,
  } as never);

  return NextResponse.json({ ok: true, record: updated });
}

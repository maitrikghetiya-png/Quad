import { NextResponse } from "next/server";
import { getUserAccessContext } from "@/lib/supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import { reviewChangeRequestSchema } from "@/lib/validations/profile";
import type { UserRole } from "@/types";

const APPROVAL_ROLES: readonly UserRole[] = [
  "faculty_admin",
  "student_success",
  "placement_coordinator",
  "director",
  "super_admin",
] as const;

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

  const approverRole = access.roles.find((role) =>
    APPROVAL_ROLES.includes(role)
  );
  if (!approverRole) {
    return NextResponse.json(
      {
        error:
          "Only authorized institutional staff can approve or reject identity changes.",
      },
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

  const parsed = reviewChangeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review decision payload." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const admin = createAdminClient();

  const { data: changeReq, error: fetchError } = await admin
    .from("profile_change_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !changeReq) {
    return NextResponse.json(
      { error: "Profile change request not found." },
      { status: 404 }
    );
  }

  const reqRow = changeReq as {
    id: string;
    user_id: string;
    campus_id: string;
    target_profile_type: "student" | "staff";
    requested_changes: Record<string, unknown>;
    status: string;
  };

  if (reqRow.status !== "pending") {
    return NextResponse.json(
      { error: "This change request has already been reviewed." },
      { status: 409 }
    );
  }

  if (
    approverRole !== "super_admin" &&
    !access.campusIds.includes(reqRow.campus_id)
  ) {
    return NextResponse.json(
      { error: "Cross-campus approval requires explicit campus permission." },
      { status: 403 }
    );
  }

  const nowIso = new Date().toISOString();

  if (parsed.data.decision === "approved") {
    const changes = reqRow.requested_changes;
    if (reqRow.target_profile_type === "student") {
      const studentUpdate: Record<string, unknown> = {
        updated_by: access.user.id,
        verification_status: "verified",
        verified_by: access.user.id,
        verified_at: nowIso,
      };
      if (typeof changes.fullName === "string") {
        studentUpdate.full_name = changes.fullName;
      }
      if (typeof changes.rollNumber === "string") {
        studentUpdate.roll_number = changes.rollNumber;
      }
      if (typeof changes.campusId === "string") {
        studentUpdate.campus_id = changes.campusId;
      }
      if (typeof changes.programmeId === "string") {
        studentUpdate.programme_id = changes.programmeId;
      }
      if (typeof changes.batchId === "string") {
        studentUpdate.batch_id = changes.batchId;
      }
      if (typeof changes.academicYear === "number") {
        studentUpdate.academic_year = changes.academicYear;
      }

      const { error: applyError } = await admin
        .from("student_registry")
        .update(studentUpdate as never)
        .eq("user_id", reqRow.user_id);

      if (applyError) {
        return NextResponse.json(
          { error: "Failed to apply approved student identity changes." },
          { status: 400 }
        );
      }
    } else {
      const staffUpdate: Record<string, unknown> = {
        updated_by: access.user.id,
        verification_status: "verified",
        verified_by: access.user.id,
        verified_at: nowIso,
      };
      if (typeof changes.designation === "string") {
        staffUpdate.designation = changes.designation;
      }
      if (typeof changes.department === "string") {
        staffUpdate.department = changes.department;
      }
      if (typeof changes.campusId === "string") {
        staffUpdate.campus_id = changes.campusId;
      }

      const { error: applyError } = await admin
        .from("staff_profiles")
        .update(staffUpdate as never)
        .eq("user_id", reqRow.user_id);

      if (applyError) {
        return NextResponse.json(
          { error: "Failed to apply approved staff identity changes." },
          { status: 400 }
        );
      }
    }
  }

  const { data: updatedRequest, error: updateError } = await admin
    .from("profile_change_requests")
    .update({
      status: parsed.data.decision,
      reviewed_by: access.user.id,
      reviewed_at: nowIso,
      review_notes: parsed.data.reviewNotes ?? null,
    } as never)
    .eq("id", id)
    .select(
      "id, user_id, campus_id, target_profile_type, status, reviewed_by, reviewed_at, review_notes"
    )
    .single();

  if (updateError) {
    return NextResponse.json(
      { error: "Unable to record change request decision." },
      { status: 400 }
    );
  }

  await admin.from("audit_logs").insert({
    campus_id: reqRow.campus_id,
    actor_user_id: access.user.id,
    actor_role: approverRole,
    action: `profile_change_request_${parsed.data.decision}`,
    resource_type: "profile_change_request",
    resource_id: id,
    metadata: {
      target_user_id: reqRow.user_id,
      target_profile_type: reqRow.target_profile_type,
      requested_changes: reqRow.requested_changes,
    },
  } as never);

  return NextResponse.json({ ok: true, request: updatedRequest });
}

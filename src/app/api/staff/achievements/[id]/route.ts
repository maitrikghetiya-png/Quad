import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getUserAccessContext,
} from "@/lib/supabase";
import { writeAuditLog } from "@/lib/audit/logger";
import { staffReviewAchievementSchema } from "@/lib/validations/achievements";
import type { UserRole } from "@/types";

const VERIFY_ROLES: readonly UserRole[] = [
  "placement_coordinator",
  "student_success",
  "faculty_admin",
];

/**
 * PATCH /api/staff/achievements/[id]
 * Authorized campus staff (`students.verify`) approves or rejects student achievement submissions.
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
  const staffRole = access.roles.find((r) => VERIFY_ROLES.includes(r));
  if (!access.isEmailVerified || !staffRole) {
    return NextResponse.json(
      { error: "Authorized campus staff access required." },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => null)) as unknown;
  const parsed = staffReviewAchievementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review decision payload." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: updated, error } = await supabase
    .from("student_achievements")
    .update({
      verification_status: parsed.data.decision,
      verified_by: access.user.id,
      verified_at: new Date().toISOString(),
      review_notes: parsed.data.reviewNotes ?? null,
    } as never)
    .eq("id", id)
    .select("id, campus_id, student_id, verification_status, verified_at")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Achievement not found or campus authorization denied." },
      { status: 403 }
    );
  }

  const row = updated as { id: string; campus_id: string; student_id: string };
  await writeAuditLog({
    campusId: row.campus_id,
    actorUserId: access.user.id,
    actorRole: staffRole,
    action: `achievement_${parsed.data.decision}`,
    resourceType: "student_achievement",
    resourceId: row.id,
    metadata: { student_id: row.student_id },
  });

  return NextResponse.json({ ok: true, achievement: updated });
}

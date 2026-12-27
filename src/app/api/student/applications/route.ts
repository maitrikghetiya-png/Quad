import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";
import { evaluateAuthoritativeDriveEligibility } from "@/lib/student/drive-eligibility";
import type { DriveTier } from "@/types";

const applySchema = z
  .object({
    driveId: z.string().uuid(),
  })
  .strict();

/**
 * POST /api/student/applications
 * Revalidates all campus, deadline, academic, and applied Trust Score eligibility on the server
 * before inserting a student application. Ignores any client-side eligibility assertions.
 */
export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid application request payload." },
        { status: 400 }
      );
    }

    const { driveId } = parsed.data;

    const { data: registryRaw } = await supabase
      .from("student_registry")
      .select(
        "id, campus_id, verification_status, is_placement_eligible, cgpa_verified, active_backlogs_count, is_final_year"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    const reg = registryRaw as {
      id: string;
      campus_id: string;
      verification_status: string;
      is_placement_eligible: boolean;
      cgpa_verified: number | null;
      active_backlogs_count: number;
      is_final_year: boolean;
    } | null;

    if (!reg) {
      return NextResponse.json(
        { error: "Student institutional record not found." },
        { status: 404 }
      );
    }

    const [
      { data: driveRaw },
      { data: targetCampusesRaw },
      { data: trustRaw },
      { data: pausesRaw },
      { data: existingAppRaw },
      { data: profileRaw },
    ] = await Promise.all([
      supabase
        .from("placement_drives")
        .select(
          "id, campus_id, drive_tier, status, application_deadline, eligibility_criteria"
        )
        .eq("id", driveId)
        .maybeSingle(),
      supabase
        .from("drive_target_campuses")
        .select("campus_id")
        .eq("drive_id", driveId),
      supabase
        .from("trust_accounts")
        .select("current_score")
        .eq("student_id", reg.id)
        .maybeSingle(),
      supabase
        .from("pause_periods")
        .select("id")
        .eq("student_id", reg.id)
        .eq("status", "active")
        .limit(1),
      supabase
        .from("applications")
        .select("id")
        .eq("drive_id", driveId)
        .eq("student_id", reg.id)
        .maybeSingle(),
      supabase
        .from("student_profiles")
        .select("active_cv_storage_key")
        .eq("student_id", reg.id)
        .maybeSingle(),
    ]);

    const drive = driveRaw as {
      id: string;
      campus_id: string | null;
      drive_tier: DriveTier;
      status: string;
      application_deadline: string;
      eligibility_criteria: Record<string, unknown> | null;
    } | null;

    if (!drive) {
      return NextResponse.json(
        { error: "Placement drive not found or not accessible for your campus." },
        { status: 404 }
      );
    }

    const evalResult = evaluateAuthoritativeDriveEligibility({
      driveStatus: drive.status,
      driveTier: drive.drive_tier,
      applicationDeadline: drive.application_deadline,
      driveCampusId: drive.campus_id,
      targetCampusIds: (
        (targetCampusesRaw ?? []) as Array<{ campus_id: string }>
      ).map((t) => t.campus_id),
      eligibilityCriteria: drive.eligibility_criteria,
      studentCampusId: reg.campus_id,
      verificationStatus: reg.verification_status,
      isPlacementEligible: reg.is_placement_eligible,
      cgpaVerified: reg.cgpa_verified,
      activeBacklogsCount: reg.active_backlogs_count,
      isFinalYear: reg.is_final_year,
      appliedTrustScore:
        trustRaw && typeof (trustRaw as { current_score?: number }).current_score === "number"
          ? Number((trustRaw as { current_score: number }).current_score)
          : null,
      hasActivePause: (pausesRaw ?? []).length > 0,
      alreadyApplied: Boolean(existingAppRaw),
    });

    if (!evalResult.canApply) {
      return NextResponse.json(
        {
          error: evalResult.reasons[0] ?? "Not eligible to apply for this drive.",
          reasons: evalResult.reasons,
          status: evalResult.status,
        },
        { status: evalResult.status === "unavailable" ? 409 : 403 }
      );
    }

    const cvSnapshot =
      (profileRaw as { active_cv_storage_key?: string | null } | null)
        ?.active_cv_storage_key ?? null;

    const { data: created, error: insertError } = await supabase
      .from("applications")
      .insert({
        drive_id: driveId,
        student_id: reg.id,
        campus_id: reg.campus_id,
        status: "submitted",
        cv_storage_key_snapshot: cvSnapshot,
        updated_by: user.id,
      } as never)
      .select("id, drive_id, status, submitted_at")
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: "Unable to submit application." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ok: true, application: created },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to submit application." },
      { status: 500 }
    );
  }
}

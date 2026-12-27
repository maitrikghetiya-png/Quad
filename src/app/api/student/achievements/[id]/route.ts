import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";
import { updatePendingAchievementSchema } from "@/lib/validations/achievements";

/**
 * PATCH /api/student/achievements/[id]
 * Allows the owning student to edit ONLY pending achievement submissions.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();
    const { id } = await context.params;

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = updatePendingAchievementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid achievement update payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { data: registry } = await supabase
      .from("student_registry")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    const studentId = (registry as { id?: string } | null)?.id;
    if (!studentId) {
      return NextResponse.json(
        { error: "Student record not found." },
        { status: 404 }
      );
    }

    const { data: existingRaw } = await supabase
      .from("student_achievements")
      .select("id, verification_status")
      .eq("id", id)
      .eq("student_id", studentId)
      .maybeSingle();

    const existing = existingRaw as {
      id: string;
      verification_status: string;
    } | null;

    if (!existing) {
      return NextResponse.json(
        { error: "Achievement not found or access denied." },
        { status: 404 }
      );
    }

    if (existing.verification_status !== "pending") {
      return NextResponse.json(
        {
          error:
            "Only pending achievement submissions can be edited by students.",
        },
        { status: 409 }
      );
    }

    const updatePayload: Record<string, unknown> = {};
    if (parsed.data.category !== undefined) {
      updatePayload.category = parsed.data.category;
    }
    if (parsed.data.title !== undefined) {
      updatePayload.title = parsed.data.title;
    }
    if (parsed.data.issuerOrOrganizer !== undefined) {
      updatePayload.issuer_or_organizer = parsed.data.issuerOrOrganizer;
    }
    if (parsed.data.achievedOn !== undefined) {
      updatePayload.achieved_on = parsed.data.achievedOn;
    }
    if (parsed.data.description !== undefined) {
      updatePayload.description = parsed.data.description;
    }
    if (parsed.data.externalUrl !== undefined) {
      updatePayload.external_url = parsed.data.externalUrl || null;
    }
    if (parsed.data.proofStorageKey !== undefined) {
      updatePayload.proof_storage_key = parsed.data.proofStorageKey;
    }

    const { data: updated, error } = await supabase
      .from("student_achievements")
      .update(updatePayload as never)
      .eq("id", id)
      .eq("student_id", studentId)
      .eq("verification_status", "pending")
      .select(
        "id, category, title, issuer_or_organizer, achieved_on, description, external_url, proof_storage_key, verification_status, updated_at"
      )
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to update achievement." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, achievement: updated });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to update achievement." },
      { status: 500 }
    );
  }
}

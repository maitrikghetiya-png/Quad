import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";

const withdrawSchema = z
  .object({
    action: z.literal("withdraw"),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

/**
 * PATCH /api/student/applications/[id]
 * Allows the owning student to withdraw a submitted/shortlisted application.
 * Students can NEVER set status to shortlisted, in_interview, offered, or rejected.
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
    const parsed = withdrawSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Students may only withdraw their own applications." },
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

    const { data: existingApp } = await supabase
      .from("applications")
      .select("id, status")
      .eq("id", id)
      .eq("student_id", studentId)
      .maybeSingle();

    const app = existingApp as { id: string; status: string } | null;
    if (!app) {
      return NextResponse.json(
        { error: "Application not found or access denied." },
        { status: 404 }
      );
    }

    if (app.status !== "submitted" && app.status !== "shortlisted") {
      return NextResponse.json(
        {
          error: `Applications in "${app.status.replace("_", " ")}" status cannot be withdrawn directly.`,
        },
        { status: 409 }
      );
    }

    const { data: updated, error } = await supabase
      .from("applications")
      .update({
        status: "withdrawn",
        withdrawn_at: new Date().toISOString(),
        withdrawal_reason: parsed.data.reason ?? null,
        updated_by: user.id,
      } as never)
      .eq("id", id)
      .eq("student_id", studentId)
      .select("id, status, withdrawn_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to withdraw application." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, application: updated });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to update application." },
      { status: 500 }
    );
  }
}

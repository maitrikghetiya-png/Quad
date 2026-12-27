import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";

const disputeSchema = z
  .object({
    attendanceRecordId: z.string().uuid(),
    reasonCategory: z.enum([
      "technical_checkin_issue",
      "medical",
      "approved_academic_conflict",
      "official_duty",
      "grace_pass_request",
      "other_valid_reason",
    ]),
    explanation: z
      .string()
      .trim()
      .min(10, "Please provide at least 10 characters explaining the discrepancy.")
      .max(1000),
  })
  .strict();

/**
 * POST /api/student/attendance-disputes
 * Submits an attendance dispute for authorized staff review.
 * Never mutates attendance_records directly and never triggers Trust Score deductions.
 */
export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = disputeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid attendance dispute submission.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { data: registryRaw } = await supabase
      .from("student_registry")
      .select("id, campus_id")
      .eq("user_id", user.id)
      .maybeSingle();

    const reg = registryRaw as { id: string; campus_id: string } | null;
    if (!reg) {
      return NextResponse.json(
        { error: "Student record not found." },
        { status: 404 }
      );
    }

    const { data: recordRaw } = await supabase
      .from("attendance_records")
      .select("id, student_id, campus_id")
      .eq("id", parsed.data.attendanceRecordId)
      .eq("student_id", reg.id)
      .maybeSingle();

    if (!recordRaw) {
      return NextResponse.json(
        { error: "Attendance record not found or access denied." },
        { status: 404 }
      );
    }

    const { data: existingOpen } = await supabase
      .from("attendance_disputes")
      .select("id")
      .eq("attendance_record_id", parsed.data.attendanceRecordId)
      .in("status", ["submitted", "under_review"])
      .maybeSingle();

    if (existingOpen) {
      return NextResponse.json(
        {
          error:
            "An open dispute already exists for this attendance record.",
        },
        { status: 409 }
      );
    }

    const { data: created, error } = await supabase
      .from("attendance_disputes")
      .insert({
        attendance_record_id: parsed.data.attendanceRecordId,
        student_id: reg.id,
        campus_id: reg.campus_id,
        reason_category: parsed.data.reasonCategory,
        student_explanation: parsed.data.explanation,
        evidence_is_medical: parsed.data.reasonCategory === "medical",
        status: "submitted",
      } as never)
      .select("id, status, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to submit attendance dispute." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, dispute: created }, { status: 201 });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to submit attendance dispute." },
      { status: 500 }
    );
  }
}

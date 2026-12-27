import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";

const concernPayloadSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("general_concern"),
      category: z.enum([
        "wellbeing_support",
        "placement_concern",
        "trust_score_query",
        "speaking_up",
        "other",
      ]),
      summary: z
        .string()
        .trim()
        .min(10, "Please describe your concern (at least 10 characters).")
        .max(1500),
    })
    .strict(),
  z
    .object({
      kind: z.literal("appeal"),
      decisionId: z.string().uuid(),
      grounds: z
        .string()
        .trim()
        .min(15, "Please explain the grounds for your appeal (min 15 characters).")
        .max(2000),
    })
    .strict(),
  z
    .object({
      kind: z.literal("notice_response"),
      noticeId: z.string().uuid(),
      responseText: z
        .string()
        .trim()
        .min(10, "Please provide a response (at least 10 characters).")
        .max(2000),
    })
    .strict(),
]);

export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = concernPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid submission payload.",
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

    if (parsed.data.kind === "general_concern") {
      const { data: created, error } = await supabase
        .from("welfare_checkins")
        .insert({
          student_id: reg.id,
          campus_id: reg.campus_id,
          category: parsed.data.category,
          summary: parsed.data.summary,
          is_confidential: true,
          status: "open",
        } as never)
        .select("id, category, status, created_at")
        .single();

      if (error) {
        return NextResponse.json(
          { error: "Unable to submit student concern." },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true, concern: created }, { status: 201 });
    }

    if (parsed.data.kind === "notice_response") {
      const { data: noticeRaw } = await supabase
        .from("notices")
        .select("id, case_id")
        .eq("id", parsed.data.noticeId)
        .eq("student_id", reg.id)
        .maybeSingle();

      const notice = noticeRaw as { id: string; case_id: string } | null;
      if (!notice) {
        return NextResponse.json(
          { error: "Notice not found or access denied." },
          { status: 404 }
        );
      }

      const { data: created, error } = await supabase
        .from("case_responses")
        .insert({
          notice_id: notice.id,
          case_id: notice.case_id,
          campus_id: reg.campus_id,
          student_id: reg.id,
          response_text: parsed.data.responseText,
        } as never)
        .select("id, submitted_at")
        .single();

      if (error) {
        return NextResponse.json(
          { error: "Unable to submit notice response." },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true, response: created }, { status: 201 });
    }

    // kind === "appeal"
    const { data: decisionRaw } = await supabase
      .from("case_decisions")
      .select("id, case_id")
      .eq("id", parsed.data.decisionId)
      .eq("student_id", reg.id)
      .maybeSingle();

    const decision = decisionRaw as { id: string; case_id: string } | null;
    if (!decision) {
      return NextResponse.json(
        { error: "Case decision not found or access denied." },
        { status: 404 }
      );
    }

    const { data: created, error } = await supabase
      .from("appeals")
      .insert({
        decision_id: decision.id,
        case_id: decision.case_id,
        campus_id: reg.campus_id,
        student_id: reg.id,
        grounds: parsed.data.grounds,
        status: "submitted",
      } as never)
      .select("id, status, submitted_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to submit appeal." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, appeal: created }, { status: 201 });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to submit concern or appeal." },
      { status: 500 }
    );
  }
}

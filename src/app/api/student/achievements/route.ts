import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";
import { createAchievementSchema } from "@/lib/validations/achievements";

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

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

    const { data, error } = await supabase
      .from("student_achievements")
      .select(
        "id, category, title, issuer_or_organizer, achieved_on, description, external_url, proof_storage_key, verification_status, verified_at, review_notes, created_at, updated_at"
      )
      .eq("student_id", studentId)
      .order("achieved_on", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "Unable to load achievements." },
        { status: 400 }
      );
    }

    return NextResponse.json({ achievements: data ?? [] });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to load achievements." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = createAchievementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid achievement submission.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { data: registry } = await supabase
      .from("student_registry")
      .select("id, campus_id")
      .eq("user_id", user.id)
      .maybeSingle();

    const reg = registry as { id: string; campus_id: string } | null;
    if (!reg) {
      return NextResponse.json(
        { error: "Student record not found." },
        { status: 404 }
      );
    }

    // Always force verification_status = 'pending'; students can never self-verify.
    const { data: created, error } = await supabase
      .from("student_achievements")
      .insert({
        student_id: reg.id,
        campus_id: reg.campus_id,
        category: parsed.data.category,
        title: parsed.data.title,
        issuer_or_organizer: parsed.data.issuerOrOrganizer ?? null,
        achieved_on: parsed.data.achievedOn,
        description: parsed.data.description ?? null,
        external_url: parsed.data.externalUrl || null,
        proof_storage_key: parsed.data.proofStorageKey ?? null,
        verification_status: "pending",
      } as never)
      .select(
        "id, category, title, issuer_or_organizer, achieved_on, description, external_url, proof_storage_key, verification_status, created_at, updated_at"
      )
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to submit achievement." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, achievement: created }, { status: 201 });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to submit achievement." },
      { status: 500 }
    );
  }
}

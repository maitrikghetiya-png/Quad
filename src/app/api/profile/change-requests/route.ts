import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";
import { institutionalChangeRequestSchema } from "@/lib/validations/profile";

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("profile_change_requests")
      .select(
        "id, campus_id, target_profile_type, requested_changes, reason, status, reviewed_at, review_notes, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "Unable to load profile change requests." },
        { status: 400 }
      );
    }

    return NextResponse.json({ requests: data ?? [] });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to load profile change requests." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const parsed = institutionalChangeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid institutional identity change request.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    let campusId: string | null = null;
    if (parsed.data.targetProfileType === "student") {
      const { data: registry } = await supabase
        .from("student_registry")
        .select("campus_id")
        .eq("user_id", user.id)
        .maybeSingle();
      campusId = (registry as { campus_id?: string } | null)?.campus_id ?? null;
    } else {
      const { data: staff } = await supabase
        .from("staff_profiles")
        .select("campus_id")
        .eq("user_id", user.id)
        .maybeSingle();
      campusId = (staff as { campus_id?: string } | null)?.campus_id ?? null;
    }

    if (!campusId) {
      return NextResponse.json(
        {
          error:
            "A verified campus-linked profile is required before requesting institutional changes.",
        },
        { status: 400 }
      );
    }

    const { data: created, error } = await supabase
      .from("profile_change_requests")
      .insert({
        user_id: user.id,
        campus_id: campusId,
        target_profile_type: parsed.data.targetProfileType,
        requested_changes: parsed.data.requestedChanges,
        reason: parsed.data.reason,
        status: "pending",
      } as never)
      .select(
        "id, campus_id, target_profile_type, requested_changes, reason, status, created_at"
      )
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to submit institutional change request." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, request: created }, { status: 201 });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to submit institutional change request." },
      { status: 500 }
    );
  }
}

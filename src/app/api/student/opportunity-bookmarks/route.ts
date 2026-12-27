import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";

const bookmarkSchema = z.object({
  driveId: z.string().uuid(),
});

export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = bookmarkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid driveId." }, { status: 400 });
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

    const { error } = await supabase
      .from("opportunity_bookmarks")
      .upsert(
        { student_id: studentId, drive_id: parsed.data.driveId } as never,
        { onConflict: "student_id,drive_id" }
      );

    if (error) {
      return NextResponse.json(
        { error: "Unable to bookmark opportunity." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, bookmarked: true }, { status: 201 });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to bookmark opportunity." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = bookmarkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid driveId." }, { status: 400 });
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

    const { error } = await supabase
      .from("opportunity_bookmarks")
      .delete()
      .eq("student_id", studentId)
      .eq("drive_id", parsed.data.driveId);

    if (error) {
      return NextResponse.json(
        { error: "Unable to remove bookmark." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, bookmarked: false });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to remove bookmark." },
      { status: 500 }
    );
  }
}

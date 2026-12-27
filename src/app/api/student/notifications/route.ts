import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";

const markReadSchema = z
  .object({
    action: z.enum(["mark_read", "mark_all_read"]),
    notificationId: z.string().uuid().optional(),
  })
  .strict();

export async function PATCH(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = markReadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid notification update payload." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();

    if (parsed.data.action === "mark_all_read") {
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: nowIso } as never)
        .eq("recipient_user_id", user.id)
        .is("read_at", null);

      if (error) {
        return NextResponse.json(
          { error: "Unable to mark notifications as read." },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true, readAt: nowIso });
    }

    if (!parsed.data.notificationId) {
      return NextResponse.json(
        { error: "notificationId is required." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("notifications")
      .update({ read_at: nowIso } as never)
      .eq("id", parsed.data.notificationId)
      .eq("recipient_user_id", user.id);

    if (error) {
      return NextResponse.json(
        { error: "Unable to mark notification as read." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, readAt: nowIso });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to update notifications." },
      { status: 500 }
    );
  }
}

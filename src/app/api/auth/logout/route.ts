import { NextResponse } from "next/server";
import { createServerSupabaseClient, getCurrentUser } from "@/lib/supabase";
import { writeAuditLog } from "@/lib/audit/logger";
import { getClientIp } from "@/lib/auth/rate-limit";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return NextResponse.json(
      { error: "Unable to sign out cleanly. Please try again." },
      { status: 500 }
    );
  }

  if (user) {
    await writeAuditLog({
      actorUserId: user.id,
      action: "auth_logout",
      resourceType: "auth_session",
      ipAddress: getClientIp(request),
    });
  }

  return NextResponse.json({ ok: true, redirectTo: "/login" });
}

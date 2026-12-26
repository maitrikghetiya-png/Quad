import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { writeAuditLog } from "@/lib/audit/logger";

const UPDATE_MAX_ATTEMPTS = 5;
const UPDATE_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(
    `reset-password:${ip}`,
    UPDATE_MAX_ATTEMPTS,
    UPDATE_WINDOW_MS
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait before trying again." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid matching password (min. 8 characters)." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      {
        error:
          "Your password reset session has expired or is invalid. Please request a new reset link.",
      },
      { status: 401 }
    );
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return NextResponse.json(
      {
        error:
          "Unable to update password. Please ensure it meets security requirements and try again.",
      },
      { status: 400 }
    );
  }

  await writeAuditLog({
    actorUserId: user.id,
    action: "auth_password_updated",
    resourceType: "auth_user",
    resourceId: user.id,
    ipAddress: ip,
  });

  return NextResponse.json({
    ok: true,
    message: "Your password has been updated. You can now continue.",
    redirectTo: "/dashboard",
  });
}

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { loginSchema } from "@/lib/validations/auth";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { createCorrelationId, writeAuditLog } from "@/lib/audit/logger";

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const ip = getClientIp(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email address and password." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const rateLimit = checkRateLimit(
    `login:${ip}:${email}`,
    LOGIN_MAX_ATTEMPTS,
    LOGIN_WINDOW_MS
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many sign-in attempts. Please wait before trying again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  const correlationId = createCorrelationId();
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (error) {
    await writeAuditLog({
      action: "auth_login_failed",
      resourceType: "auth_session",
      correlationId,
      ipAddress: ip,
      metadata: { reason: error.code ?? "invalid_credentials" },
    });
    const message = error.message.toLowerCase();
    if (message.includes("email not confirmed")) {
      return NextResponse.json(
        {
          error:
            "Your email address is not verified yet. Please check your inbox for the verification link.",
        },
        { status: 403 }
      );
    }
    if (error.status === 429) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please try again shortly." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  if (!data.user?.email_confirmed_at) {
    await writeAuditLog({
      actorUserId: data.user?.id ?? null,
      action: "auth_login_unverified_blocked",
      resourceType: "auth_session",
      correlationId,
      ipAddress: ip,
    });
    await supabase.auth.signOut();
    return NextResponse.json(
      {
        error:
          "Your email address must be verified before accessing QUAD CSE.",
      },
      { status: 403 }
    );
  }

  const { data: aalData } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  const mfaRequired =
    aalData?.nextLevel === "aal2" && aalData?.currentLevel !== "aal2";

  await writeAuditLog({
    actorUserId: data.user.id,
    action: "auth_login_succeeded",
    resourceType: "auth_session",
    correlationId,
    ipAddress: ip,
    metadata: { mfa_required: mfaRequired },
  });

  return NextResponse.json({
    ok: true,
    redirectTo: "/dashboard",
    mfaRequired,
  });
}

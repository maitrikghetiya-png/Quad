import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { registerSchema } from "@/lib/validations/auth";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";

const REGISTER_MAX_ATTEMPTS = 5;
const REGISTER_WINDOW_MS = 15 * 60 * 1000;

function getAllowedEmailDomains(): string[] {
  const raw = process.env.ALLOWED_INSTITUTIONAL_EMAIL_DOMAINS;
  if (!raw) return [];
  return raw
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please review and correct the registration fields." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const rateLimit = checkRateLimit(
    `register:${ip}:${email}`,
    REGISTER_MAX_ATTEMPTS,
    REGISTER_WINDOW_MS
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many registration attempts. Please wait before trying again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  // Registration remains restricted until institutional email domains are explicitly configured.
  const allowedDomains = getAllowedEmailDomains();
  if (allowedDomains.length === 0) {
    return NextResponse.json(
      {
        error:
          "Self-registration is currently restricted until official institutional email domains and roster verification rules are configured. Contact your campus administrator.",
      },
      { status: 403 }
    );
  }

  const emailDomain = email.split("@")[1] ?? "";
  if (!allowedDomains.includes(emailDomain)) {
    return NextResponse.json(
      {
        error:
          "Please use an approved institutional email domain to register.",
      },
      { status: 403 }
    );
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  const emailRedirectTo = `${siteUrl.replace(/\/$/, "")}/auth/callback?next=/dashboard`;

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signUp({
    email,
    password: parsed.data.password,
    options: {
      emailRedirectTo,
      // Store only non-privileged self-reported metadata; never assign staff or admin roles here.
      data: {
        full_name: parsed.data.fullName,
        requested_campus: parsed.data.campus,
        student_roll_number: parsed.data.studentId,
      },
    },
  });

  if (error) {
    if (error.status === 429) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Unable to complete registration. Please check your details." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    message:
      "Registration submitted. Please verify your email address via the confirmation link sent to your inbox before signing in.",
  });
}

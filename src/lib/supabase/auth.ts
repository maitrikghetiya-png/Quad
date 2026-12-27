import { cookies } from "next/headers";
import type {
  AuthenticatorAssuranceLevels,
  User,
} from "@supabase/supabase-js";
import type { UserRole } from "@/types";
import { createClient } from "./server";
import { isSupabasePublicEnvConfigured } from "./env";
import { normalizeSupabaseError, SupabaseServiceError } from "./errors";

export const PRIVILEGED_STAFF_ROLES: readonly UserRole[] = [
  "placement_coordinator",
  "head_of_partnerships",
  "student_success",
  "faculty_admin",
  "conduct_panel",
  "appeals_committee",
  "director",
  "super_admin",
] as const;

export interface MfaStatus {
  currentLevel: AuthenticatorAssuranceLevels | null;
  nextLevel: AuthenticatorAssuranceLevels | null;
  hasVerifiedTotp: boolean;
  needsMfaVerification: boolean;
}

export interface UserAccessContext {
  user: User;
  isEmailVerified: boolean;
  roles: UserRole[];
  campusIds: string[];
  isPrivilegedStaff: boolean;
  mfa: MfaStatus;
}

/**
 * Returns the currently authenticated Supabase user, or null if unauthenticated.
 */
export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabasePublicEnvConfigured()) {
    await cookies();
    return null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    // Missing session is expected on public routes; return null cleanly.
    if (error.status === 400 || error.status === 401) {
      return null;
    }
    throw normalizeSupabaseError(error, "Failed to verify current user.");
  }

  return data.user ?? null;
}

/**
 * Checks whether the authenticated Supabase user has confirmed their email address.
 */
export function isEmailVerified(user: User | null): boolean {
  return Boolean(user?.email_confirmed_at);
}

/**
 * Requires an authenticated Supabase user with a verified email or throws a 401/403 SupabaseServiceError.
 */
export async function requireAuthenticatedUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new SupabaseServiceError(
      "Authentication required.",
      "UNAUTHORIZED",
      401
    );
  }
  if (!isEmailVerified(user)) {
    throw new SupabaseServiceError(
      "Email verification is required before accessing portal records.",
      "EMAIL_NOT_VERIFIED",
      403
    );
  }
  return user;
}

/**
 * Reads verified JWT claims from the current server session.
 */
export async function getUserClaims() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error) {
    throw normalizeSupabaseError(error, "Failed to read session claims.");
  }
  return data?.claims ?? null;
}

/**
 * Reads MFA assurance level and TOTP factor enrollment for privileged staff readiness.
 */
export async function getMfaStatus(): Promise<MfaStatus> {
  const supabase = await createClient();
  const [aalResult, factorsResult] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);

  const currentLevel = aalResult.data?.currentLevel ?? null;
  const nextLevel = aalResult.data?.nextLevel ?? null;
  const totpFactors = factorsResult.data?.totp ?? [];
  const hasVerifiedTotp = totpFactors.some((f) => f.status === "verified");
  const needsMfaVerification =
    hasVerifiedTotp && currentLevel === "aal1" && nextLevel === "aal2";

  return {
    currentLevel,
    nextLevel,
    hasVerifiedTotp,
    needsMfaVerification,
  };
}

/**
 * Resolves the authenticated user's verified status, active campus-scoped roles, and MFA status.
 * Never infers or grants staff roles if no active assignment exists in the database.
 */
export async function getUserAccessContext(): Promise<UserAccessContext | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const mfa = await getMfaStatus();

  const { data: assignments } = await supabase
    .from("user_role_assignments")
    .select("campus_id, expires_at, revoked_at, roles(code)")
    .eq("user_id", user.id)
    .is("revoked_at", null);

  const now = Date.now();
  const activeRows = (assignments ?? []).filter((row) => {
    const expiresAt = (row as { expires_at?: string | null }).expires_at;
    return !expiresAt || new Date(expiresAt).getTime() > now;
  });

  const rolesSet = new Set<UserRole>();
  const campusSet = new Set<string>();

  for (const row of activeRows) {
    const r = row as {
      campus_id?: string | null;
      roles?: { code?: UserRole } | { code?: UserRole }[] | null;
    };
    if (r.campus_id) {
      campusSet.add(r.campus_id);
    }
    const roleObj = Array.isArray(r.roles) ? r.roles[0] : r.roles;
    if (roleObj?.code) {
      rolesSet.add(roleObj.code);
    }
  }

  const roles = Array.from(rolesSet);
  const isPrivilegedStaff = roles.some((role) =>
    PRIVILEGED_STAFF_ROLES.includes(role)
  );

  return {
    user,
    isEmailVerified: isEmailVerified(user),
    roles,
    campusIds: Array.from(campusSet),
    isPrivilegedStaff,
    mfa,
  };
}

import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getUserAccessContext,
} from "@/lib/supabase";
import { evaluatePermission, type RbacSubject } from "@/lib/auth/rbac";
import {
  createStudentRegistrySchema,
  registrySearchQuerySchema,
} from "@/lib/validations/registry";
import type { UserRole } from "@/types";

const REGISTRY_READ_ROLES: readonly UserRole[] = [
  "placement_coordinator",
  "student_success",
  "faculty_admin",
];

const REGISTRY_WRITE_ROLES: readonly UserRole[] = [
  "placement_coordinator",
  "student_success",
  "faculty_admin",
];

async function buildRbacSubject(
  userId: string,
  isEmailVerified: boolean
): Promise<RbacSubject> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("user_role_assignments")
    .select(
      "id, user_id, campus_id, is_cross_campus_grant, grant_reason, expires_at, revoked_at, roles(code, role_permissions(permissions(code)))"
    )
    .eq("user_id", userId)
    .is("revoked_at", null);

  const assignments = (data ?? []).map((row) => {
    const r = row as {
      id: string;
      user_id: string;
      campus_id: string | null;
      is_cross_campus_grant: boolean;
      grant_reason: string | null;
      expires_at: string | null;
      revoked_at: string | null;
      roles?: {
        code?: UserRole;
        role_permissions?: Array<{ permissions?: { code?: string } | null }>;
      } | null;
    };
    const perms = (r.roles?.role_permissions ?? [])
      .map((rp) => rp.permissions?.code)
      .filter((code): code is string => Boolean(code));

    return {
      id: r.id,
      userId: r.user_id,
      roleCode: r.roles?.code ?? "student",
      campusId: r.campus_id,
      isCrossCampusGrant: r.is_cross_campus_grant,
      grantReason: r.grant_reason,
      expiresAt: r.expires_at,
      revokedAt: r.revoked_at,
      permissions: perms,
    };
  });

  return { userId, isEmailVerified, assignments };
}

/**
 * GET /api/registry
 * - Students: returns ONLY their own registry record (never the full registry).
 * - Authorized campus staff (`students.read`): server-side search & filtering scoped to authorized campuses.
 */
export async function GET(request: Request) {
  const access = await getUserAccessContext();
  if (!access) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  if (!access.isEmailVerified) {
    return NextResponse.json(
      { error: "Email verification required." },
      { status: 403 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const subject = await buildRbacSubject(access.user.id, access.isEmailVerified);

  const canReadStaffRegistry = access.roles.some((r) =>
    REGISTRY_READ_ROLES.includes(r)
  );

  if (!canReadStaffRegistry) {
    // Student or non-registry role: return ONLY own registry record, never full list.
    const { data: ownRecord, error } = await supabase
      .from("student_registry")
      .select(
        "id, campus_id, programme_id, batch_id, roll_number, official_email, full_name, academic_year, enrollment_status, academic_standing, is_final_year, is_placement_eligible, verification_status, verified_at, created_at, updated_at"
      )
      .eq("user_id", access.user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: "Unable to load your student registry record." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      scope: "self",
      records: ownRecord ? [ownRecord] : [],
      total: ownRecord ? 1 : 0,
    });
  }

  const url = new URL(request.url);
  const parsedQuery = registrySearchQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries())
  );

  if (!parsedQuery.success) {
    return NextResponse.json(
      { error: "Invalid registry search filters." },
      { status: 400 }
    );
  }

  const filters = parsedQuery.data;

  if (
    filters.campusId &&
    !evaluatePermission(subject, "students.read", filters.campusId)
  ) {
    return NextResponse.json(
      { error: "You are not authorized to view records for that campus." },
      { status: 403 }
    );
  }

  let query = supabase
    .from("student_registry")
    .select(
      "id, campus_id, programme_id, batch_id, user_id, roll_number, official_email, full_name, academic_year, enrollment_status, academic_standing, cgpa_verified, active_backlogs_count, is_final_year, is_placement_eligible, verification_status, verified_by, verified_at, created_at, updated_at",
      { count: "exact" }
    )
    .order("roll_number", { ascending: true })
    .range(filters.offset, filters.offset + filters.limit - 1);

  if (filters.campusId) {
    query = query.eq("campus_id", filters.campusId);
  }
  if (filters.programmeId) {
    query = query.eq("programme_id", filters.programmeId);
  }
  if (filters.batchId) {
    query = query.eq("batch_id", filters.batchId);
  }
  if (filters.verificationStatus) {
    query = query.eq("verification_status", filters.verificationStatus);
  }
  if (filters.enrollmentStatus) {
    query = query.eq("enrollment_status", filters.enrollmentStatus);
  }
  if (filters.q) {
    const safeTerm = filters.q.replace(/[,%()]/g, "");
    if (safeTerm.length > 0) {
      query = query.or(
        `roll_number.ilike.%${safeTerm}%,full_name.ilike.%${safeTerm}%,official_email.ilike.%${safeTerm}%`
      );
    }
  }

  const { data, count, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Unable to query student registry." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    scope: "campus_staff",
    records: data ?? [],
    total: count ?? 0,
    limit: filters.limit,
    offset: filters.offset,
  });
}

/**
 * POST /api/registry
 * Authorized staff (`students.verify` in target campus) creates a new institutional student registry record
 * and logs the creation in `student_registry_verifications` and `audit_logs`.
 */
export async function POST(request: Request) {
  const access = await getUserAccessContext();
  if (!access) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  if (!access.isEmailVerified) {
    return NextResponse.json(
      { error: "Email verification required." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = createStudentRegistrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid student registry payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const subject = await buildRbacSubject(access.user.id, access.isEmailVerified);
  if (!evaluatePermission(subject, "students.verify", parsed.data.campusId)) {
    return NextResponse.json(
      {
        error:
          "You are not authorized to create student registry records for this campus.",
      },
      { status: 403 }
    );
  }

  const staffRole = access.roles.find((r) => REGISTRY_WRITE_ROLES.includes(r));
  const supabase = await createServerSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: created, error: insertError } = await supabase
    .from("student_registry")
    .insert({
      campus_id: parsed.data.campusId,
      programme_id: parsed.data.programmeId,
      batch_id: parsed.data.batchId,
      roll_number: parsed.data.rollNumber,
      official_email: parsed.data.officialEmail.toLowerCase(),
      full_name: parsed.data.fullName,
      academic_year: parsed.data.academicYear ?? null,
      verification_status: parsed.data.verificationStatus,
      verified_by:
        parsed.data.verificationStatus === "verified" ? access.user.id : null,
      verified_at:
        parsed.data.verificationStatus === "verified" ? nowIso : null,
      created_by: access.user.id,
      updated_by: access.user.id,
    } as never)
    .select("*")
    .single();

  if (insertError || !created) {
    const code = (insertError as { code?: string } | null)?.code;
    if (code === "23505") {
      return NextResponse.json(
        {
          error:
            "Duplicate student identity: a student with that roll number or official email already exists in this campus.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create student registry record." },
      { status: 400 }
    );
  }

  const createdId = (created as { id: string }).id;
  await supabase.from("student_registry_verifications").insert({
    student_id: createdId,
    campus_id: parsed.data.campusId,
    action: parsed.data.verificationStatus === "verified" ? "verified" : "created",
    previous_status: null,
    new_status: parsed.data.verificationStatus,
    changed_fields: {
      rollNumber: parsed.data.rollNumber,
      officialEmail: parsed.data.officialEmail.toLowerCase(),
      fullName: parsed.data.fullName,
    },
    notes: parsed.data.notes ?? null,
    acted_by: access.user.id,
  } as never);

  await supabase.from("audit_logs").insert({
    campus_id: parsed.data.campusId,
    actor_user_id: access.user.id,
    actor_role: staffRole ?? null,
    action: "student_registry_created",
    resource_type: "student_registry",
    resource_id: createdId,
    metadata: { verification_status: parsed.data.verificationStatus },
  } as never);

  return NextResponse.json({ ok: true, record: created }, { status: 201 });
}

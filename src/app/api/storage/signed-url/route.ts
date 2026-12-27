import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  getUserAccessContext,
} from "@/lib/supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  authorizeStorageAction,
  clampSignedUrlTtl,
  type DocumentCategory,
} from "@/lib/storage/private-storage";
import { evaluatePermission, type RbacSubject } from "@/lib/auth/rbac";
import type { UserRole } from "@/types";

const signedUrlRequestSchema = z.object({
  category: z.enum([
    "student_cv",
    "certificate",
    "academic_document",
    "identity_document",
    "placement_document",
    "case_evidence",
  ]),
  objectKey: z.string().min(10),
  expiresInSeconds: z.number().int().min(15).max(300).optional(),
});

async function loadRbacSubject(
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

  const parsed = signedUrlRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid signed URL request." },
      { status: 400 }
    );
  }

  const { category, objectKey } = parsed.data;
  const ttl = clampSignedUrlTtl(parsed.data.expiresInSeconds);
  const admin = createAdminClient();
  const subject = await loadRbacSubject(access.user.id, access.isEmailVerified);

  let bucket: string;
  let campusId: string;
  let allowed = false;
  let resourceId: string;

  if (category === "case_evidence") {
    const { data: ev } = await admin
      .from("case_evidence")
      .select(
        "id, case_id, campus_id, storage_bucket, conduct_cases(id, campus_id, assigned_panel_lead_id)"
      )
      .eq("storage_object_key", objectKey)
      .is("deleted_at", null)
      .maybeSingle();

    if (!ev) {
      return NextResponse.json(
        { error: "Evidence file not found." },
        { status: 404 }
      );
    }

    const row = ev as {
      id: string;
      case_id: string;
      campus_id: string;
      storage_bucket: string;
      conduct_cases: {
        id: string;
        campus_id: string;
        assigned_panel_lead_id: string | null;
      } | null;
    };

    bucket = row.storage_bucket;
    campusId = row.campus_id;
    resourceId = row.id;

    allowed = authorizeStorageAction(subject, "download", {
      category: "case_evidence",
      campusId,
      conductCase: row.conduct_cases
        ? {
            id: row.conduct_cases.id,
            campusId: row.conduct_cases.campus_id,
            assignedPanelLeadId: row.conduct_cases.assigned_panel_lead_id,
          }
        : null,
    });
  } else {
    const { data: doc } = await admin
      .from("student_documents")
      .select(
        "id, student_id, campus_id, storage_bucket, document_type, student_registry(user_id)"
      )
      .eq("storage_object_key", objectKey)
      .maybeSingle();

    if (!doc) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    const row = doc as {
      id: string;
      student_id: string;
      campus_id: string;
      storage_bucket: string;
      document_type: DocumentCategory;
      student_registry: { user_id: string | null } | null;
    };

    bucket = row.storage_bucket;
    campusId = row.campus_id;
    resourceId = row.id;

    allowed = authorizeStorageAction(subject, "download", {
      category: row.document_type,
      campusId,
      studentUserId: row.student_registry?.user_id ?? null,
    });

    // Also allow campus staff with `students.read` for student docs
    if (!allowed && category !== "placement_document") {
      allowed = evaluatePermission(subject, "students.read", campusId);
    }
  }

  if (!allowed) {
    return NextResponse.json(
      { error: "Access denied to this private document." },
      { status: 403 }
    );
  }

  const { data: signed, error: signError } = await admin.storage
    .from(bucket)
    .createSignedUrl(objectKey, ttl);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Unable to generate expiring signed URL." },
      { status: 500 }
    );
  }

  await admin.from("audit_logs").insert({
    campus_id: campusId,
    actor_user_id: access.user.id,
    actor_role: access.roles[0] ?? null,
    action: "private_document_signed_url_issued",
    resource_type: category,
    resource_id: resourceId,
    metadata: { bucket, object_key: objectKey, expires_in_seconds: ttl },
  } as never);

  return NextResponse.json({
    ok: true,
    signedUrl: signed.signedUrl,
    expiresInSeconds: ttl,
  });
}

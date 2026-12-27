import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getUserAccessContext,
} from "@/lib/supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  authorizeStorageAction,
  buildPrivateObjectKey,
  CATEGORY_BUCKET_MAP,
  validatePrivateUpload,
  type DocumentCategory,
} from "@/lib/storage/private-storage";
import type { RbacSubject } from "@/lib/auth/rbac";
import type { UserRole } from "@/types";

const VALID_CATEGORIES = new Set<DocumentCategory>([
  "student_cv",
  "certificate",
  "academic_document",
  "identity_document",
  "placement_document",
  "case_evidence",
]);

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

  const formData = await request.formData();
  const categoryRaw = formData.get("category");
  const ownerEntityId = formData.get("ownerEntityId");
  const replaceDocumentIdRaw = formData.get("replaceDocumentId");
  const replaceDocumentId =
    typeof replaceDocumentIdRaw === "string" && replaceDocumentIdRaw.length > 0
      ? replaceDocumentIdRaw
      : null;
  const file = formData.get("file");

  if (
    typeof categoryRaw !== "string" ||
    !VALID_CATEGORIES.has(categoryRaw as DocumentCategory)
  ) {
    return NextResponse.json(
      { error: "Invalid document category." },
      { status: 400 }
    );
  }
  const category = categoryRaw as DocumentCategory;

  if (typeof ownerEntityId !== "string" || ownerEntityId.length === 0) {
    return NextResponse.json(
      { error: "ownerEntityId (studentId or caseId) is required." },
      { status: 400 }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "A valid file upload is required." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileCheck = validatePrivateUpload(
    category,
    file.name,
    file.type,
    buffer
  );
  if (!fileCheck.ok) {
    return NextResponse.json({ error: fileCheck.error }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const subject = await loadRbacSubject(access.user.id, access.isEmailVerified);

  let campusId: string;
  let studentUserId: string | null = null;
  let conductCase: {
    id: string;
    campusId: string;
    assignedPanelLeadId: string | null;
  } | null = null;

  if (category === "case_evidence") {
    const { data: caseRow } = await supabase
      .from("conduct_cases")
      .select("id, campus_id, assigned_panel_lead_id")
      .eq("id", ownerEntityId)
      .maybeSingle();

    if (!caseRow) {
      return NextResponse.json(
        { error: "Conduct case not found or access denied." },
        { status: 404 }
      );
    }
    const c = caseRow as {
      id: string;
      campus_id: string;
      assigned_panel_lead_id: string | null;
    };
    campusId = c.campus_id;
    conductCase = {
      id: c.id,
      campusId: c.campus_id,
      assignedPanelLeadId: c.assigned_panel_lead_id,
    };
  } else {
    const { data: studentRow } = await supabase
      .from("student_registry")
      .select("id, campus_id, user_id")
      .eq("id", ownerEntityId)
      .maybeSingle();

    if (!studentRow) {
      return NextResponse.json(
        { error: "Student record not found or access denied." },
        { status: 404 }
      );
    }
    const s = studentRow as {
      id: string;
      campus_id: string;
      user_id: string | null;
    };
    campusId = s.campus_id;
    studentUserId = s.user_id;
  }

  const allowed = authorizeStorageAction(subject, "upload", {
    category,
    campusId,
    studentUserId,
    conductCase,
  });

  if (!allowed) {
    return NextResponse.json(
      { error: "You are not authorized to upload to this private bucket." },
      { status: 403 }
    );
  }

  const bucket = CATEGORY_BUCKET_MAP[category];
  const objectKey = buildPrivateObjectKey(
    campusId,
    category,
    ownerEntityId,
    fileCheck.extension
  );

  const admin = createAdminClient();
  const { error: uploadError } = await admin.storage
    .from(bucket)
    .upload(objectKey, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Failed to store file in private bucket." },
      { status: 500 }
    );
  }

  if (category === "case_evidence") {
    await admin.from("case_evidence").insert({
      case_id: ownerEntityId,
      campus_id: campusId,
      submitted_by: access.user.id,
      evidence_type: category,
      storage_bucket: bucket,
      storage_object_key: objectKey,
    } as never);
  } else {
    if (replaceDocumentId) {
      const { data: oldDoc } = await admin
        .from("student_documents")
        .select("id, storage_bucket, storage_object_key")
        .eq("id", replaceDocumentId)
        .eq("student_id", ownerEntityId)
        .maybeSingle();

      if (oldDoc) {
        const old = oldDoc as {
          id: string;
          storage_bucket: string;
          storage_object_key: string;
        };
        await admin.storage
          .from(old.storage_bucket)
          .remove([old.storage_object_key]);
        await admin.from("student_documents").delete().eq("id", old.id);
      }
    }

    const { data: insertedDoc } = await admin
      .from("student_documents")
      .insert({
        student_id: ownerEntityId,
        campus_id: campusId,
        document_type: category,
        storage_bucket: bucket,
        storage_object_key: objectKey,
        mime_type: file.type,
        file_size_bytes: buffer.byteLength,
        verification_status: "pending",
        created_by: access.user.id,
      } as never)
      .select("id, document_type, mime_type, file_size_bytes, verification_status, created_at")
      .single();

    if (category === "student_cv") {
      await admin
        .from("student_profiles")
        .update({ active_cv_storage_key: objectKey } as never)
        .eq("student_id", ownerEntityId);
    }

    await admin.from("audit_logs").insert({
      campus_id: campusId,
      actor_user_id: access.user.id,
      actor_role: access.roles[0] ?? null,
      action: replaceDocumentId
        ? "private_document_replaced"
        : "private_document_uploaded",
      resource_type: category,
      resource_id: ownerEntityId,
      metadata: { bucket, object_key: objectKey, size_bytes: buffer.byteLength },
    } as never);

    return NextResponse.json(
      { ok: true, bucket, objectKey, category, document: insertedDoc ?? null },
      { status: 201 }
    );
  }

  await admin.from("audit_logs").insert({
    campus_id: campusId,
    actor_user_id: access.user.id,
    actor_role: access.roles[0] ?? null,
    action: "private_document_uploaded",
    resource_type: category,
    resource_id: ownerEntityId,
    metadata: { bucket, object_key: objectKey, size_bytes: buffer.byteLength },
  } as never);

  return NextResponse.json(
    { ok: true, bucket, objectKey, category },
    { status: 201 }
  );
}

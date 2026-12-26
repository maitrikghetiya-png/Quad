import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  getUserAccessContext,
} from "@/lib/supabase";
import type { UserRole } from "@/types";

const AUDIT_READ_ROLES: readonly UserRole[] = ["super_admin", "director"];

const auditQuerySchema = z.object({
  action: z.string().trim().max(100).optional(),
  resourceType: z.string().trim().max(100).optional(),
  campusId: z.string().uuid().optional(),
  actorUserId: z.string().uuid().optional(),
  correlationId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

/**
 * GET /api/audit-logs
 * Searchable strictly by authorized roles (`super_admin`, `director`) and enforced by RLS.
 */
export async function GET(request: Request) {
  const access = await getUserAccessContext();
  if (!access) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  if (
    !access.isEmailVerified ||
    !access.roles.some((r) => AUDIT_READ_ROLES.includes(r))
  ) {
    return NextResponse.json(
      { error: "You are not authorized to search audit logs." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const parsed = auditQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries())
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid audit log search parameters." },
      { status: 400 }
    );
  }

  const filters = parsed.data;
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("audit_logs")
    .select(
      "id, campus_id, actor_user_id, actor_role, action, resource_type, resource_id, correlation_id, metadata, ip_hash, created_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(filters.offset, filters.offset + filters.limit - 1);

  if (filters.action) query = query.eq("action", filters.action);
  if (filters.resourceType)
    query = query.eq("resource_type", filters.resourceType);
  if (filters.campusId) query = query.eq("campus_id", filters.campusId);
  if (filters.actorUserId) query = query.eq("actor_user_id", filters.actorUserId);
  if (filters.correlationId)
    query = query.eq("correlation_id", filters.correlationId);

  const { data, count, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Unable to query audit logs." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    logs: data ?? [],
    total: count ?? 0,
    limit: filters.limit,
    offset: filters.offset,
  });
}

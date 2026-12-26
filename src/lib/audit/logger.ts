import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types";
import {
  createCorrelationId,
  hashIpAddress,
  sanitizeAuditMetadata,
} from "./sanitize";

export { createCorrelationId, hashIpAddress, sanitizeAuditMetadata };

export interface AuditLogInput {
  campusId?: string | null;
  actorUserId?: string | null;
  actorRole?: UserRole | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  correlationId?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Appends an immutable audit entry using the server-only admin client.
 * Never throws to callers if logging infrastructure is unavailable in local/test runs.
 */
export async function writeAuditLog(entry: AuditLogInput): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from("audit_logs").insert({
      campus_id: entry.campusId ?? null,
      actor_user_id: entry.actorUserId ?? null,
      actor_role: entry.actorRole ?? null,
      action: entry.action,
      resource_type: entry.resourceType,
      resource_id: entry.resourceId ?? null,
      correlation_id: entry.correlationId ?? null,
      ip_hash: hashIpAddress(entry.ipAddress),
      metadata: sanitizeAuditMetadata(entry.metadata),
    } as never);
  } catch {
    // Audit log failures must not leak credentials or crash auth responses.
  }
}

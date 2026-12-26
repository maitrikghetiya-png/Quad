import { createHash, randomUUID } from "node:crypto";

const REDACTED_KEY_PATTERNS = [
  "password",
  "token",
  "secret",
  "authorization",
  "cookie",
  "otp",
  "medical",
  "diagnosis",
  "private_key",
  "service_role",
];

export function createCorrelationId(): string {
  return randomUUID();
}

export function hashIpAddress(ip: string | null | undefined): string | null {
  if (!ip || ip === "unknown") return null;
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

/**
 * Recursively strips/redacts passwords, tokens, secrets, and sensitive PII from audit metadata.
 */
export function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!input) return {};

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    const lowerKey = key.toLowerCase();
    if (REDACTED_KEY_PATTERNS.some((p) => lowerKey.includes(p))) {
      out[key] = "[REDACTED]";
      continue;
    }

    if (value && typeof value === "object" && !Array.isArray(value)) {
      out[key] = sanitizeAuditMetadata(value as Record<string, unknown>);
    } else if (Array.isArray(value)) {
      out[key] = value.map((item) =>
        item && typeof item === "object" && !Array.isArray(item)
          ? sanitizeAuditMetadata(item as Record<string, unknown>)
          : item
      );
    } else {
      out[key] = value;
    }
  }
  return out;
}

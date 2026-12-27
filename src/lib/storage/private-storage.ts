import { randomUUID } from "node:crypto";
import {
  canAccessConductCase,
  canAccessStudentRecord,
  evaluatePermission,
  type ConductCaseAccessTarget,
  type RbacSubject,
} from "../auth/rbac.ts";

export type DocumentCategory =
  | "student_cv"
  | "certificate"
  | "academic_document"
  | "identity_document"
  | "placement_document"
  | "case_evidence";

export const CATEGORY_BUCKET_MAP: Record<DocumentCategory, string> = {
  student_cv: "student-cvs",
  certificate: "student-certificates",
  academic_document: "student-academic-docs",
  identity_document: "student-academic-docs",
  placement_document: "placement-documents",
  case_evidence: "governance-evidence",
};

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB
export const DEFAULT_SIGNED_URL_TTL_SECONDS = 60;
export const MAX_SIGNED_URL_TTL_SECONDS = 300;

export const ALLOWED_EXTENSIONS_BY_CATEGORY: Record<
  DocumentCategory,
  readonly string[]
> = {
  student_cv: [".pdf", ".docx"],
  certificate: [".pdf", ".png", ".jpg", ".jpeg"],
  academic_document: [".pdf", ".png", ".jpg", ".jpeg"],
  identity_document: [".pdf", ".png", ".jpg", ".jpeg"],
  placement_document: [".pdf", ".docx"],
  case_evidence: [".pdf", ".png", ".jpg", ".jpeg"],
};

export const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function hasValidMagicBytes(ext: string, buffer: Buffer): boolean {
  if (ext === ".pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (ext === ".png") {
    return (
      buffer.byteLength >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === ".jpg" || ext === ".jpeg") {
    return (
      buffer.byteLength >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (ext === ".docx") {
    return (
      buffer.byteLength >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04
    );
  }
  return false;
}

export function validatePrivateUpload(
  category: DocumentCategory,
  fileName: string,
  mimeType: string,
  buffer: Buffer
): { ok: true; extension: string } | { ok: false; error: string } {
  const lower = fileName.trim().toLowerCase();
  const dotIdx = lower.lastIndexOf(".");
  const ext = dotIdx >= 0 ? lower.slice(dotIdx) : "";

  const allowedExts = ALLOWED_EXTENSIONS_BY_CATEGORY[category];
  if (!ext || !allowedExts.includes(ext)) {
    return {
      ok: false,
      error: `File extension "${ext || "(none)"}" is not allowed for ${category}.`,
    };
  }

  if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
    return {
      ok: false,
      error: `MIME type "${mimeType || "(none)"}" is not allowed.`,
    };
  }

  if (buffer.byteLength === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }

  if (buffer.byteLength > MAX_DOCUMENT_BYTES) {
    return { ok: false, error: "Uploaded file exceeds 10 MB limit." };
  }

  if (!hasValidMagicBytes(ext, buffer)) {
    return {
      ok: false,
      error: "File content signature does not match its declared extension.",
    };
  }

  return { ok: true, extension: ext };
}

/**
 * Generates a non-guessable UUID-based object key. Never exposes raw user filenames.
 */
export function buildPrivateObjectKey(
  campusId: string,
  category: DocumentCategory,
  ownerEntityId: string,
  extension: string
): string {
  return `${campusId}/${category}/${ownerEntityId}/${randomUUID()}${extension}`;
}

export function clampSignedUrlTtl(requestedTtlSeconds?: number): number {
  if (
    typeof requestedTtlSeconds !== "number" ||
    !Number.isFinite(requestedTtlSeconds) ||
    requestedTtlSeconds <= 0
  ) {
    return DEFAULT_SIGNED_URL_TTL_SECONDS;
  }
  return Math.min(
    Math.floor(requestedTtlSeconds),
    MAX_SIGNED_URL_TTL_SECONDS
  );
}

export interface StorageAuthTarget {
  category: DocumentCategory;
  campusId: string;
  studentUserId?: string | null;
  conductCase?: ConductCaseAccessTarget | null;
}

/**
 * Authorizes upload or download before touching private storage buckets.
 * - `case_evidence` is strictly isolated to assigned Conduct Panel or Appeals Committee/Director.
 * - Student documents (`student_cv`, `certificate`, `academic_document`) allow self or campus staff.
 * - `placement_document` allows owning student (download) or campus placement staff.
 */
export function authorizeStorageAction(
  subject: RbacSubject | null,
  action: "upload" | "download",
  target: StorageAuthTarget
): boolean {
  if (!subject || !subject.isEmailVerified) {
    return false;
  }

  if (target.category === "case_evidence") {
    if (!target.conductCase) {
      return false;
    }
    return canAccessConductCase(subject, target.conductCase);
  }

  if (target.category === "placement_document") {
    if (
      action === "download" &&
      target.studentUserId &&
      subject.userId === target.studentUserId
    ) {
      return true;
    }
    return (
      evaluatePermission(subject, "applications.manage", target.campusId) ||
      evaluatePermission(subject, "drives.manage", target.campusId)
    );
  }

  // Student CVs, certificates, and academic documents
  if (target.studentUserId && subject.userId === target.studentUserId) {
    return true;
  }

  if (action === "download" && target.studentUserId) {
    return canAccessStudentRecord(
      subject,
      target.studentUserId,
      target.campusId
    );
  }

  return evaluatePermission(subject, "students.verify", target.campusId);
}

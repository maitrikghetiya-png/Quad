import assert from "node:assert/strict";
import test from "node:test";
import {
  authorizeStorageAction,
  buildPrivateObjectKey,
  CATEGORY_BUCKET_MAP,
  clampSignedUrlTtl,
  DEFAULT_SIGNED_URL_TTL_SECONDS,
  MAX_SIGNED_URL_TTL_SECONDS,
  validatePrivateUpload,
} from "../src/lib/storage/private-storage.ts";
import type { RbacSubject } from "../src/lib/auth/rbac.ts";

const BLR = "11111111-1111-4111-8111-111111111101";

function subject(
  userId: string,
  roleCode: RbacSubject["assignments"][number]["roleCode"],
  permissions: string[],
  campusId: string | null = BLR
): RbacSubject {
  return {
    userId,
    isEmailVerified: true,
    assignments: [
      {
        id: `a-${userId}`,
        userId,
        roleCode,
        campusId,
        isCrossCampusGrant: false,
        grantReason: null,
        expiresAt: null,
        revokedAt: null,
        permissions,
      },
    ],
  };
}

test("Private storage validates file extensions, MIME types, sizes, and magic bytes", () => {
  const validPdf = Buffer.from("%PDF-1.4\nsynthetic");
  assert.equal(
    validatePrivateUpload("student_cv", "resume.pdf", "application/pdf", validPdf).ok,
    true
  );

  // Spoofed extension / bad magic bytes
  assert.equal(
    validatePrivateUpload(
      "student_cv",
      "malicious.pdf",
      "application/pdf",
      Buffer.from("MZ-not-a-pdf")
    ).ok,
    false
  );

  // Disallowed extension for CV
  assert.equal(
    validatePrivateUpload("student_cv", "photo.png", "image/png", Buffer.from([0x89, 0x50, 0x4e, 0x47])).ok,
    false
  );
});

test("Private storage uses non-guessable UUID paths and separate buckets", () => {
  assert.notEqual(
    CATEGORY_BUCKET_MAP.student_cv,
    CATEGORY_BUCKET_MAP.case_evidence
  );
  const key1 = buildPrivateObjectKey(BLR, "student_cv", "student-1", ".pdf");
  const key2 = buildPrivateObjectKey(BLR, "student_cv", "student-1", ".pdf");
  assert.notEqual(key1, key2);
  assert.ok(key1.startsWith(`${BLR}/student_cv/student-1/`));
  assert.equal(clampSignedUrlTtl(9999), MAX_SIGNED_URL_TTL_SECONDS);
  assert.equal(clampSignedUrlTtl(undefined), DEFAULT_SIGNED_URL_TTL_SECONDS);
});

test("Role-based upload and download authorization for student docs vs. case evidence", () => {
  const studentA = subject("student-a", "student", []);
  const studentB = subject("student-b", "student", []);
  const coord = subject("coord-1", "placement_coordinator", [
    "students.read",
    "students.verify",
    "applications.manage",
    "drives.manage",
  ]);
  const assignedPanel = subject("panel-1", "conduct_panel", [
    "conduct.read_assigned",
    "conduct.adjudicate",
  ]);
  const unassignedPanel = subject("panel-2", "conduct_panel", [
    "conduct.read_assigned",
    "conduct.adjudicate",
  ]);
  const appeals = subject("appeal-1", "appeals_committee", ["appeals.read"]);
  const superAdmin = subject("sa-1", "super_admin", ["admin.roles.assign"], null);

  // Student A own CV: upload & download allowed; Student B denied
  assert.equal(
    authorizeStorageAction(studentA, "upload", {
      category: "student_cv",
      campusId: BLR,
      studentUserId: "student-a",
    }),
    true
  );
  assert.equal(
    authorizeStorageAction(studentB, "download", {
      category: "student_cv",
      campusId: BLR,
      studentUserId: "student-a",
    }),
    false
  );

  // Placement document: student download allowed, upload denied; coordinator upload/download allowed
  assert.equal(
    authorizeStorageAction(studentA, "upload", {
      category: "placement_document",
      campusId: BLR,
      studentUserId: "student-a",
    }),
    false
  );
  assert.equal(
    authorizeStorageAction(studentA, "download", {
      category: "placement_document",
      campusId: BLR,
      studentUserId: "student-a",
    }),
    true
  );
  assert.equal(
    authorizeStorageAction(coord, "upload", {
      category: "placement_document",
      campusId: BLR,
      studentUserId: "student-a",
    }),
    true
  );

  // Restricted case evidence: assigned panel & appeals allowed; student, coord, unassigned panel, super_admin denied
  const caseTarget = {
    category: "case_evidence" as const,
    campusId: BLR,
    conductCase: {
      id: "case-1",
      campusId: BLR,
      assignedPanelLeadId: "panel-1",
    },
  };
  assert.equal(authorizeStorageAction(assignedPanel, "upload", caseTarget), true);
  assert.equal(authorizeStorageAction(assignedPanel, "download", caseTarget), true);
  assert.equal(authorizeStorageAction(appeals, "download", caseTarget), true);
  assert.equal(authorizeStorageAction(unassignedPanel, "download", caseTarget), false);
  assert.equal(authorizeStorageAction(coord, "download", caseTarget), false);
  assert.equal(authorizeStorageAction(studentA, "download", caseTarget), false);
  assert.equal(authorizeStorageAction(superAdmin, "download", caseTarget), false);
});

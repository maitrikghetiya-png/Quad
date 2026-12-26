import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessConductCase,
  canAccessStudentRecord,
  canAccessWelfareRecord,
  canAdjudicateAppeal,
  evaluatePermission,
  POLICY_DECISION_PERMISSIONS,
  type RbacSubject,
} from "../src/lib/auth/rbac.ts";

const BENGALURU = "11111111-1111-4111-8111-111111111101";
const PATNA = "11111111-1111-4111-8111-111111111102";

const ROLE_PERMS: Record<string, string[]> = {
  student: [],
  placement_coordinator: [
    "students.read",
    "students.verify",
    "crm.read",
    "drives.manage",
    "applications.manage",
    "attendance.read",
    "attendance.write",
  ],
  head_of_partnerships: [
    "crm.read",
    "crm.write",
    "drives.manage",
    "analytics.executive",
  ],
  student_success: [
    "students.read",
    "students.verify",
    "attendance.read",
    "trust.read",
    "welfare.read",
    "welfare.write",
  ],
  faculty_admin: [
    "students.read",
    "students.verify",
    "attendance.read",
    "attendance.write",
  ],
  conduct_panel: [
    "conduct.read_assigned",
    "conduct.adjudicate",
    "trust.read",
    "trust.policy_adjust",
  ],
  appeals_committee: [
    "appeals.read",
    "appeals.adjudicate",
    "trust.read",
    "trust.policy_adjust",
  ],
  director: [
    "appeals.read",
    "appeals.adjudicate",
    "trust.read",
    "trust.policy_adjust",
    "analytics.executive",
    "admin.audit.read",
  ],
  super_admin: [
    "admin.campuses.manage",
    "admin.staff.read",
    "admin.roles.assign",
    "admin.audit.read",
  ],
};

function makeSubject(
  userId: string,
  roleCode: keyof typeof ROLE_PERMS,
  campusId: string | null,
  options?: {
    verified?: boolean;
    revokedAt?: string | null;
    expiresAt?: string | null;
    isCrossCampusGrant?: boolean;
  }
): RbacSubject {
  return {
    userId,
    isEmailVerified: options?.verified ?? true,
    assignments: [
      {
        id: `assign-${userId}`,
        userId,
        roleCode: roleCode as RbacSubject["assignments"][number]["roleCode"],
        campusId,
        isCrossCampusGrant: options?.isCrossCampusGrant ?? false,
        grantReason: options?.isCrossCampusGrant ? "Approved multi-campus" : null,
        expiresAt: options?.expiresAt ?? null,
        revokedAt: options?.revokedAt ?? null,
        permissions: ROLE_PERMS[roleCode],
      },
    ],
  };
}

test("Deny by default: null, unverified, revoked, and expired subjects are denied", () => {
  assert.equal(evaluatePermission(null, "students.read", BENGALURU), false);

  const unverified = makeSubject("u1", "placement_coordinator", BENGALURU, {
    verified: false,
  });
  assert.equal(evaluatePermission(unverified, "students.read", BENGALURU), false);

  const revoked = makeSubject("u2", "placement_coordinator", BENGALURU, {
    revokedAt: "2026-01-01T00:00:00Z",
  });
  assert.equal(evaluatePermission(revoked, "students.read", BENGALURU), false);

  const expired = makeSubject("u3", "placement_coordinator", BENGALURU, {
    expiresAt: "2020-01-01T00:00:00Z",
  });
  assert.equal(evaluatePermission(expired, "students.read", BENGALURU), false);
});

test("Student: self-only access, denied peer student and staff permissions", () => {
  const student = makeSubject("student-1", "student", BENGALURU);
  assert.equal(canAccessStudentRecord(student, "student-1", BENGALURU), true);
  assert.equal(canAccessStudentRecord(student, "student-2", BENGALURU), false);
  assert.equal(evaluatePermission(student, "drives.manage", BENGALURU), false);
});

test("Placement Coordinator: campus-scoped access, denied other campus and welfare", () => {
  const coord = makeSubject("coord-1", "placement_coordinator", BENGALURU);
  assert.equal(evaluatePermission(coord, "drives.manage", BENGALURU), true);
  assert.equal(evaluatePermission(coord, "drives.manage", PATNA), false);
  assert.equal(canAccessWelfareRecord(coord, "student-1", BENGALURU), false);
});

test("Head of Partnerships: CRM & multi-campus grant access, denied conduct adjudication", () => {
  const hop = makeSubject("hop-1", "head_of_partnerships", BENGALURU);
  hop.assignments.push({
    id: "assign-hop-patna",
    userId: "hop-1",
    roleCode: "head_of_partnerships",
    campusId: PATNA,
    isCrossCampusGrant: true,
    grantReason: "National employer partnership",
    expiresAt: null,
    revokedAt: null,
    permissions: ROLE_PERMS.head_of_partnerships,
  });
  assert.equal(evaluatePermission(hop, "crm.write", BENGALURU), true);
  assert.equal(evaluatePermission(hop, "crm.write", PATNA), true);
  assert.equal(evaluatePermission(hop, "conduct.adjudicate", BENGALURU), false);
});

test("Student Success: welfare access within campus, denied other campus", () => {
  const ss = makeSubject("ss-1", "student_success", BENGALURU);
  assert.equal(canAccessWelfareRecord(ss, "student-1", BENGALURU), true);
  assert.equal(canAccessWelfareRecord(ss, "student-1", PATNA), false);
  assert.equal(evaluatePermission(ss, "conduct.adjudicate", BENGALURU), false);
});

test("Faculty / Academic Admin: academic attendance & verification within campus only", () => {
  const faculty = makeSubject("fac-1", "faculty_admin", BENGALURU);
  assert.equal(evaluatePermission(faculty, "students.verify", BENGALURU), true);
  assert.equal(evaluatePermission(faculty, "students.verify", PATNA), false);
  assert.equal(evaluatePermission(faculty, "appeals.adjudicate", BENGALURU), false);
});

test("Conduct Panel: assigned cases only, denied unassigned cases and appeals adjudication", () => {
  const panel = makeSubject("panel-1", "conduct_panel", BENGALURU);
  assert.equal(
    canAccessConductCase(panel, {
      id: "case-1",
      campusId: BENGALURU,
      assignedPanelLeadId: "panel-1",
    }),
    true
  );
  assert.equal(
    canAccessConductCase(panel, {
      id: "case-2",
      campusId: BENGALURU,
      assignedPanelLeadId: "panel-2",
    }),
    false
  );
  assert.equal(evaluatePermission(panel, "appeals.adjudicate", BENGALURU), false);
});

test("Appeals Committee & Director: independent appeal adjudication only", () => {
  const committee = makeSubject("appeal-1", "appeals_committee", BENGALURU);
  const director = makeSubject("dir-1", "director", BENGALURU);

  assert.equal(
    canAdjudicateAppeal(committee, {
      id: "app-1",
      campusId: BENGALURU,
      originalDecisionDecidedBy: "panel-1",
    }),
    true
  );
  // Cannot adjudicate own original decision
  assert.equal(
    canAdjudicateAppeal(committee, {
      id: "app-2",
      campusId: BENGALURU,
      originalDecisionDecidedBy: "appeal-1",
    }),
    false
  );
  assert.equal(
    canAdjudicateAppeal(director, {
      id: "app-3",
      campusId: BENGALURU,
      originalDecisionDecidedBy: "panel-1",
    }),
    true
  );
});

test("Super Admin: technical admin only, NO automatic policy decision authority", () => {
  const superAdmin = makeSubject("sa-1", "super_admin", null);
  assert.equal(evaluatePermission(superAdmin, "admin.roles.assign", BENGALURU), true);
  assert.equal(evaluatePermission(superAdmin, "admin.audit.read", PATNA), true);

  for (const policyPerm of POLICY_DECISION_PERMISSIONS) {
    assert.equal(
      evaluatePermission(superAdmin, policyPerm, BENGALURU),
      false,
      `Super Admin must not hold ${policyPerm}`
    );
  }
  assert.equal(
    canAccessConductCase(superAdmin, {
      id: "case-1",
      campusId: BENGALURU,
      assignedPanelLeadId: "panel-1",
    }),
    false
  );
});

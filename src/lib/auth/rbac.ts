import type { UserRole } from "@/types";

export interface RoleAssignmentRecord {
  id: string;
  userId: string;
  roleCode: UserRole;
  campusId: string | null;
  isCrossCampusGrant: boolean;
  grantReason: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  permissions: string[];
}

export interface RbacSubject {
  userId: string;
  isEmailVerified: boolean;
  assignments: RoleAssignmentRecord[];
}

export interface ConductCaseAccessTarget {
  id: string;
  campusId: string;
  assignedPanelLeadId: string | null;
}

export interface AppealAdjudicationTarget {
  id: string;
  campusId: string;
  originalDecisionDecidedBy: string;
}

/**
 * Policy decision permissions that technical Super Admin must NEVER hold automatically.
 */
export const POLICY_DECISION_PERMISSIONS = [
  "conduct.adjudicate",
  "appeals.adjudicate",
  "trust.policy_adjust",
] as const;

export function isAssignmentActive(
  assignment: RoleAssignmentRecord,
  nowMs = Date.now()
): boolean {
  if (assignment.revokedAt !== null) {
    return false;
  }
  if (assignment.expiresAt !== null) {
    return new Date(assignment.expiresAt).getTime() > nowMs;
  }
  return true;
}

/**
 * Evaluates whether the subject holds `permissionCode` (optionally scoped to `campusId`).
 * Denies access by default if unverified, unassigned, expired, revoked, or missing campus scope.
 */
export function evaluatePermission(
  subject: RbacSubject | null,
  permissionCode: string,
  campusId?: string,
  nowMs = Date.now()
): boolean {
  if (!subject || !subject.isEmailVerified) {
    return false;
  }

  return subject.assignments.some((assignment) => {
    if (!isAssignmentActive(assignment, nowMs)) {
      return false;
    }
    if (!assignment.permissions.includes(permissionCode)) {
      return false;
    }
    if (!campusId) {
      return true;
    }
    return assignment.campusId === null || assignment.campusId === campusId;
  });
}

/**
 * Students may access only their own records; staff require `students.read` in the target campus.
 */
export function canAccessStudentRecord(
  subject: RbacSubject | null,
  targetStudentUserId: string,
  campusId: string,
  nowMs = Date.now()
): boolean {
  if (!subject || !subject.isEmailVerified) {
    return false;
  }
  if (subject.userId === targetStudentUserId) {
    return true;
  }
  return evaluatePermission(subject, "students.read", campusId, nowMs);
}

/**
 * Conduct Panel may access ONLY assigned cases in their authorized campus.
 * Appeals Committee / Director may read cases in their authorized campus for appellate review.
 * Super Admin has no automatic access to conduct case deliberations.
 */
export function canAccessConductCase(
  subject: RbacSubject | null,
  conductCase: ConductCaseAccessTarget,
  nowMs = Date.now()
): boolean {
  if (!subject || !subject.isEmailVerified) {
    return false;
  }

  const isAssignedPanel =
    conductCase.assignedPanelLeadId === subject.userId &&
    evaluatePermission(subject, "conduct.read_assigned", conductCase.campusId, nowMs);

  if (isAssignedPanel) {
    return true;
  }

  return evaluatePermission(subject, "appeals.read", conductCase.campusId, nowMs);
}

/**
 * Appeals Committee / Director must hold `appeals.adjudicate` in the case's campus
 * AND must not be the original Conduct Panel decision maker.
 */
export function canAdjudicateAppeal(
  subject: RbacSubject | null,
  appeal: AppealAdjudicationTarget,
  nowMs = Date.now()
): boolean {
  if (!subject || !subject.isEmailVerified) {
    return false;
  }
  if (subject.userId === appeal.originalDecisionDecidedBy) {
    return false;
  }
  return evaluatePermission(subject, "appeals.adjudicate", appeal.campusId, nowMs);
}

/**
 * Confidential welfare records: subject student or Student Success with `welfare.read` in campus.
 */
export function canAccessWelfareRecord(
  subject: RbacSubject | null,
  targetStudentUserId: string,
  campusId: string,
  nowMs = Date.now()
): boolean {
  if (!subject || !subject.isEmailVerified) {
    return false;
  }
  if (subject.userId === targetStudentUserId) {
    return true;
  }
  return evaluatePermission(subject, "welfare.read", campusId, nowMs);
}

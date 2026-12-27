import type { DriveTier } from "../../types/index.ts";
import { TRUST_SCORE_PREMIUM_THRESHOLD } from "../constants.ts";

export type AuthoritativeEligibilityStatus =
  | "eligible"
  | "ineligible"
  | "unavailable";

export interface AuthoritativeEligibilityResult {
  status: AuthoritativeEligibilityStatus;
  canApply: boolean;
  reasons: string[];
}

export interface DriveEligibilityInput {
  driveStatus: string;
  driveTier: DriveTier;
  applicationDeadline: string;
  driveCampusId: string | null;
  targetCampusIds: string[];
  eligibilityCriteria: Record<string, unknown> | null;
  studentCampusId: string;
  verificationStatus: string;
  isPlacementEligible: boolean;
  cgpaVerified: number | null;
  activeBacklogsCount: number;
  isFinalYear: boolean;
  appliedTrustScore: number | null;
  hasActivePause: boolean;
  alreadyApplied: boolean;
  nowMs?: number;
}

/**
 * Authoritative server-side eligibility evaluator for placement drives.
 * Uses the student's applied Trust Score (never pending deductions) and verified institutional fields.
 */
export function evaluateAuthoritativeDriveEligibility(
  input: DriveEligibilityInput
): AuthoritativeEligibilityResult {
  const nowMs = input.nowMs ?? Date.now();
  const reasons: string[] = [];

  if (input.alreadyApplied) {
    return {
      status: "ineligible",
      canApply: false,
      reasons: ["You have already submitted an application for this drive."],
    };
  }

  if (input.driveStatus !== "published") {
    reasons.push("This placement drive is not currently open for applications.");
  }

  const deadlineMs = new Date(input.applicationDeadline).getTime();
  if (Number.isNaN(deadlineMs) || nowMs > deadlineMs) {
    reasons.push("The application deadline has passed.");
  }

  const campusMatches =
    input.driveCampusId === input.studentCampusId ||
    input.targetCampusIds.includes(input.studentCampusId);
  if (!campusMatches) {
    reasons.push("This drive is not open to your enrolled campus.");
  }

  if (input.verificationStatus !== "verified") {
    reasons.push(
      "Your institutional student record must be verified before applying."
    );
  }

  if (!input.isPlacementEligible) {
    reasons.push("Your placement eligibility is currently restricted.");
  }

  if (input.hasActivePause) {
    reasons.push(
      "You have an active placement pause or suspension period."
    );
  }

  const criteria = input.eligibilityCriteria ?? {};
  if (typeof criteria.minCgpa === "number") {
    if (input.cgpaVerified === null) {
      return {
        status: "unavailable",
        canApply: false,
        reasons: [
          "Verified CGPA is not yet available in your institutional record to evaluate eligibility.",
        ],
      };
    }
    if (input.cgpaVerified < criteria.minCgpa) {
      reasons.push(`Requires minimum verified CGPA of ${criteria.minCgpa}.`);
    }
  }

  if (
    typeof criteria.maxBacklogs === "number" &&
    input.activeBacklogsCount > criteria.maxBacklogs
  ) {
    reasons.push(
      `Exceeds maximum permitted active backlogs (${criteria.maxBacklogs}).`
    );
  }

  if (criteria.finalYearOnly === true && !input.isFinalYear) {
    reasons.push("Restricted to final-year students.");
  }

  // Premium drives require applied Trust Score >= TRUST_SCORE_PREMIUM_THRESHOLD (95)
  const requiredTrustScore =
    typeof criteria.minTrustScore === "number"
      ? criteria.minTrustScore
      : input.driveTier === "premium"
        ? TRUST_SCORE_PREMIUM_THRESHOLD
        : null;

  if (requiredTrustScore !== null) {
    if (input.appliedTrustScore === null) {
      return {
        status: "unavailable",
        canApply: false,
        reasons: [
          "Your verified Trust Score account is not yet provisioned to evaluate eligibility for this drive.",
        ],
      };
    }
    if (input.appliedTrustScore < requiredTrustScore) {
      reasons.push(
        `Requires an applied Trust Score of at least ${requiredTrustScore} (current applied score: ${input.appliedTrustScore}).`
      );
    }
  }

  if (reasons.length > 0) {
    return { status: "ineligible", canApply: false, reasons };
  }

  return {
    status: "eligible",
    canApply: true,
    reasons: ["You meet all campus, academic, and Trust Score requirements."],
  };
}

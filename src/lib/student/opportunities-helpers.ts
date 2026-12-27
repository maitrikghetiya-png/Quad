import type { DriveTier, OpportunityCategory } from "../../types/index.ts";

export type EmploymentType = "internship" | "full_time" | "ppo_conversion";

export interface EligibilityCriteriaJson {
  minCgpa?: number;
  maxBacklogs?: number;
  finalYearOnly?: boolean;
  notes?: string;
}

export interface StudentEligibilityProfile {
  isPlacementEligible: boolean;
  cgpaVerified: number | null;
  activeBacklogsCount: number;
  isFinalYear: boolean;
}

export interface OpportunityBoardItem {
  id: string;
  title: string;
  companyName: string;
  roleTitle: string;
  location: string | null;
  employmentType: EmploymentType;
  driveTier: DriveTier;
  opportunityCategory: OpportunityCategory;
  fixedCtcInr: number | null;
  applicationDeadline: string;
  eligibilitySummary: string;
  isStudentEligible: boolean;
  eligibilityReason: string;
  isExpired: boolean;
  hasApplied: boolean;
  isBookmarked: boolean;
  createdAt: string;
}

export function formatCompensationInr(fixedCtcInr: number | null): string {
  if (fixedCtcInr === null || !Number.isFinite(fixedCtcInr)) {
    return "Not disclosed";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(fixedCtcInr);
}

export function summarizeEligibilityCriteria(
  raw: Record<string, unknown> | null | undefined
): string {
  if (!raw || typeof raw !== "object") {
    return "As per official drive notice";
  }
  const parts: string[] = [];
  if (typeof raw.minCgpa === "number") {
    parts.push(`Min CGPA ${raw.minCgpa}`);
  }
  if (typeof raw.maxBacklogs === "number") {
    parts.push(`Max backlogs ${raw.maxBacklogs}`);
  }
  if (raw.finalYearOnly === true) {
    parts.push("Final year only");
  }
  if (typeof raw.notes === "string" && raw.notes.trim().length > 0) {
    parts.push(raw.notes.trim());
  }
  return parts.length > 0 ? parts.join(" • ") : "As per official drive notice";
}

export function evaluateStudentEligibility(
  student: StudentEligibilityProfile,
  criteriaRaw: Record<string, unknown> | null | undefined
): { eligible: boolean; reason: string } {
  if (!student.isPlacementEligible) {
    return {
      eligible: false,
      reason: "Placement eligibility is currently paused or restricted.",
    };
  }
  if (!criteriaRaw || typeof criteriaRaw !== "object") {
    return { eligible: true, reason: "Eligible for campus drive" };
  }
  if (
    typeof criteriaRaw.minCgpa === "number" &&
    (student.cgpaVerified === null || student.cgpaVerified < criteriaRaw.minCgpa)
  ) {
    return {
      eligible: false,
      reason: `Requires verified CGPA ≥ ${criteriaRaw.minCgpa}`,
    };
  }
  if (
    typeof criteriaRaw.maxBacklogs === "number" &&
    student.activeBacklogsCount > criteriaRaw.maxBacklogs
  ) {
    return {
      eligible: false,
      reason: `Maximum ${criteriaRaw.maxBacklogs} active backlogs permitted`,
    };
  }
  if (criteriaRaw.finalYearOnly === true && !student.isFinalYear) {
    return { eligible: false, reason: "Restricted to final-year students" };
  }
  return { eligible: true, reason: "Eligible for campus drive" };
}

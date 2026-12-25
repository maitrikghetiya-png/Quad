/**
 * Core domain types for QUAD CSE.
 * Aligned with docs/USER-ROLES.md, docs/ATTENDANCE-POLICY.md, and docs/PLACEMENT-POLICY.md.
 */

export type CampusCode = "bengaluru" | "patna" | "mangalore";

export type CampusRolloutStatus = "pilot" | "planned" | "active";

export type UserRole =
  | "student"
  | "placement_coordinator"
  | "head_of_partnerships"
  | "student_success"
  | "faculty_admin"
  | "conduct_panel"
  | "appeals_committee"
  | "director"
  | "super_admin";

export type TrustStanding =
  | "quad_trusted"
  | "good_standing"
  | "caution"
  | "restricted"
  | "suspended";

export type DriveTier = "open" | "standard" | "premium";

export type AttendanceStatus =
  | "present"
  | "late_entry"
  | "early_exit"
  | "absent";

export type OpportunityCategory = "mandatory" | "opt_in" | "selection_based";

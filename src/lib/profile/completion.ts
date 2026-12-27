export type ProfileCompletionStatus =
  | "incomplete"
  | "in_progress"
  | "complete";

export interface ProfileCompletionFieldConfig {
  key:
    | "institutionalVerification"
    | "contactPhone"
    | "bio"
    | "linkedinUrl"
    | "skillsSummary"
    | "activeCvStorageKey"
    | "careerInterests"
    | "githubUrl"
    | "portfolioUrl";
  label: string;
  required: boolean;
  requiresVerification: boolean;
  href: string;
}

/**
 * Single configurable field definition shared across backend APIs and frontend UI.
 * Optional fields are tracked for guidance without inflating required completion percentage.
 */
export const DEFAULT_PROFILE_COMPLETION_CONFIG: readonly ProfileCompletionFieldConfig[] =
  [
    {
      key: "institutionalVerification",
      label: "Verified Institutional Record",
      required: true,
      requiresVerification: true,
      href: "/student/academics",
    },
    {
      key: "contactPhone",
      label: "Contact Phone",
      required: true,
      requiresVerification: false,
      href: "/student/profile",
    },
    {
      key: "bio",
      label: "Career Bio",
      required: true,
      requiresVerification: false,
      href: "/student/profile",
    },
    {
      key: "linkedinUrl",
      label: "LinkedIn URL",
      required: true,
      requiresVerification: false,
      href: "/student/profile",
    },
    {
      key: "skillsSummary",
      label: "Skills",
      required: true,
      requiresVerification: false,
      href: "/student/profile",
    },
    {
      key: "activeCvStorageKey",
      label: "Resume / CV",
      required: true,
      requiresVerification: false,
      href: "/student/documents",
    },
    {
      key: "careerInterests",
      label: "Career Interests",
      required: false,
      requiresVerification: false,
      href: "/student/profile",
    },
    {
      key: "githubUrl",
      label: "GitHub URL",
      required: false,
      requiresVerification: false,
      href: "/student/profile",
    },
    {
      key: "portfolioUrl",
      label: "Portfolio URL",
      required: false,
      requiresVerification: false,
      href: "/student/profile",
    },
  ] as const;

export interface StudentCompletionInput {
  verificationStatus?: string | null;
  contactPhone?: string | null;
  bio?: string | null;
  linkedinUrl?: string | null;
  skillsSummary?: unknown;
  activeCvStorageKey?: string | null;
  careerInterests?: unknown;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
}

export interface MissingProfileField {
  key: ProfileCompletionFieldConfig["key"];
  label: string;
  required: boolean;
  href: string;
  reason: string;
}

export interface ProfileCompletionResult {
  percentage: number;
  status: ProfileCompletionStatus;
  completedRequiredCount: number;
  totalRequiredCount: number;
  missingRequiredFields: MissingProfileField[];
  missingOptionalFields: MissingProfileField[];
}

function isFieldSatisfied(
  field: ProfileCompletionFieldConfig,
  input: StudentCompletionInput
): boolean {
  if (field.key === "institutionalVerification") {
    if (field.requiresVerification) {
      return input.verificationStatus === "verified";
    }
    return Boolean(input.verificationStatus);
  }
  if (field.key === "skillsSummary") {
    return Array.isArray(input.skillsSummary) && input.skillsSummary.length > 0;
  }
  if (field.key === "careerInterests") {
    return (
      Array.isArray(input.careerInterests) && input.careerInterests.length > 0
    );
  }
  const raw = input[field.key];
  return typeof raw === "string" && raw.trim().length > 0;
}

/**
 * Computes profile completion deterministically from `config`.
 * Unverified institutional fields do NOT count when `requiresVerification` is true.
 */
export function calculateStudentProfileCompletion(
  input: StudentCompletionInput,
  config: readonly ProfileCompletionFieldConfig[] = DEFAULT_PROFILE_COMPLETION_CONFIG
): ProfileCompletionResult {
  const requiredFields = config.filter((f) => f.required);
  const optionalFields = config.filter((f) => !f.required);

  const missingRequiredFields: MissingProfileField[] = [];
  const missingOptionalFields: MissingProfileField[] = [];

  let completedRequiredCount = 0;

  for (const field of requiredFields) {
    if (isFieldSatisfied(field, input)) {
      completedRequiredCount += 1;
    } else {
      missingRequiredFields.push({
        key: field.key,
        label: field.label,
        required: true,
        href: field.href,
        reason:
          field.requiresVerification && input.verificationStatus !== "verified"
            ? "Pending staff verification"
            : "Required field missing",
      });
    }
  }

  for (const field of optionalFields) {
    if (!isFieldSatisfied(field, input)) {
      missingOptionalFields.push({
        key: field.key,
        label: field.label,
        required: false,
        href: field.href,
        reason: "Optional enrichment",
      });
    }
  }

  const totalRequiredCount = requiredFields.length;
  const percentage =
    totalRequiredCount === 0
      ? 0
      : Math.round((completedRequiredCount / totalRequiredCount) * 100);

  let status: ProfileCompletionStatus = "incomplete";
  if (percentage === 100) {
    status = "complete";
  } else if (percentage > 0) {
    status = "in_progress";
  }

  return {
    percentage,
    status,
    completedRequiredCount,
    totalRequiredCount,
    missingRequiredFields,
    missingOptionalFields,
  };
}

export type ProfileCompletionStatus =
  | "incomplete"
  | "in_progress"
  | "complete";

export interface StudentCompletionInput {
  contactPhone?: string | null;
  bio?: string | null;
  linkedinUrl?: string | null;
  skillsSummary?: unknown;
  activeCvStorageKey?: string | null;
}

export function calculateStudentProfileCompletion(
  input: StudentCompletionInput
): { percentage: number; status: ProfileCompletionStatus } {
  const checks = [
    Boolean(input.contactPhone && input.contactPhone.trim().length > 0),
    Boolean(input.bio && input.bio.trim().length > 0),
    Boolean(input.linkedinUrl && input.linkedinUrl.trim().length > 0),
    Array.isArray(input.skillsSummary) && input.skillsSummary.length > 0,
    Boolean(
      input.activeCvStorageKey && input.activeCvStorageKey.trim().length > 0
    ),
  ];

  const completedCount = checks.filter(Boolean).length;
  const percentage = Math.round((completedCount / checks.length) * 100);

  let status: ProfileCompletionStatus = "incomplete";
  if (percentage === 100) {
    status = "complete";
  } else if (percentage > 0) {
    status = "in_progress";
  }

  return { percentage, status };
}

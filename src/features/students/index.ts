import type { CampusCode } from "@/types";

export interface StudentSummary {
  id: string;
  campus: CampusCode;
  fullName: string;
  programme: string;
  batch: string;
}

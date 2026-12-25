import type { CampusCode } from "@/types";

export interface GovernanceCaseSummary {
  id: string;
  campus: CampusCode;
  itemCode: string;
  status: "recorded" | "noticed" | "responded" | "decided" | "appealed" | "closed";
}

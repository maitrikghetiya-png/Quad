import type { CampusCode } from "@/types";

export interface CompanyPartnerSummary {
  id: string;
  name: string;
  campuses: CampusCode[];
}

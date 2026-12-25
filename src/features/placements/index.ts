import type { CampusCode, DriveTier } from "@/types";

export interface PlacementDriveSummary {
  id: string;
  title: string;
  tier: DriveTier;
  campuses: CampusCode[];
}

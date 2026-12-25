import type { CampusCode, CampusRolloutStatus } from "@/types";

export interface CampusConfig {
  code: CampusCode;
  name: string;
  rolloutStatus: CampusRolloutStatus;
  enabledForPilot: boolean;
}

export const CAMPUSES: Record<CampusCode, CampusConfig> = {
  bengaluru: {
    code: "bengaluru",
    name: "Bengaluru",
    rolloutStatus: "pilot",
    enabledForPilot: true,
  },
  patna: {
    code: "patna",
    name: "Patna",
    rolloutStatus: "planned",
    enabledForPilot: false,
  },
  mangalore: {
    code: "mangalore",
    name: "Mangalore",
    rolloutStatus: "planned",
    enabledForPilot: false,
  },
};

export const CAMPUS_LIST: CampusConfig[] = Object.values(CAMPUSES);

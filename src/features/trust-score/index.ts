import type { TrustStanding } from "@/types";

export interface TrustScoreSnapshot {
  studentId: string;
  score: number;
  standing: TrustStanding;
  isPaused: boolean;
}

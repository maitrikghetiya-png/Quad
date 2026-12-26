/**
 * Central PostgreSQL / Supabase Database TypeScript definitions for QUAD CSE.
 * Populated and regenerated as Phase 4 SQL migrations are applied.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: Record<
      string,
      {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      }
    >;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      campus_code: "bengaluru" | "patna" | "mangalore";
      user_role:
        | "student"
        | "placement_coordinator"
        | "head_of_partnerships"
        | "student_success"
        | "faculty_admin"
        | "conduct_panel"
        | "appeals_committee"
        | "director"
        | "super_admin";
      drive_tier: "open" | "standard" | "premium";
      trust_standing:
        | "quad_trusted"
        | "good_standing"
        | "caution"
        | "restricted"
        | "suspended";
    };
    CompositeTypes: Record<string, never>;
  };
}

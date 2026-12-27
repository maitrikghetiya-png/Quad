import { z } from "zod";

export const ACHIEVEMENT_CATEGORIES = [
  "hackathon_participation",
  "hackathon_win",
  "certification",
  "technical_project",
  "internship",
  "competition",
  "leadership",
  "research_publication",
] as const;

export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === "") return true;
      try {
        const u = new URL(val);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Please enter a valid http:// or https:// URL." }
  )
  .nullable()
  .optional();

export const createAchievementSchema = z
  .object({
    category: z.enum(ACHIEVEMENT_CATEGORIES),
    title: z.string().trim().min(3, "Title must be at least 3 characters.").max(160),
    issuerOrOrganizer: z.string().trim().max(160).nullable().optional(),
    achievedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
    description: z.string().trim().max(1000).nullable().optional(),
    externalUrl: optionalHttpUrlSchema,
    proofStorageKey: z.string().trim().max(300).nullable().optional(),
  })
  .strict();

export const updatePendingAchievementSchema = createAchievementSchema
  .partial()
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: "At least one field must be provided to update.",
  });

export const staffReviewAchievementSchema = z
  .object({
    decision: z.enum(["verified", "rejected"]),
    reviewNotes: z.string().trim().max(1000).optional(),
  })
  .strict();

import { z } from "zod";
import { emailSchema } from "./common";

const phoneSchema = z
  .string()
  .trim()
  .min(7, "Phone number must be at least 7 characters.")
  .max(20, "Phone number must be at most 20 characters.");

const optionalUrlSchema = z
  .string()
  .trim()
  .url("Please enter a valid URL.")
  .or(z.literal(""))
  .nullable()
  .optional();

/**
 * Permitted self-editable personal fields for students.
 * `.strict()` rejects any attempt to submit verified institutional fields
 * (e.g. rollNumber, fullName, campusId, programmeId, batchId, academicYear, verificationStatus).
 */
export const studentSelfUpdateSchema = z
  .object({
    preferredName: z.string().trim().max(100).nullable().optional(),
    bio: z.string().trim().max(1000).nullable().optional(),
    linkedinUrl: optionalUrlSchema,
    githubUrl: optionalUrlSchema,
    portfolioUrl: optionalUrlSchema,
    skillsSummary: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
    contactPhone: phoneSchema.nullable().optional(),
    alternateEmail: emailSchema.nullable().optional(),
    emergencyContactName: z.string().trim().max(120).nullable().optional(),
    emergencyContactPhone: phoneSchema.nullable().optional(),
    publicShowcaseConsent: z.boolean().optional(),
  })
  .strict();

export type StudentSelfUpdateValues = z.infer<typeof studentSelfUpdateSchema>;

/**
 * Permitted self-editable fields for staff profiles.
 * `.strict()` prevents modifying staff_category, employee_code, campus_id, or verification_status.
 */
export const staffSelfUpdateSchema = z
  .object({
    workPhone: phoneSchema.nullable().optional(),
    officeLocation: z.string().trim().max(160).nullable().optional(),
    bio: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export type StaffSelfUpdateValues = z.infer<typeof staffSelfUpdateSchema>;

/**
 * Institutional identity fields that require authorized staff approval to modify.
 */
export const institutionalChangeRequestSchema = z.object({
  targetProfileType: z.enum(["student", "staff"]),
  requestedChanges: z
    .object({
      fullName: z.string().trim().min(2).max(160).optional(),
      rollNumber: z.string().trim().min(2).max(64).optional(),
      campusId: z.string().uuid().optional(),
      programmeId: z.string().uuid().optional(),
      batchId: z.string().uuid().optional(),
      academicYear: z.number().int().min(1).max(6).optional(),
      designation: z.string().trim().min(2).max(120).optional(),
      department: z.string().trim().min(2).max(120).optional(),
    })
    .strict()
    .refine((obj) => Object.keys(obj).length > 0, {
      message: "At least one institutional field change must be requested.",
    }),
  reason: z
    .string()
    .trim()
    .min(10, "Please provide a clear reason (at least 10 characters).")
    .max(1000),
});

export type InstitutionalChangeRequestValues = z.infer<
  typeof institutionalChangeRequestSchema
>;

export const reviewChangeRequestSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  reviewNotes: z.string().trim().max(1000).optional(),
});

export type ReviewChangeRequestValues = z.infer<
  typeof reviewChangeRequestSchema
>;

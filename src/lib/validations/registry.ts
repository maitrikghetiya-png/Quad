import { z } from "zod";
import { emailSchema } from "./common";

export const registryVerificationStatusSchema = z.enum([
  "pending",
  "verified",
  "rejected",
  "inactive",
]);

export type RegistryVerificationStatus = z.infer<
  typeof registryVerificationStatusSchema
>;

export const registryEnrollmentStatusSchema = z.enum([
  "enrolled",
  "on_leave",
  "graduated",
  "withdrawn",
]);

export const registrySearchQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  campusId: z.string().uuid().optional(),
  programmeId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  verificationStatus: registryVerificationStatusSchema.optional(),
  enrollmentStatus: registryEnrollmentStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

export const createStudentRegistrySchema = z.object({
  campusId: z.string().uuid(),
  programmeId: z.string().uuid(),
  batchId: z.string().uuid(),
  rollNumber: z.string().trim().min(2).max(64),
  officialEmail: emailSchema,
  fullName: z.string().trim().min(2).max(160),
  academicYear: z.number().int().min(1).max(6).optional(),
  verificationStatus: registryVerificationStatusSchema.default("pending"),
  notes: z.string().trim().max(1000).optional(),
});

export const updateStudentRegistrySchema = z
  .object({
    fullName: z.string().trim().min(2).max(160).optional(),
    rollNumber: z.string().trim().min(2).max(64).optional(),
    officialEmail: emailSchema.optional(),
    campusId: z.string().uuid().optional(),
    programmeId: z.string().uuid().optional(),
    batchId: z.string().uuid().optional(),
    academicYear: z.number().int().min(1).max(6).nullable().optional(),
    enrollmentStatus: registryEnrollmentStatusSchema.optional(),
    academicStanding: z.string().trim().min(1).max(64).optional(),
    cgpaVerified: z.number().min(0).max(10).nullable().optional(),
    activeBacklogsCount: z.number().int().min(0).optional(),
    isFinalYear: z.boolean().optional(),
    isPlacementEligible: z.boolean().optional(),
    verificationStatus: registryVerificationStatusSchema.optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: "At least one field must be provided to update.",
  });

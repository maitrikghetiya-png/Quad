import { z } from "zod";
import { emailSchema } from "./common";

export const recruiterEnquirySchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters"),
  recruiterName: z
    .string()
    .trim()
    .min(2, "Recruiter name must be at least 2 characters"),
  officialEmail: emailSchema,
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(20, "Phone number is too long")
    .regex(/^[0-9+\-\s()]+$/, "Phone number contains invalid characters"),
  hiringRequirement: z.enum(
    ["internships", "full_time", "both", "campus_event"],
    {
      error: "Select a hiring requirement",
    }
  ),
  message: z
    .string()
    .trim()
    .min(10, "Please provide at least 10 characters about your hiring needs"),
});

export type RecruiterEnquiryValues = z.infer<typeof recruiterEnquirySchema>;

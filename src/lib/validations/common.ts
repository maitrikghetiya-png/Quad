import { z } from "zod";

export const campusCodeSchema = z.enum(["bengaluru", "patna", "mangalore"]);

export const emailSchema = z.string().trim().email("Enter a valid email address");

/** Input validation schemas (zod) shared by API routes and services. */
import { z } from "zod";
import { ROLES } from "@/db/schema";
import { isValidDateString, isValidTimeString } from "./dates";

const trimmed = (max: number) => z.string().trim().min(1, "Required").max(max, `At most ${max} characters`);
const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const isEmail = (v: string) => z.email().safeParse(v).success;

export const dateString = z.string().refine(isValidDateString, "Use a valid date (YYYY-MM-DD)");
export const timeString = z.string().refine(isValidTimeString, "Use a valid time (HH:MM)");

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,40}$/, "3-40 characters: letters, numbers, dot, dash or underscore");

export const passwordSchema = z
  .string()
  .min(8, "At least 8 characters")
  .max(128, "At most 128 characters")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Must contain at least one letter and one number");

const interviewFields = {
  candidateName: trimmed(120),
  candidatePhone: optionalTrimmed(30).refine((v) => !v || /^[+\d][\d\s-]{6,}$/.test(v), "Invalid phone number"),
  candidateEmail: optionalTrimmed(160).refine((v) => !v || isEmail(v), "Invalid email"),
  position: optionalTrimmed(120),
  pocName: trimmed(120),
  interviewerName: trimmed(120),
  visitDate: dateString,
  slotStart: timeString,
  slotEnd: timeString,
  notes: optionalTrimmed(1000),
};

export const interviewCreateSchema = z.object(interviewFields).refine((v) => v.slotEnd > v.slotStart, {
  message: "End time must be after start time",
  path: ["slotEnd"],
});

export const interviewUpdateSchema = z
  .object(interviewFields)
  .partial()
  .refine((v) => !(v.slotStart && v.slotEnd) || v.slotEnd > v.slotStart, {
    message: "End time must be after start time",
    path: ["slotEnd"],
  });

export const interviewRangeSchema = z
  .object({ from: dateString, to: dateString })
  .refine((v) => v.to >= v.from, { message: "'to' must be on or after 'from'", path: ["to"] });

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Required").max(40),
  password: z.string().min(1, "Required").max(128),
});

export const userCreateSchema = z.object({
  username: usernameSchema,
  fullName: trimmed(120),
  email: optionalTrimmed(160).refine((v) => !v || isEmail(v), "Invalid email"),
  role: z.enum(ROLES),
  password: passwordSchema,
});

export const userUpdateSchema = z.object({
  fullName: trimmed(120).optional(),
  // Outer .optional(): when `email` is omitted it stays undefined (unchanged) instead of being cleared.
  email: optionalTrimmed(160)
    .refine((v) => !v || isEmail(v), "Invalid email")
    .optional(),
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
  password: passwordSchema.optional(),
});

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Required"), newPassword: passwordSchema })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: "New password must be different from the current one",
    path: ["newPassword"],
  });

export type InterviewInput = z.infer<typeof interviewCreateSchema>;
export type InterviewUpdateInput = z.infer<typeof interviewUpdateSchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;

/** Turn zod issues into { field: message } for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

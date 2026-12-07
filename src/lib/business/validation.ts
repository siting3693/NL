import { z } from "zod";
import { normalizeBusinessSlug } from "./slug";

function isIanaTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const profileFields = {
  businessName: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000),
  category: z.string().trim().min(2).max(80),
  contactEmail: z.string().trim().email().max(320),
  contactPhone: z
    .string()
    .trim()
    .max(32)
    .transform((value) => value || null),
  address: z.string().trim().min(1).max(500),
  timezone: z.string().trim().min(1).max(100).refine(isIanaTimezone),
};

export const createBusinessSchema = z
  .object({
    ...profileFields,
    slug: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .transform(normalizeBusinessSlug)
      .pipe(
        z
          .string()
          .min(3)
          .max(63)
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      ),
  })
  .strict();

export const updateBusinessSchema = z.object(profileFields).strict();

export const idempotencyKeySchema = z
  .string()
  .uuid()
  .transform((value) => value.toLowerCase());

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;

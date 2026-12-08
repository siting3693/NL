import { z } from "zod";
import {
  WEBSITE_TEMPLATE_IDS,
  WEBSITE_THEME_PRESET_IDS,
} from "./types";

export const websiteConfigurationSchema = z
  .object({
    templateId: z.enum(WEBSITE_TEMPLATE_IDS),
    publicProfile: z
      .object({
        businessName: z.string().trim().min(2).max(120),
        description: z.string().trim().max(1000),
        category: z.string().trim().min(2).max(80),
        contactEmail: z.string().trim().email().max(320),
        contactPhone: z.union([
          z
            .string()
            .trim()
            .max(32)
            .transform((value) => value || null),
          z.null(),
        ]),
        address: z.string().trim().min(1).max(500),
        visibility: z
          .object({
            showEmail: z.boolean(),
            showPhone: z.boolean(),
            showAddress: z.boolean(),
          })
          .strict(),
      })
      .strict(),
    content: z
      .object({
        headline: z.string().trim().min(1).max(120),
        introduction: z.string().trim().max(2000),
        themePresetId: z.enum(WEBSITE_THEME_PRESET_IDS),
        sections: z
          .object({
            about: z.boolean(),
            contact: z.boolean(),
          })
          .strict(),
      })
      .strict(),
  })
  .strict();

export const publishWebsiteSchema = websiteConfigurationSchema
  .extend({
    expectedVersion: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  })
  .strict();

export type WebsiteConfigurationInput = z.infer<
  typeof websiteConfigurationSchema
>;
export type PublishWebsiteInput = z.infer<typeof publishWebsiteSchema>;

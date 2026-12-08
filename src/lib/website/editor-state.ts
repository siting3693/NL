import type { BusinessProfile } from "@/lib/business/types";
import type {
  PublishedWebsiteResponse,
  WebsiteConfiguration,
  WebsiteEditorData,
} from "./types";
import { websiteConfigurationSchema } from "./validation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function profileSnapshot(
  profile: BusinessProfile,
  visibility: WebsiteConfiguration["publicProfile"]["visibility"],
): WebsiteConfiguration["publicProfile"] {
  return {
    businessName: profile.businessName,
    description: profile.description,
    category: profile.category,
    contactEmail: profile.contactEmail,
    contactPhone: profile.contactPhone,
    address: profile.address,
    visibility,
  };
}

export function createWebsiteEditorConfiguration(
  data: WebsiteEditorData,
): WebsiteConfiguration {
  const { publishedWebsite, currentBusinessProfile } = data;
  if (publishedWebsite) {
    return {
      templateId: publishedWebsite.templateId,
      publicProfile: {
        ...publishedWebsite.publicProfile,
        visibility: { ...publishedWebsite.publicProfile.visibility },
      },
      content: {
        ...publishedWebsite.content,
        sections: { ...publishedWebsite.content.sections },
      },
    };
  }

  return {
    templateId: "local-service-v1",
    publicProfile: profileSnapshot(currentBusinessProfile, {
      showEmail: false,
      showPhone: false,
      showAddress: false,
    }),
    content: {
      headline: currentBusinessProfile.businessName,
      introduction: currentBusinessProfile.description,
      themePresetId: "warm-professional-v1",
      sections: { about: false, contact: true },
    },
  };
}

export function synchronizeWebsiteProfile(
  current: WebsiteConfiguration,
  profile: BusinessProfile,
): WebsiteConfiguration {
  return {
    ...current,
    publicProfile: {
      ...profileSnapshot(profile, current.publicProfile.visibility),
    },
  };
}

export function createConfigurationFromPublished(
  publishedWebsite: PublishedWebsiteResponse | null,
  currentBusinessProfile: BusinessProfile,
): WebsiteConfiguration {
  return createWebsiteEditorConfiguration({
    publishedWebsite,
    currentBusinessProfile,
  });
}

export function parsePublishedWebsiteResponse(
  value: unknown,
): PublishedWebsiteResponse {
  const allowedFields = new Set([
    "templateId",
    "publicProfile",
    "content",
    "schemaVersion",
    "version",
    "publishedAt",
  ]);
  if (
    !isRecord(value) ||
    Object.keys(value).some((field) => !allowedFields.has(field)) ||
    value.schemaVersion !== 1 ||
    typeof value.version !== "number" ||
    !Number.isSafeInteger(value.version) ||
    value.version < 1 ||
    typeof value.publishedAt !== "string" ||
    Number.isNaN(Date.parse(value.publishedAt))
  ) {
    throw new Error("The published website response is invalid.");
  }

  const parsedConfiguration = websiteConfigurationSchema.safeParse({
    templateId: value.templateId,
    publicProfile: value.publicProfile,
    content: value.content,
  });
  if (!parsedConfiguration.success) {
    throw new Error("The published website response is invalid.");
  }

  return {
    ...parsedConfiguration.data,
    schemaVersion: 1,
    version: value.version,
    publishedAt: value.publishedAt,
  };
}

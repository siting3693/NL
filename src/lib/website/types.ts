import type { Timestamp } from "firebase-admin/firestore";
import type { BusinessProfile } from "@/lib/business/types";

export const WEBSITE_TEMPLATE_IDS = [
  "local-service-v1",
  "modern-professional-v1",
  "classic-trade-v1",
] as const;

export type WebsiteTemplateId = (typeof WEBSITE_TEMPLATE_IDS)[number];

export const WEBSITE_THEME_PRESET_IDS = [
  "warm-professional-v1",
  "navy-gold-v1",
  "warm-neutral-v1",
] as const;

export type WebsiteThemePresetId =
  (typeof WEBSITE_THEME_PRESET_IDS)[number];

export interface WebsiteContactVisibility {
  showEmail: boolean;
  showPhone: boolean;
  showAddress: boolean;
}

export interface WebsiteProfileSnapshot {
  businessName: string;
  description: string;
  category: string;
  contactEmail: string;
  contactPhone: string | null;
  address: string;
  visibility: WebsiteContactVisibility;
}

export interface WebsiteContent {
  headline: string;
  introduction: string;
  themePresetId: WebsiteThemePresetId;
  sections: {
    about: boolean;
    contact: boolean;
  };
}

export interface WebsiteConfiguration {
  templateId: WebsiteTemplateId;
  publicProfile: WebsiteProfileSnapshot;
  content: WebsiteContent;
}

export interface PublicWebsiteDTO {
  slug: string;
  configuration: WebsiteConfiguration;
}

export interface PublishedWebsite extends WebsiteConfiguration {
  schemaVersion: 1;
  version: number;
  publishedAt: Timestamp;
}

export interface PublishedWebsiteResponse
  extends Omit<PublishedWebsite, "publishedAt"> {
  publishedAt: string;
}

export interface WebsiteEditorData {
  publishedWebsite: PublishedWebsiteResponse | null;
  currentBusinessProfile: BusinessProfile;
}

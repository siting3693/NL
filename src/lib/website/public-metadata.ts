import type { Metadata } from "next";
import type { PublicWebsiteDTO } from "./types";

export function validateAppBaseUrl(
  value: string | undefined,
  production = process.env.NODE_ENV === "production",
): URL {
  if (!value || value.trim() !== value) {
    throw new Error("APP_BASE_URL must be configured as an absolute URL.");
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("APP_BASE_URL must be configured as an absolute URL.");
  }

  if (
    (url.protocol !== "https:" && url.protocol !== "http:") ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (production && url.protocol !== "https:")
  ) {
    throw new Error("APP_BASE_URL must be a secure origin without a path.");
  }

  return url;
}

export function getAppBaseUrl(): URL {
  return validateAppBaseUrl(process.env.APP_BASE_URL);
}

export function createPublicWebsiteMetadata(
  website: PublicWebsiteDTO,
  baseUrl: URL,
): Metadata {
  const { configuration } = website;
  const title = `${configuration.publicProfile.businessName} | ${configuration.content.headline}`;
  const description =
    configuration.content.introduction ||
    configuration.publicProfile.description;
  const canonicalUrl = new URL(`/b/${website.slug}`, baseUrl).toString();

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      title,
      description,
      url: canonicalUrl,
      siteName: configuration.publicProfile.businessName,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

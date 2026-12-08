import {
  FieldPath,
  Timestamp,
  type DocumentData,
  type Firestore,
} from "firebase-admin/firestore";
import type { BusinessProfile } from "@/lib/business/types";
import type {
  PublishedWebsite,
  PublishedWebsiteResponse,
  WebsiteEditorData,
} from "./types";
import {
  publishWebsiteSchema,
  websiteConfigurationSchema,
} from "./validation";

export type WebsiteErrorCode =
  | "business_not_found"
  | "business_deleted"
  | "version_conflict";

export class WebsiteError extends Error {
  constructor(readonly code: WebsiteErrorCode) {
    super(code);
    this.name = "WebsiteError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertBusinessId(businessId: string): void {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      businessId,
    )
  ) {
    throw new WebsiteError("business_not_found");
  }
}

function assertOwner(ownerUid: string): void {
  if (!ownerUid || ownerUid.includes("/") || ownerUid.length > 128) {
    throw new Error("Invalid authenticated owner identity.");
  }
}

function readString(data: DocumentData, field: string): string {
  const value = data[field];
  if (typeof value !== "string") {
    throw new Error(`Business field ${field} is invalid.`);
  }
  return value;
}

function readNullableString(data: DocumentData, field: string): string | null {
  const value = data[field];
  if (value === null || typeof value === "string") return value;
  throw new Error(`Business field ${field} is invalid.`);
}

function readBusinessProfile(data: DocumentData): BusinessProfile {
  return {
    businessName: readString(data, "businessName"),
    description: readString(data, "description"),
    category: readString(data, "category"),
    contactEmail: readString(data, "contactEmail"),
    contactPhone: readNullableString(data, "contactPhone"),
    address: readString(data, "address"),
    timezone: readString(data, "timezone"),
  };
}

function readPublishedWebsite(data: DocumentData): PublishedWebsite | null {
  const websiteValue = data.website;
  if (websiteValue === undefined || websiteValue === null) return null;
  if (!isRecord(websiteValue)) {
    throw new Error("Stored website data is invalid.");
  }

  const publishedValue = websiteValue.published;
  if (publishedValue === undefined || publishedValue === null) return null;
  if (!isRecord(publishedValue)) {
    throw new Error("Stored published website is invalid.");
  }

  const parsedConfiguration = websiteConfigurationSchema.safeParse({
    templateId: publishedValue.templateId,
    publicProfile: publishedValue.publicProfile,
    content: publishedValue.content,
  });
  const version = publishedValue.version;
  if (
    publishedValue.schemaVersion !== 1 ||
    typeof version !== "number" ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    !(publishedValue.publishedAt instanceof Timestamp) ||
    !parsedConfiguration.success
  ) {
    throw new Error("Stored published website is invalid.");
  }

  return {
    ...parsedConfiguration.data,
    schemaVersion: 1,
    version,
    publishedAt: publishedValue.publishedAt,
  };
}

function toPublishedWebsiteResponse(
  website: PublishedWebsite,
): PublishedWebsiteResponse {
  const { publishedAt, ...snapshot } = website;
  return {
    ...snapshot,
    publishedAt: publishedAt.toDate().toISOString(),
  };
}

function getBusinessStatusError(status: unknown): Error {
  if (status === "deleted") return new WebsiteError("business_deleted");
  return new Error("Business status is invalid.");
}

export async function getWebsiteForOwner(
  db: Firestore,
  ownerUid: string,
  businessId: string,
): Promise<WebsiteEditorData> {
  assertOwner(ownerUid);
  assertBusinessId(businessId);

  const businessSnapshot = await db
    .collection("businesses")
    .doc(businessId)
    .get();
  if (
    !businessSnapshot.exists ||
    businessSnapshot.get("ownerUid") !== ownerUid
  ) {
    throw new WebsiteError("business_not_found");
  }
  if (businessSnapshot.get("status") !== "active") {
    throw getBusinessStatusError(businessSnapshot.get("status"));
  }

  const data = businessSnapshot.data();
  if (!data) throw new Error("Business record is missing.");

  const publishedWebsite = readPublishedWebsite(data);
  return {
    publishedWebsite: publishedWebsite
      ? toPublishedWebsiteResponse(publishedWebsite)
      : null,
    currentBusinessProfile: readBusinessProfile(data),
  };
}

export async function publishWebsite(
  db: Firestore,
  ownerUid: string,
  businessId: string,
  input: unknown,
): Promise<PublishedWebsiteResponse> {
  assertOwner(ownerUid);
  assertBusinessId(businessId);

  const parsedInput = publishWebsiteSchema.parse(input);
  const { expectedVersion, ...configuration } = parsedInput;
  const businessRef = db.collection("businesses").doc(businessId);

  const publishedWebsite = await db.runTransaction(async (transaction) => {
    const businessSnapshot = await transaction.get(businessRef);
    if (
      !businessSnapshot.exists ||
      businessSnapshot.get("ownerUid") !== ownerUid
    ) {
      throw new WebsiteError("business_not_found");
    }
    if (businessSnapshot.get("status") !== "active") {
      throw getBusinessStatusError(businessSnapshot.get("status"));
    }

    const businessData = businessSnapshot.data();
    if (!businessData) throw new Error("Business record is missing.");
    const currentWebsite = readPublishedWebsite(businessData);
    const currentVersion = currentWebsite?.version ?? 0;
    if (expectedVersion !== currentVersion) {
      throw new WebsiteError("version_conflict");
    }

    const now = Timestamp.now();
    const nextVersion: PublishedWebsite = {
      ...configuration,
      schemaVersion: 1,
      version: currentVersion + 1,
      publishedAt: now,
    };

    transaction.update(
      businessRef,
      new FieldPath("website", "published"),
      nextVersion,
      "updatedAt",
      now,
    );
    return nextVersion;
  });

  return toPublishedWebsiteResponse(publishedWebsite);
}

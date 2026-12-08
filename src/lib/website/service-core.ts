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
  PublicWebsiteDTO,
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

export class PublicWebsiteNotFound extends Error {
  constructor() {
    super("Public website not found.");
    this.name = "PublicWebsiteNotFound";
  }
}

class InvalidPublishedWebsiteError extends Error {
  constructor() {
    super("Stored published website is invalid.");
    this.name = "InvalidPublishedWebsiteError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBusinessId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

function isPublicSlug(value: string): boolean {
  return value.length <= 63 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function assertBusinessId(businessId: string): void {
  if (!isBusinessId(businessId)) {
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
    throw new InvalidPublishedWebsiteError();
  }

  const publishedValue = websiteValue.published;
  if (publishedValue === undefined || publishedValue === null) return null;
  if (!isRecord(publishedValue)) {
    throw new InvalidPublishedWebsiteError();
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
    throw new InvalidPublishedWebsiteError();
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

type HiddenContactEntry = {
  kind: "email" | "phone" | "address";
  value: string;
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isDistinctiveHiddenContact(entry: HiddenContactEntry): boolean {
  const trimmed = entry.value.trim();
  if (!trimmed) return false;
  if (entry.kind === "email") return true;
  if (entry.kind === "phone") {
    const digits = trimmed.replace(/\D/g, "");
    return digits.length >= 7;
  }
  return (trimmed.length >= 6 && /\s/.test(trimmed)) || trimmed.length >= 10;
}

function buildDistinctiveContactRegex(entry: HiddenContactEntry): RegExp {
  if (entry.kind === "email") {
    return new RegExp(escapeRegExp(entry.value), "giu");
  }
  if (entry.kind === "phone") {
    const digits = entry.value.replace(/\D/g, "");
    const digitSequencePattern = digits
      .split("")
      .map((digit) => escapeRegExp(digit))
      .join("[\\s().-]{0,2}");
    return new RegExp(
      `(?<![\\p{L}\\p{N}])\\+?[\\s(]{0,2}${digitSequencePattern}(?![\\p{L}\\p{N}])`,
      "giu",
    );
  }
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(entry.value)}(?![\\p{L}\\p{N}])`,
    "giu",
  );
}

function buildStandaloneTokenRegex(value: string): RegExp {
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(value)}(?![\\p{L}\\p{N}])`,
    "iu",
  );
}

function sanitizeFreeTextWithHiddenContacts(
  value: string,
  hiddenEntries: HiddenContactEntry[],
): string {
  const activeEntries = hiddenEntries
    .map((entry) => ({ kind: entry.kind, value: entry.value.trim() }))
    .filter((entry) => entry.value.length > 0)
    .sort((left, right) => right.value.length - left.value.length);

  let sanitized = value;
  for (const entry of activeEntries) {
    if (isDistinctiveHiddenContact(entry)) {
      sanitized = sanitized.replace(buildDistinctiveContactRegex(entry), "");
    } else if (buildStandaloneTokenRegex(entry.value).test(sanitized)) {
      return "";
    }
  }

  return sanitized;
}

export function createPublicWebsiteDTO(
  slug: string,
  website: PublishedWebsite,
): PublicWebsiteDTO {
  const { publicProfile } = website;
  const hiddenContacts: HiddenContactEntry[] = [
    ...(!publicProfile.visibility.showEmail
      ? [{ kind: "email" as const, value: publicProfile.contactEmail }]
      : []),
    ...(!publicProfile.visibility.showPhone && publicProfile.contactPhone
      ? [{ kind: "phone" as const, value: publicProfile.contactPhone }]
      : []),
    ...(!publicProfile.visibility.showAddress
      ? [{ kind: "address" as const, value: publicProfile.address }]
      : []),
  ];
  const sanitize = (value: string) =>
    sanitizeFreeTextWithHiddenContacts(value, hiddenContacts);
  const contactEmail = publicProfile.visibility.showEmail
    ? sanitize(publicProfile.contactEmail)
    : "";
  const contactPhone = publicProfile.visibility.showPhone
    ? sanitize(publicProfile.contactPhone ?? "")
    : "";
  const address = publicProfile.visibility.showAddress
    ? sanitize(publicProfile.address)
    : "";
  const showEmail = contactEmail.trim().length > 0;
  const showPhone = contactPhone.trim().length > 0;
  const showAddress = address.trim().length > 0;

  return {
    slug,
    configuration: {
      templateId: website.templateId,
      publicProfile: {
        businessName: sanitize(publicProfile.businessName),
        description: sanitize(publicProfile.description),
        category: sanitize(publicProfile.category),
        contactEmail: showEmail ? contactEmail : "",
        contactPhone: showPhone ? contactPhone : null,
        address: showAddress ? address : "",
        visibility: { showEmail, showPhone, showAddress },
      },
      content: {
        ...website.content,
        headline: sanitize(website.content.headline),
        introduction: sanitize(website.content.introduction),
      },
    },
  };
}

function getBusinessStatusError(status: unknown): Error {
  if (status === "deleted") return new WebsiteError("business_deleted");
  return new Error("Business status is invalid.");
}

export async function getPublishedWebsiteForSlug(
  db: Firestore,
  slug: string,
): Promise<PublicWebsiteDTO> {
  if (!isPublicSlug(slug)) throw new PublicWebsiteNotFound();

  const slugSnapshot = await db.collection("businessSlugs").doc(slug).get();
  if (!slugSnapshot.exists) throw new PublicWebsiteNotFound();

  const slugData = slugSnapshot.data();
  if (
    !slugData ||
    slugData.slug !== slug ||
    !isBusinessId(slugData.businessId) ||
    typeof slugData.ownerUid !== "string" ||
    slugData.ownerUid.length === 0
  ) {
    throw new PublicWebsiteNotFound();
  }

  const businessSnapshot = await db
    .collection("businesses")
    .doc(slugData.businessId)
    .get();
  if (!businessSnapshot.exists) throw new PublicWebsiteNotFound();

  const businessData = businessSnapshot.data();
  if (
    !businessData ||
    businessData.slug !== slug ||
    businessData.ownerUid !== slugData.ownerUid ||
    businessData.status !== "active"
  ) {
    throw new PublicWebsiteNotFound();
  }

  let publishedWebsite: PublishedWebsite | null;
  try {
    publishedWebsite = readPublishedWebsite(businessData);
  } catch (error) {
    if (error instanceof InvalidPublishedWebsiteError) {
      throw new PublicWebsiteNotFound();
    }
    throw error;
  }
  if (!publishedWebsite) throw new PublicWebsiteNotFound();

  return createPublicWebsiteDTO(slug, publishedWebsite);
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

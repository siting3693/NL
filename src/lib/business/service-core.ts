import { createHash, randomUUID } from "node:crypto";
import {
  FieldValue,
  Timestamp,
  type DocumentData,
  type Firestore,
} from "firebase-admin/firestore";
import type { AuthenticatedUser } from "@/lib/auth/types";
import type {
  BusinessView,
  CreateBusinessInput,
  UpdateBusinessInput,
} from "./types";

export type BusinessErrorCode =
  | "slug_taken"
  | "idempotency_conflict"
  | "business_not_found"
  | "business_deleted";

export class BusinessError extends Error {
  constructor(readonly code: BusinessErrorCode) {
    super(code);
    this.name = "BusinessError";
  }
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  throw new Error("Business timestamp is missing or invalid.");
}

function toBusinessView(
  id: string,
  data: DocumentData,
): BusinessView {
  return {
    id,
    businessName: readString(data, "businessName"),
    description: readString(data, "description"),
    category: readString(data, "category"),
    contactEmail: readString(data, "contactEmail"),
    contactPhone: readNullableString(data, "contactPhone"),
    address: readString(data, "address"),
    timezone: readString(data, "timezone"),
    slug: readString(data, "slug"),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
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

function payloadHash(input: CreateBusinessInput): string {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

function assertBusinessId(businessId: string): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(businessId)) {
    throw new BusinessError("business_not_found");
  }
}

function assertOwner(uid: string): void {
  if (!uid || uid.includes("/") || uid.length > 128) {
    throw new Error("Invalid authenticated owner identity.");
  }
}

export async function listBusinesses(
  db: Firestore,
  ownerUid: string,
): Promise<BusinessView[]> {
  assertOwner(ownerUid);
  const snapshot = await db
    .collection("businesses")
    .where("ownerUid", "==", ownerUid)
    .where("status", "==", "active")
    .orderBy("createdAt", "desc")
    .get();

  return snapshot.docs.map((document) =>
    toBusinessView(document.id, document.data()),
  );
}

export async function getBusiness(
  db: Firestore,
  ownerUid: string,
  businessId: string,
): Promise<BusinessView> {
  assertOwner(ownerUid);
  assertBusinessId(businessId);
  const snapshot = await db.collection("businesses").doc(businessId).get();
  if (!snapshot.exists || snapshot.get("ownerUid") !== ownerUid) {
    throw new BusinessError("business_not_found");
  }
  if (snapshot.get("status") !== "active") {
    throw new BusinessError("business_not_found");
  }
  return toBusinessView(snapshot.id, snapshot.data() ?? {});
}

export async function createBusiness(
  db: Firestore,
  owner: AuthenticatedUser,
  input: CreateBusinessInput,
  idempotencyKey: string,
): Promise<{ id: string; slug: string }> {
  assertOwner(owner.uid);
  const hash = payloadHash(input);
  const businessId = randomUUID();
  const now = Timestamp.now();
  const businessRef = db.collection("businesses").doc(businessId);
  const slugRef = db.collection("businessSlugs").doc(input.slug);
  const userRef = db.collection("users").doc(owner.uid);
  const idempotencyRef = userRef
    .collection("businessCreationRequests")
    .doc(idempotencyKey);

  return db.runTransaction(async (transaction) => {
    const requestSnapshot = await transaction.get(idempotencyRef);
    if (requestSnapshot.exists) {
      const request = requestSnapshot.data();
      if (request?.payloadHash !== hash) {
        throw new BusinessError("idempotency_conflict");
      }
      if (
        typeof request.businessId !== "string" ||
        typeof request.slug !== "string"
      ) {
        throw new Error("Business idempotency record is invalid.");
      }
      assertBusinessId(request.businessId);
      const originalBusinessRef = db
        .collection("businesses")
        .doc(request.businessId);
      const originalSlugRef = db
        .collection("businessSlugs")
        .doc(request.slug);
      const originalBusiness = await transaction.get(originalBusinessRef);
      const originalSlug = await transaction.get(originalSlugRef);
      if (
        !originalBusiness.exists ||
        originalBusiness.get("ownerUid") !== owner.uid ||
        originalBusiness.get("slug") !== request.slug ||
        !originalSlug.exists ||
        originalSlug.get("businessId") !== request.businessId ||
        originalSlug.get("ownerUid") !== owner.uid
      ) {
        throw new Error("Business idempotency record is inconsistent.");
      }
      return { id: request.businessId, slug: request.slug };
    }

    const slugSnapshot = await transaction.get(slugRef);
    if (slugSnapshot.exists) {
      throw new BusinessError("slug_taken");
    }

    transaction.create(businessRef, {
      ...input,
      ownerUid: owner.uid,
      status: "active",
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    transaction.create(slugRef, {
      businessId,
      ownerUid: owner.uid,
      slug: input.slug,
      reservedAt: now,
    });
    transaction.create(idempotencyRef, {
      payloadHash: hash,
      businessId,
      slug: input.slug,
      createdAt: now,
    });
    transaction.set(
      userRef,
      {
        ownerProfile: {
          displayName: owner.displayName,
          email: owner.email,
        },
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return { id: businessId, slug: input.slug };
  });
}

export async function updateBusiness(
  db: Firestore,
  ownerUid: string,
  businessId: string,
  input: UpdateBusinessInput,
): Promise<void> {
  assertOwner(ownerUid);
  assertBusinessId(businessId);
  const businessRef = db.collection("businesses").doc(businessId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(businessRef);
    if (!snapshot.exists || snapshot.get("ownerUid") !== ownerUid) {
      throw new BusinessError("business_not_found");
    }
    if (snapshot.get("status") !== "active") {
      throw new BusinessError("business_deleted");
    }

    transaction.update(businessRef, {
      ...input,
      updatedAt: Timestamp.now(),
    });
  });
}

export async function softDeleteBusiness(
  db: Firestore,
  ownerUid: string,
  businessId: string,
): Promise<void> {
  assertOwner(ownerUid);
  assertBusinessId(businessId);
  const businessRef = db.collection("businesses").doc(businessId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(businessRef);
    if (!snapshot.exists || snapshot.get("ownerUid") !== ownerUid) {
      throw new BusinessError("business_not_found");
    }
    if (snapshot.get("status") === "deleted") return;
    if (snapshot.get("status") !== "active") {
      throw new Error("Business status is invalid.");
    }

    const now = Timestamp.now();
    transaction.update(businessRef, {
      status: "deleted",
      deletedAt: now,
      updatedAt: now,
    });
  });
}

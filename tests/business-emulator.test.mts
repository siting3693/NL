import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp, type App } from "firebase-admin/app";
import {
  getFirestore as getAdminFirestore,
  Timestamp,
  type Firestore,
} from "firebase-admin/firestore";
import {
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import type { AuthenticatedUser } from "../src/lib/auth/types";
import {
  createBusiness,
  getBusiness,
  listBusinesses,
  softDeleteBusiness,
  updateBusiness,
  BusinessError,
} from "../src/lib/business/service-core";
import type { CreateBusinessInput } from "../src/lib/business/types";

const projectId = "demo-nl-bizflow";
let testEnvironment: RulesTestEnvironment;
let adminApp: App;
let adminDb: Firestore;

function authenticatedUser(uid: string): AuthenticatedUser {
  return {
    uid,
    email: `${uid}@example.test`,
    emailVerified: true,
    displayName: `Owner ${uid}`,
    photoURL: null,
    platformAdmin: false,
    claims: {},
  };
}

function businessInput(slug: string): CreateBusinessInput {
  return {
    businessName: `Business ${slug}`,
    description: "Test business",
    category: "Home services",
    contactEmail: "business@example.test",
    contactPhone: null,
    address: "10 Main Street",
    timezone: "America/Los_Angeles",
    slug,
  };
}

before(async () => {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  if (!emulator) {
    throw new Error(
      "FIRESTORE_EMULATOR_HOST is required; run this test through Firebase Emulator Suite.",
    );
  }
  const separator = emulator.lastIndexOf(":");
  const host = emulator.slice(0, separator);
  const port = Number(emulator.slice(separator + 1));
  if (!host || !Number.isInteger(port)) {
    throw new Error("FIRESTORE_EMULATOR_HOST is invalid.");
  }

  const rules = await readFile(
    new URL("../firestore.rules", import.meta.url),
    "utf8",
  );
  testEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: { host, port, rules },
  });
  adminApp = initializeApp({ projectId }, `business-tests-${randomUUID()}`);
  adminDb = getAdminFirestore(adminApp);
});

after(async () => {
  if (adminApp) await deleteApp(adminApp);
  if (testEnvironment) await testEnvironment.cleanup();
});

test("concurrent business creation reserves a slug for exactly one owner", async () => {
  const slug = `shared-${randomUUID().replace(/-/g, "").slice(0, 20)}`;
  const firstOwner = authenticatedUser(`owner-${randomUUID()}`);
  const secondOwner = authenticatedUser(`owner-${randomUUID()}`);
  const firstKey = randomUUID();
  const secondKey = randomUUID();
  const [first, second] = await Promise.allSettled([
    createBusiness(
      adminDb,
      firstOwner,
      businessInput(slug),
      firstKey,
    ),
    createBusiness(
      adminDb,
      secondOwner,
      businessInput(slug),
      secondKey,
    ),
  ]);
  const fulfilled = [first, second].filter(
    (result): result is PromiseFulfilledResult<{ id: string; slug: string }> =>
      result.status === "fulfilled",
  );
  const rejected = [first, second].filter(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.ok(rejected[0].reason instanceof BusinessError);
  assert.equal((rejected[0].reason as BusinessError).code, "slug_taken");

  const reservation = await adminDb.collection("businessSlugs").doc(slug).get();
  assert.equal(reservation.exists, true);
  assert.equal(reservation.get("businessId"), fulfilled[0].value.id);
  assert.equal(
    (await adminDb.collection("businesses").where("slug", "==", slug).get())
      .size,
    1,
  );
  const winnerOwner = first.status === "fulfilled" ? firstOwner : secondOwner;
  const winnerKey = first.status === "fulfilled" ? firstKey : secondKey;
  const loserOwner = first.status === "rejected" ? firstOwner : secondOwner;
  const loserKey = first.status === "rejected" ? firstKey : secondKey;
  const winnerRequest = await adminDb
    .collection("users")
    .doc(winnerOwner.uid)
    .collection("businessCreationRequests")
    .doc(winnerKey)
    .get();
  const loserRequest = await adminDb
    .collection("users")
    .doc(loserOwner.uid)
    .collection("businessCreationRequests")
    .doc(loserKey)
    .get();
  const loserProfile = await adminDb
    .collection("users")
    .doc(loserOwner.uid)
    .get();
  assert.equal(winnerRequest.get("businessId"), fulfilled[0].value.id);
  assert.equal(loserRequest.exists, false);
  assert.equal(loserProfile.exists, false);
});

test("creation idempotency returns the original record and rejects changed payloads", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const key = randomUUID();
  const input = businessInput(`retry-${randomUUID().replace(/-/g, "").slice(0, 20)}`);
  const original = await createBusiness(adminDb, owner, input, key);
  const retry = await createBusiness(adminDb, owner, input, key);

  assert.deepEqual(retry, original);
  await assert.rejects(
    createBusiness(
      adminDb,
      owner,
      { ...input, businessName: "Different business" },
      key,
    ),
    (error: unknown) =>
      error instanceof BusinessError &&
      error.code === "idempotency_conflict",
  );
  assert.equal(
    (await adminDb.collection("businesses").doc(original.id).get()).exists,
    true,
  );
  assert.equal(
    (
      await adminDb
        .collection("users")
        .doc(owner.uid)
        .collection("businessCreationRequests")
        .get()
    ).size,
    1,
  );
  const ownerProfile = await adminDb.collection("users").doc(owner.uid).get();
  assert.deepEqual(ownerProfile.get("ownerProfile"), {
    displayName: owner.displayName,
    email: owner.email,
  });
});

test("one owner can register and list multiple active businesses", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const first = await createBusiness(
    adminDb,
    owner,
    businessInput(`multi-a-${randomUUID().replace(/-/g, "").slice(0, 12)}`),
    randomUUID(),
  );
  const second = await createBusiness(
    adminDb,
    owner,
    businessInput(`multi-b-${randomUUID().replace(/-/g, "").slice(0, 12)}`),
    randomUUID(),
  );

  const businesses = await listBusinesses(adminDb, owner.uid);
  assert.equal(businesses.length, 2);
  assert.deepEqual(
    new Set(businesses.map((business) => business.id)),
    new Set([first.id, second.id]),
  );
});

test("soft deletion hides the business, blocks updates, and keeps its slug reserved", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const input = businessInput(
    `deleted-${randomUUID().replace(/-/g, "").slice(0, 20)}`,
  );
  const created = await createBusiness(adminDb, owner, input, randomUUID());

  await softDeleteBusiness(adminDb, owner.uid, created.id);
  assert.deepEqual(await listBusinesses(adminDb, owner.uid), []);
  await assert.rejects(
    getBusiness(adminDb, owner.uid, created.id),
    (error: unknown) =>
      error instanceof BusinessError && error.code === "business_not_found",
  );
  await assert.rejects(
    updateBusiness(adminDb, owner.uid, created.id, {
      businessName: "Changed after deletion",
      description: "",
      category: "Home services",
      contactEmail: owner.email ?? "owner@example.test",
      contactPhone: null,
      address: "10 Main Street",
      timezone: "UTC",
    }),
    (error: unknown) =>
      error instanceof BusinessError && error.code === "business_deleted",
  );

  const reservation = await adminDb
    .collection("businessSlugs")
    .doc(input.slug)
    .get();
  const deletedRecord = await adminDb
    .collection("businesses")
    .doc(created.id)
    .get();
  assert.equal(reservation.exists, true);
  assert.equal(reservation.get("businessId"), created.id);
  assert.equal(deletedRecord.exists, true);
  assert.equal(deletedRecord.get("status"), "deleted");
  assert.equal(deletedRecord.get("deletedAt") instanceof Timestamp, true);
  await assert.rejects(
    createBusiness(adminDb, authenticatedUser(`other-${randomUUID()}`), input, randomUUID()),
    (error: unknown) =>
      error instanceof BusinessError && error.code === "slug_taken",
  );
});

test("a business owner cannot access another owner's business", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const otherOwner = authenticatedUser(`other-${randomUUID()}`);
  const created = await createBusiness(
    adminDb,
    owner,
    businessInput(`private-${randomUUID().replace(/-/g, "").slice(0, 20)}`),
    randomUUID(),
  );

  await assert.rejects(
    getBusiness(adminDb, otherOwner.uid, created.id),
    (error: unknown) =>
      error instanceof BusinessError && error.code === "business_not_found",
  );
  await assert.rejects(
    updateBusiness(adminDb, otherOwner.uid, created.id, {
      businessName: "Unauthorized update",
      description: "",
      category: "Home services",
      contactEmail: "other@example.test",
      contactPhone: null,
      address: "1 Unauthorized Way",
      timezone: "UTC",
    }),
    (error: unknown) =>
      error instanceof BusinessError && error.code === "business_not_found",
  );
});

test("client Firestore access remains default-deny outside own profile reads", async () => {
  const uid = `user-${randomUUID()}`;
  const created = await createBusiness(
    adminDb,
    authenticatedUser(uid),
    businessInput(`rules-${randomUUID().replace(/-/g, "").slice(0, 20)}`),
    randomUUID(),
  );
  const signedIn = testEnvironment.authenticatedContext(uid).firestore();
  const anonymous = testEnvironment.unauthenticatedContext().firestore();

  await assertSucceeds(getDoc(doc(signedIn, `users/${uid}`)));
  await assertFails(setDoc(doc(signedIn, `users/${uid}`), { role: "admin" }));
  await assertFails(getDoc(doc(signedIn, `businesses/${created.id}`)));
  await assertFails(
    setDoc(doc(signedIn, `businesses/${randomUUID()}`), {
      ownerUid: uid,
      status: "active",
    }),
  );
  await assertFails(
    setDoc(doc(signedIn, `businessSlugs/${randomUUID()}`), {
      ownerUid: uid,
    }),
  );
  await assertFails(
    getDoc(doc(signedIn, `businessSlugs/${created.slug}`)),
  );
  await assertFails(getDoc(doc(anonymous, `users/${uid}`)));
  await assertFails(
    getDoc(doc(signedIn, `users/${uid}/businessCreationRequests/${randomUUID()}`)),
  );
});

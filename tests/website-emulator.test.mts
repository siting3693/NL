import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp, type App } from "firebase-admin/app";
import {
  getFirestore as getAdminFirestore,
  Timestamp,
  type Firestore,
} from "firebase-admin/firestore";
import type { AuthenticatedUser } from "../src/lib/auth/types";
import {
  createBusiness,
  softDeleteBusiness,
} from "../src/lib/business/service-core";
import type { CreateBusinessInput } from "../src/lib/business/types";
import {
  getWebsiteForOwner,
  publishWebsite,
  WebsiteError,
} from "../src/lib/website/service-core";
import { createWebsiteHandlers } from "../src/lib/website/route-handlers";
import type { WebsiteConfiguration } from "../src/lib/website/types";
import type { PublishWebsiteInput } from "../src/lib/website/validation";

const projectId = "demo-nl-bizflow";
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
    description: "Current business description.",
    category: "Home services",
    contactEmail: "business@example.test",
    contactPhone: "555-0100",
    address: "10 Main Street",
    timezone: "America/Los_Angeles",
    slug,
  };
}

function websiteConfiguration(slug: string): WebsiteConfiguration {
  return {
    templateId: "local-service-v1",
    publicProfile: {
      businessName: `Business ${slug}`,
      description: "Published business description.",
      category: "Home services",
      contactEmail: "public@example.test",
      contactPhone: null,
      address: "20 Main Street",
      visibility: {
        showEmail: false,
        showPhone: false,
        showAddress: false,
      },
    },
    content: {
      headline: `Headline ${slug}`,
      introduction: "Published website introduction.",
      themePresetId: "warm-professional-v1",
      sections: { about: false, contact: true },
    },
  };
}

function publishInput(
  configuration: WebsiteConfiguration,
  expectedVersion: number,
): PublishWebsiteInput {
  return { ...configuration, expectedVersion };
}

function newSlug(prefix: string): string {
  return `${prefix}-${randomUUID().replace(/-/g, "").slice(0, 20)}`;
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

  adminApp = initializeApp({ projectId }, `website-tests-${randomUUID()}`);
  adminDb = getAdminFirestore(adminApp);
});

after(async () => {
  if (adminApp) await deleteApp(adminApp);
});

test("owner website read returns current profile and no publication initially", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const slug = newSlug("website-read");
  const business = await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );

  const website = await getWebsiteForOwner(adminDb, owner.uid, business.id);

  assert.equal(website.publishedWebsite, null);
  assert.equal(website.currentBusinessProfile.businessName, `Business ${slug}`);
  assert.equal(website.currentBusinessProfile.contactEmail, "business@example.test");
  assert.equal(website.currentBusinessProfile.contactPhone, "555-0100");
  assert.equal(website.currentBusinessProfile.timezone, "America/Los_Angeles");
});

test("publication creates version one and increments on the next publish", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const slug = newSlug("website-versions");
  const business = await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );
  const firstConfiguration = websiteConfiguration(slug);

  const first = await publishWebsite(
    adminDb,
    owner.uid,
    business.id,
    publishInput(firstConfiguration, 0),
  );
  assert.equal(first.version, 1);
  assert.equal(first.schemaVersion, 1);
  assert.equal(first.publishedAt, new Date(first.publishedAt).toISOString());

  const storedFirst = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");
  assert.equal(storedFirst.version, 1);
  assert.equal(storedFirst.publishedAt instanceof Timestamp, true);
  assert.equal(storedFirst.publicProfile.contactPhone, null);

  const secondConfiguration = {
    ...firstConfiguration,
    content: {
      ...firstConfiguration.content,
      headline: "Updated published headline",
    },
  };
  const second = await publishWebsite(
    adminDb,
    owner.uid,
    business.id,
    publishInput(secondConfiguration, 1),
  );

  assert.equal(second.version, 2);
  assert.equal(second.content.headline, "Updated published headline");
  assert.equal(
    (
      await adminDb.collection("businesses").doc(business.id).get()
    ).get("website.published.version"),
    2,
  );
});

test("owner read parses a published snapshot and serializes its timestamp", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const slug = newSlug("website-read-published");
  const business = await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );
  const configuration = websiteConfiguration(slug);
  const published = await publishWebsite(
    adminDb,
    owner.uid,
    business.id,
    publishInput(configuration, 0),
  );

  const stored = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");
  assert.ok(stored.publishedAt instanceof Timestamp);

  const website = await getWebsiteForOwner(adminDb, owner.uid, business.id);
  assert.equal(website.publishedWebsite?.version, 1);
  assert.equal(website.publishedWebsite?.templateId, configuration.templateId);
  assert.deepEqual(
    website.publishedWebsite?.publicProfile,
    configuration.publicProfile,
  );
  assert.deepEqual(website.publishedWebsite?.content, configuration.content);
  assert.equal(website.publishedWebsite?.publishedAt, published.publishedAt);

  const handlers = createWebsiteHandlers({
    requireUser: async () => owner,
    validateCsrf: async () => true,
    service: {
      get: (user, businessId) =>
        getWebsiteForOwner(adminDb, user.uid, businessId),
      publish: async () => {
        throw new Error("publish handler is not used by this test");
      },
    },
  });
  const response = await handlers.GET(
    new Request(`https://example.test/api/businesses/${business.id}/website`),
    { params: Promise.resolve({ businessId: business.id }) },
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(typeof body.publishedWebsite.publishedAt, "string");
  assert.equal(body.publishedWebsite.publishedAt, published.publishedAt);
  assert.equal(
    body.publishedWebsite.publishedAt,
    new Date(body.publishedWebsite.publishedAt).toISOString(),
  );
});

test("stale publication conflicts without overwriting the current snapshot", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const slug = newSlug("website-stale");
  const business = await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );
  const original = websiteConfiguration(slug);
  await publishWebsite(
    adminDb,
    owner.uid,
    business.id,
    publishInput(original, 0),
  );
  const before = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");

  await assert.rejects(
    publishWebsite(
      adminDb,
      owner.uid,
      business.id,
      publishInput(
        {
          ...original,
          content: { ...original.content, headline: "Stale overwrite" },
        },
        0,
      ),
    ),
    (error: unknown) =>
      error instanceof WebsiteError && error.code === "version_conflict",
  );

  const after = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");
  assert.deepEqual(after, before);
});

test("concurrent publishes from one version produce one winner and one conflict", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const slug = newSlug("website-concurrent");
  const business = await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );
  const base = websiteConfiguration(slug);
  const configurations = [
    {
      ...base,
      content: { ...base.content, headline: "Concurrent A" },
    },
    {
      ...base,
      content: { ...base.content, headline: "Concurrent B" },
    },
  ];

  const results = await Promise.allSettled(
    configurations.map((configuration) =>
      publishWebsite(
        adminDb,
        owner.uid,
        business.id,
        publishInput(configuration, 0),
      ),
    ),
  );
  const winners = results.filter(
    (result): result is PromiseFulfilledResult<Awaited<ReturnType<typeof publishWebsite>>> =>
      result.status === "fulfilled",
  );
  const conflicts = results.filter(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );

  assert.equal(winners.length, 1);
  assert.equal(conflicts.length, 1);
  assert.ok(conflicts[0].reason instanceof WebsiteError);
  assert.equal(conflicts[0].reason.code, "version_conflict");

  const published = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");
  assert.equal(published.version, 1);
  assert.ok(["Concurrent A", "Concurrent B"].includes(published.content.headline));
});

test("foreign owners and deleted businesses cannot read or publish websites", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const otherOwner = authenticatedUser(`other-${randomUUID()}`);
  const slug = newSlug("website-owner");
  const business = await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );
  const initialConfiguration = websiteConfiguration(slug);
  await publishWebsite(
    adminDb,
    owner.uid,
    business.id,
    publishInput(initialConfiguration, 0),
  );
  const beforeDelete = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");

  await assert.rejects(
    getWebsiteForOwner(adminDb, otherOwner.uid, business.id),
    (error: unknown) =>
      error instanceof WebsiteError && error.code === "business_not_found",
  );
  await assert.rejects(
    publishWebsite(
      adminDb,
      otherOwner.uid,
      business.id,
      publishInput(initialConfiguration, 1),
    ),
    (error: unknown) =>
      error instanceof WebsiteError && error.code === "business_not_found",
  );

  await softDeleteBusiness(adminDb, owner.uid, business.id);
  await assert.rejects(
    getWebsiteForOwner(adminDb, owner.uid, business.id),
    (error: unknown) =>
      error instanceof WebsiteError && error.code === "business_deleted",
  );
  await assert.rejects(
    publishWebsite(
      adminDb,
      owner.uid,
      business.id,
      publishInput(initialConfiguration, 1),
    ),
    (error: unknown) =>
      error instanceof WebsiteError && error.code === "business_deleted",
  );

  const afterDelete = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");
  assert.deepEqual(afterDelete, beforeDelete);
});

test("an invalid direct service input cannot write a publication", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const slug = newSlug("website-invalid");
  const business = await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );
  const before = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");

  await assert.rejects(
    publishWebsite(adminDb, owner.uid, business.id, {
      ...publishInput(websiteConfiguration(slug), 0),
      templateId: "unknown-template",
    }),
  );

  const after = (
    await adminDb.collection("businesses").doc(business.id).get()
  ).get("website.published");
  assert.equal(before, undefined);
  assert.equal(after, undefined);
});

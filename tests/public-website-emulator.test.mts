import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp, type App } from "firebase-admin/app";
import {
  getFirestore as getAdminFirestore,
  type Firestore,
} from "firebase-admin/firestore";
import type { AuthenticatedUser } from "../src/lib/auth/types";
import {
  createBusiness,
  softDeleteBusiness,
} from "../src/lib/business/service-core";
import type { CreateBusinessInput } from "../src/lib/business/types";
import {
  getPublishedWebsiteForSlug,
  publishWebsite,
  PublicWebsiteNotFound,
  WebsiteError,
} from "../src/lib/website/service-core";
import type { WebsiteConfiguration } from "../src/lib/website/types";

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
      businessName: `Published ${slug}`,
      description: "Published business description.",
      category: "Home services",
      contactEmail: `private-${slug}@example.test`,
      contactPhone: "555-0100",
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

  adminApp = initializeApp({ projectId }, `public-website-tests-${randomUUID()}`);
  adminDb = getAdminFirestore(adminApp);
});

after(async () => {
  if (adminApp) await deleteApp(adminApp);
});

test("public lookup returns the latest successfully published snapshot", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const slug = newSlug("public-latest");
  const business = await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );
  const configuration = websiteConfiguration(slug);
  await publishWebsite(adminDb, owner.uid, business.id, {
    ...configuration,
    expectedVersion: 0,
  });

  const updatedConfiguration = {
    ...configuration,
    content: {
      ...configuration.content,
      headline: "Latest successful publication",
    },
  };
  await publishWebsite(adminDb, owner.uid, business.id, {
    ...updatedConfiguration,
    expectedVersion: 1,
  });
  await assert.rejects(
    publishWebsite(adminDb, owner.uid, business.id, {
      ...websiteConfiguration(slug),
      expectedVersion: 1,
    }),
    (error: unknown) =>
      error instanceof WebsiteError && error.code === "version_conflict",
  );

  const website = await getPublishedWebsiteForSlug(adminDb, slug);
  assert.equal(website.slug, slug);
  assert.equal(
    website.configuration.content.headline,
    "Latest successful publication",
  );
  assert.equal(website.configuration.publicProfile.contactEmail, "");
  assert.equal(website.configuration.publicProfile.contactPhone, null);
  assert.equal(website.configuration.publicProfile.address, "");
});

test("public lookup returns not found for missing and unpublished businesses", async () => {
  const missingSlug = newSlug("public-missing");
  await assert.rejects(
    getPublishedWebsiteForSlug(adminDb, missingSlug),
    PublicWebsiteNotFound,
  );
  await assert.rejects(
    getPublishedWebsiteForSlug(adminDb, "../invalid"),
    PublicWebsiteNotFound,
  );

  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const slug = newSlug("public-unpublished");
  await createBusiness(
    adminDb,
    owner,
    businessInput(slug),
    randomUUID(),
  );

  await assert.rejects(
    getPublishedWebsiteForSlug(adminDb, slug),
    PublicWebsiteNotFound,
  );
});

test("public lookup returns not found for deleted or inconsistent businesses", async () => {
  const owner = authenticatedUser(`owner-${randomUUID()}`);
  const deletedSlug = newSlug("public-deleted");
  const deletedBusiness = await createBusiness(
    adminDb,
    owner,
    businessInput(deletedSlug),
    randomUUID(),
  );
  await publishWebsite(adminDb, owner.uid, deletedBusiness.id, {
    ...websiteConfiguration(deletedSlug),
    expectedVersion: 0,
  });
  await softDeleteBusiness(adminDb, owner.uid, deletedBusiness.id);

  await assert.rejects(
    getPublishedWebsiteForSlug(adminDb, deletedSlug),
    PublicWebsiteNotFound,
  );

  const inconsistentSlug = newSlug("public-inconsistent");
  const inconsistentBusiness = await createBusiness(
    adminDb,
    owner,
    businessInput(inconsistentSlug),
    randomUUID(),
  );
  await publishWebsite(adminDb, owner.uid, inconsistentBusiness.id, {
    ...websiteConfiguration(inconsistentSlug),
    expectedVersion: 0,
  });
  await adminDb.collection("businessSlugs").doc(inconsistentSlug).update({
    ownerUid: "different-owner",
  });
  await assert.rejects(
    getPublishedWebsiteForSlug(adminDb, inconsistentSlug),
    PublicWebsiteNotFound,
  );
  await adminDb.collection("businessSlugs").doc(inconsistentSlug).update({
    ownerUid: owner.uid,
  });
  await adminDb.collection("businesses").doc(inconsistentBusiness.id).update({
    slug: "different-reserved-slug",
  });

  await assert.rejects(
    getPublishedWebsiteForSlug(adminDb, inconsistentSlug),
    PublicWebsiteNotFound,
  );
});

import assert from "node:assert/strict";
import test from "node:test";
import { AuthenticationError } from "../src/lib/auth/session-core";
import type { AuthenticatedUser } from "../src/lib/auth/types";
import { WebsiteError } from "../src/lib/website/service-core";
import { createWebsiteHandlers } from "../src/lib/website/route-handlers";
import type {
  PublishedWebsiteResponse,
  WebsiteEditorData,
} from "../src/lib/website/types";
import {
  publishWebsiteSchema,
  websiteConfigurationSchema,
} from "../src/lib/website/validation";

function owner(uid = "verified-owner"): AuthenticatedUser {
  return {
    uid,
    email: "owner@example.com",
    emailVerified: true,
    displayName: "Verified Owner",
    photoURL: null,
    platformAdmin: false,
    claims: {},
  };
}

function configuration() {
  return {
    templateId: "local-service-v1",
    publicProfile: {
      businessName: "Harbor Repair",
      description: "Local repair services.",
      category: "Home services",
      contactEmail: "contact@example.com",
      contactPhone: "",
      address: "10 Main Street",
      visibility: {
        showEmail: false,
        showPhone: false,
        showAddress: false,
      },
    },
    content: {
      headline: "Harbor Repair",
      introduction: "Reliable local repairs.",
      themePresetId: "warm-professional-v1",
      sections: { about: false, contact: true },
    },
  };
}

function handlers(overrides: {
  requireUser?: () => Promise<AuthenticatedUser>;
  validateCsrf?: (request: Request) => Promise<boolean>;
  get?: (user: AuthenticatedUser, businessId: string) => Promise<WebsiteEditorData>;
  publish?: (
    user: AuthenticatedUser,
    businessId: string,
    input: ReturnType<typeof publishWebsiteSchema.parse>,
  ) => Promise<PublishedWebsiteResponse>;
} = {}) {
  return createWebsiteHandlers({
    requireUser: overrides.requireUser ?? (async () => owner()),
    validateCsrf: overrides.validateCsrf ?? (async () => true),
    service: {
      get:
        overrides.get ??
        (async () => ({
          publishedWebsite: null,
          currentBusinessProfile: {
            businessName: "Harbor Repair",
            description: "Local repair services.",
            category: "Home services",
            contactEmail: "contact@example.com",
            contactPhone: null,
            address: "10 Main Street",
            timezone: "UTC",
          },
        })),
      publish:
        overrides.publish ??
        (async (_user, _businessId, input) => ({
          schemaVersion: 1,
          version: input.expectedVersion + 1,
          templateId: input.templateId,
          publicProfile: input.publicProfile,
          content: input.content,
          publishedAt: "2026-01-01T00:00:00.000Z",
        })),
    },
  });
}

const routeContext = {
  params: Promise.resolve({ businessId: "f47ac10b-58cc-4372-a567-0e02b2c3d479" }),
};

test("website configuration preserves business profile contact nullability", () => {
  const parsed = websiteConfigurationSchema.parse(configuration());
  assert.equal(parsed.publicProfile.contactEmail, "contact@example.com");
  assert.equal(parsed.publicProfile.contactPhone, null);
  assert.equal(parsed.publicProfile.address, "10 Main Street");

  assert.equal(
    websiteConfigurationSchema.safeParse({
      ...configuration(),
      publicProfile: {
        ...configuration().publicProfile,
        contactPhone: null,
      },
    }).success,
    true,
  );
  for (const field of ["contactEmail", "contactPhone", "address"] as const) {
    const missingProfile = { ...configuration().publicProfile };
    delete missingProfile[field];
    assert.equal(
      websiteConfigurationSchema.safeParse({
        ...configuration(),
        publicProfile: missingProfile,
      }).success,
      false,
    );
  }
  assert.equal(
    websiteConfigurationSchema.safeParse({
      ...configuration(),
      publicProfile: {
        ...configuration().publicProfile,
        contactEmail: null,
      },
    }).success,
    false,
  );
  assert.equal(
    websiteConfigurationSchema.safeParse({
      ...configuration(),
      publicProfile: {
        ...configuration().publicProfile,
        address: null,
      },
    }).success,
    false,
  );
});

test("website validation rejects unregistered IDs and unknown fields", () => {
  assert.equal(
    websiteConfigurationSchema.safeParse({
      ...configuration(),
      templateId: "unknown-template",
    }).success,
    false,
  );
  assert.equal(
    websiteConfigurationSchema.safeParse({
      ...configuration(),
      content: {
        ...configuration().content,
        themePresetId: "dark-mode",
      },
    }).success,
    false,
  );
  assert.equal(
    publishWebsiteSchema.safeParse({
      ...configuration(),
      expectedVersion: 0,
      ownerUid: "attacker",
      platformAdmin: true,
    }).success,
    false,
  );
  assert.equal(
    publishWebsiteSchema.safeParse({
      ...configuration(),
      expectedVersion: -1,
    }).success,
    false,
  );
});

test("website read requires the verified user and returns owner data", async () => {
  const trustedOwner = owner();
  let receivedUser: AuthenticatedUser | undefined;
  let receivedBusinessId = "";
  const routeHandlers = handlers({
    get: async (user, businessId) => {
      receivedUser = user;
      receivedBusinessId = businessId;
      return {
        publishedWebsite: null,
        currentBusinessProfile: {
          businessName: "Harbor Repair",
          description: "Local repair services.",
          category: "Home services",
          contactEmail: "private@example.com",
          contactPhone: null,
          address: "10 Main Street",
          timezone: "UTC",
        },
      };
    },
    requireUser: async () => trustedOwner,
  });

  const response = await routeHandlers.GET(
    new Request("https://example.test/api/businesses/any/website"),
    routeContext,
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(receivedUser, trustedOwner);
  assert.equal(
    receivedBusinessId,
    "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  );
  assert.equal(body.currentBusinessProfile.contactEmail, "private@example.com");
});

test("website read rejects an unauthenticated user", async () => {
  let getCalls = 0;
  const routeHandlers = handlers({
    requireUser: async () => {
      throw new AuthenticationError("missing_session");
    },
    get: async () => {
      getCalls += 1;
      throw new Error("service must not be called");
    },
  });
  const response = await routeHandlers.GET(
    new Request("https://example.test/api/businesses/id/website"),
    routeContext,
  );

  assert.equal(response.status, 401);
  assert.equal(getCalls, 0);
});

test("website publication rejects CSRF before authentication or storage", async () => {
  let authCalls = 0;
  let publishCalls = 0;
  const routeHandlers = handlers({
    requireUser: async () => {
      authCalls += 1;
      return owner();
    },
    validateCsrf: async () => false,
    publish: async () => {
      publishCalls += 1;
      throw new Error("service must not be called");
    },
  });
  const response = await routeHandlers.POST(
    new Request("https://example.test/api/businesses/id/website/publish", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...configuration(), expectedVersion: 0 }),
    }),
    routeContext,
  );

  assert.equal(response.status, 403);
  assert.equal(authCalls, 0);
  assert.equal(publishCalls, 0);
});

test("website publication rejects client identity and passes the verified owner", async () => {
  const trustedOwner = owner();
  let receivedUser: AuthenticatedUser | undefined;
  let publishCalls = 0;
  const routeHandlers = handlers({
    requireUser: async () => trustedOwner,
    publish: async (user, _businessId, input) => {
      receivedUser = user;
      publishCalls += 1;
      return {
        schemaVersion: 1,
        version: input.expectedVersion + 1,
        templateId: input.templateId,
        publicProfile: input.publicProfile,
        content: input.content,
        publishedAt: "2026-01-01T00:00:00.000Z",
      };
    },
  });

  const invalidResponse = await routeHandlers.POST(
    new Request("https://example.test/api/businesses/id/website/publish", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...configuration(),
        expectedVersion: 0,
        ownerUid: "attacker",
        platformAdmin: true,
      }),
    }),
    routeContext,
  );
  assert.equal(invalidResponse.status, 400);
  assert.equal(publishCalls, 0);

  const validResponse = await routeHandlers.POST(
    new Request("https://example.test/api/businesses/id/website/publish", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...configuration(), expectedVersion: 0 }),
    }),
    routeContext,
  );
  assert.equal(validResponse.status, 200);
  assert.equal(receivedUser, trustedOwner);
  assert.equal(publishCalls, 1);
});

test("website publication maps stale versions to an explicit conflict", async () => {
  const routeHandlers = handlers({
    publish: async () => {
      throw new WebsiteError("version_conflict");
    },
  });
  const response = await routeHandlers.POST(
    new Request("https://example.test/api/businesses/id/website/publish", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...configuration(), expectedVersion: 0 }),
    }),
    routeContext,
  );
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.code, "version_conflict");
});

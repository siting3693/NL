import assert from "node:assert/strict";
import test from "node:test";
import { AuthenticationError } from "../src/lib/auth/session-core";
import type { AuthenticatedUser } from "../src/lib/auth/types";
import {
  createBusinessCollectionHandlers,
  createBusinessItemHandlers,
} from "../src/lib/business/route-handlers";
import {
  createBusinessSchema,
  idempotencyKeySchema,
  updateBusinessSchema,
} from "../src/lib/business/validation";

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

function input() {
  return {
    businessName: "Harbor Repair",
    description: "Local repair services.",
    category: "Home services",
    contactEmail: "contact@example.com",
    contactPhone: "",
    address: "10 Main Street",
    timezone: "America/Los_Angeles",
    slug: "Harbor Repair",
  };
}

function collectionHandlers(overrides: {
  requireUser?: () => Promise<AuthenticatedUser>;
  validateCsrf?: (request: Request) => Promise<boolean>;
  create?: (
    user: AuthenticatedUser,
    data: ReturnType<typeof createBusinessSchema.parse>,
    key: string,
  ) => Promise<{ id: string; slug: string }>;
} = {}) {
  return createBusinessCollectionHandlers({
    requireUser: overrides.requireUser ?? (async () => owner()),
    validateCsrf: overrides.validateCsrf ?? (async () => true),
    service: {
      list: async () => [],
      create:
        overrides.create ??
        (async () => ({ id: "created-id", slug: "harbor-repair" })),
    },
  });
}

function itemHandlers(overrides: {
  requireUser?: () => Promise<AuthenticatedUser>;
  validateCsrf?: (request: Request) => Promise<boolean>;
  update?: (
    user: AuthenticatedUser,
    businessId: string,
    data: ReturnType<typeof updateBusinessSchema.parse>,
  ) => Promise<void>;
  softDelete?: (
    user: AuthenticatedUser,
    businessId: string,
  ) => Promise<void>;
} = {}) {
  return createBusinessItemHandlers({
    requireUser: overrides.requireUser ?? (async () => owner()),
    validateCsrf: overrides.validateCsrf ?? (async () => true),
    service: {
      get: async () => {
        throw new Error("not used");
      },
      update: overrides.update ?? (async () => {}),
      softDelete: overrides.softDelete ?? (async () => {}),
    },
  });
}

test("business validation normalizes immutable slugs and checks IANA timezones", () => {
  const parsed = createBusinessSchema.safeParse(input());
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.slug, "harbor-repair");
    assert.equal(parsed.data.contactPhone, null);
  }

  assert.equal(
    createBusinessSchema.safeParse({
      ...input(),
      timezone: "Mars/Olympus",
    }).success,
    false,
  );
  assert.equal(
    updateBusinessSchema.safeParse({
      businessName: "Harbor Repair",
      description: "",
      category: "Home services",
      contactEmail: "contact@example.com",
      contactPhone: "",
      address: "10 Main Street",
      timezone: "UTC",
      slug: "changed-url",
    }).success,
    false,
  );
});

test("idempotency keys are normalized consistently", () => {
  assert.equal(
    idempotencyKeySchema.parse("A0488D34-42C7-41E6-B312-D946D90D1E4D"),
    "a0488d34-42c7-41e6-b312-d946d90d1e4d",
  );
});

test("business creation rejects CSRF before calling authentication or storage", async () => {
  let authCalls = 0;
  let createCalls = 0;
  const handlers = collectionHandlers({
    requireUser: async () => {
      authCalls += 1;
      return owner();
    },
    validateCsrf: async () => false,
    create: async () => {
      createCalls += 1;
      return { id: "unused", slug: "unused" };
    },
  });
  const response = await handlers.POST(
    new Request("https://example.test/api/businesses", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": "a0488d34-42c7-41e6-b312-d946d90d1e4d",
      },
      body: JSON.stringify(input()),
    }),
  );

  assert.equal(response.status, 403);
  assert.equal(authCalls, 0);
  assert.equal(createCalls, 0);
});

test("business creation rejects client-supplied identity and privilege fields", async () => {
  let createCalls = 0;
  const handlers = collectionHandlers({
    create: async () => {
      createCalls += 1;
      return { id: "unused", slug: "unused" };
    },
  });
  const response = await handlers.POST(
    new Request("https://example.test/api/businesses", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": "a0488d34-42c7-41e6-b312-d946d90d1e4d",
      },
      body: JSON.stringify({
        ...input(),
        ownerUid: "attacker",
        platformAdmin: true,
        status: "deleted",
      }),
    }),
  );

  assert.equal(response.status, 400);
  assert.equal(createCalls, 0);
});

test("business creation passes the verified owner and idempotency key to storage", async () => {
  const trustedOwner = owner();
  let receivedOwner: AuthenticatedUser | undefined;
  let receivedKey = "";
  const key = "a0488d34-42c7-41e6-b312-d946d90d1e4d";
  const handlers = collectionHandlers({
    requireUser: async () => trustedOwner,
    create: async (authenticatedOwner, _data, idempotencyKey) => {
      receivedOwner = authenticatedOwner;
      receivedKey = idempotencyKey;
      return { id: "created-id", slug: "harbor-repair" };
    },
  });
  const response = await handlers.POST(
    new Request("https://example.test/api/businesses", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": key,
      },
      body: JSON.stringify(input()),
    }),
  );

  assert.equal(response.status, 201);
  assert.equal(receivedOwner, trustedOwner);
  assert.equal(receivedKey, key);
});

test("business routes reject unauthenticated access", async () => {
  const handlers = collectionHandlers({
    requireUser: async () => {
      throw new AuthenticationError("missing_session");
    },
  });
  const response = await handlers.GET();
  assert.equal(response.status, 401);
});

test("business update rejects a client-supplied slug and never invokes storage", async () => {
  let updateCalls = 0;
  const handlers = itemHandlers({
    update: async () => {
      updateCalls += 1;
    },
  });
  const response = await handlers.PATCH(
    new Request("https://example.test/api/businesses/business-id", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        businessName: "Harbor Repair",
        description: "",
        category: "Home services",
        contactEmail: "contact@example.com",
        contactPhone: "",
        address: "10 Main Street",
        timezone: "UTC",
        slug: "changed-url",
      }),
    }),
    { params: Promise.resolve({ businessId: "business-id" }) },
  );

  assert.equal(response.status, 400);
  assert.equal(updateCalls, 0);
});

test("business update and deletion reject invalid CSRF before authorization", async () => {
  let authCalls = 0;
  let storageCalls = 0;
  const handlers = itemHandlers({
    requireUser: async () => {
      authCalls += 1;
      return owner();
    },
    validateCsrf: async () => false,
    update: async () => {
      storageCalls += 1;
    },
    softDelete: async () => {
      storageCalls += 1;
    },
  });
  const context = { params: Promise.resolve({ businessId: "business-id" }) };
  const patch = await handlers.PATCH(
    new Request("https://example.test/api/businesses/business-id", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        businessName: "Harbor Repair",
        description: "",
        category: "Home services",
        contactEmail: "contact@example.com",
        contactPhone: "",
        address: "10 Main Street",
        timezone: "UTC",
      }),
    }),
    context,
  );
  const deletion = await handlers.DELETE(
    new Request("https://example.test/api/businesses/business-id", {
      method: "DELETE",
    }),
    context,
  );

  assert.equal(patch.status, 403);
  assert.equal(deletion.status, 403);
  assert.equal(authCalls, 0);
  assert.equal(storageCalls, 0);
});

test("business deletion uses only the soft-delete operation", async () => {
  let deleteCalls = 0;
  const handlers = itemHandlers({
    softDelete: async (authenticatedOwner, businessId) => {
      assert.equal(authenticatedOwner.uid, "verified-owner");
      assert.equal(businessId, "business-id");
      deleteCalls += 1;
    },
  });
  const response = await handlers.DELETE(
    new Request("https://example.test/api/businesses/business-id", {
      method: "DELETE",
    }),
    { params: Promise.resolve({ businessId: "business-id" }) },
  );

  assert.equal(response.status, 200);
  assert.equal(deleteCalls, 1);
});

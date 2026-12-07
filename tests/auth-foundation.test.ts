import assert from "node:assert/strict";
import test from "node:test";
import {
  isAllowedFirebaseIdentity,
  isPlatformAdmin,
} from "../src/lib/auth/authorization";
import {
  createCsrfToken,
  requireCsrfSecret,
  verifyCsrfToken,
} from "../src/lib/auth/csrf-token";
import type { AuthenticatedUser } from "../src/lib/auth/types";

function user(platformAdmin: boolean): AuthenticatedUser {
  return {
    uid: "test-user",
    email: "test@example.com",
    emailVerified: true,
    displayName: "Test User",
    photoURL: null,
    platformAdmin,
    claims: platformAdmin ? { platformAdmin: true } : {},
  };
}

test("a normal authenticated user is not a platform administrator", () => {
  assert.equal(isPlatformAdmin(user(false)), false);
});

test("a verified platformAdmin claim grants administrator authorization", () => {
  assert.equal(isPlatformAdmin(user(true)), true);
});

test("client-style missing or null identity is denied", () => {
  assert.equal(isPlatformAdmin(null), false);
});

test("Google identity with verified email is accepted", () => {
  assert.equal(isAllowedFirebaseIdentity("google.com", true), true);
});

test("non-Google providers are rejected even with verified email", () => {
  assert.equal(isAllowedFirebaseIdentity("password", true), false);
  assert.equal(isAllowedFirebaseIdentity("facebook.com", true), false);
});

test("Google identity with unverified email is rejected", () => {
  assert.equal(isAllowedFirebaseIdentity("google.com", false), false);
});

test("CSRF secret must be present and at least 32 bytes", () => {
  assert.throws(() => requireCsrfSecret(undefined));
  assert.throws(() => requireCsrfSecret("short"));
  assert.equal(requireCsrfSecret("a".repeat(32)), "a".repeat(32));
});

test("CSRF tokens verify only with their matching signing secret", () => {
  const secret = "test-key-".repeat(4);
  const token = createCsrfToken(secret);

  assert.equal(verifyCsrfToken(token, secret), true);
  assert.equal(verifyCsrfToken(`${token}x`, secret), false);
  assert.equal(verifyCsrfToken(token, "b".repeat(32)), false);
});
